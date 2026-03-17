/* ============================================================
   Routes: Authentication
   POST /api/auth/register
   POST /api/auth/login
   POST /api/auth/duo-verify
   GET  /api/auth/me
   ============================================================ */

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { generateToken, authenticate } = require('../middleware/auth');
const { createDuoAuthUrl, verifyDuoCallback, DUO_CONFIG, consumeDuoState } = require('../config/duo');

/**
 * POST /api/auth/register — 注册新用户
 */
router.post('/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // 验证必填字段
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'Username, email and password are required.' });
        }

        if (username.length < 3) {
            return res.status(400).json({ error: 'Username must be at least 3 characters.' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters.' });
        }

        // 检查用户名/邮箱是否已存在
        const existingUser = User.findByUsername(username);
        if (existingUser) {
            return res.status(409).json({ error: 'Username already taken.' });
        }

        const existingEmail = User.findByEmail(email);
        if (existingEmail) {
            return res.status(409).json({ error: 'Email already registered.' });
        }

        // 创建用户
        const user = await User.create(username, email, password);
        const token = generateToken(user.id, user.username);

        res.status(201).json({
            message: 'Registration successful',
            token,
            user: { id: user.id, username: user.username, email: user.email }
        });
    } catch (err) {
        console.error('Registration error:', err);
        res.status(500).json({ error: 'Registration failed. Please try again.' });
    }
});

/**
 * POST /api/auth/login — 用户登录
 */
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required.' });
        }

        // 查找用户
        const user = User.findByUsername(username);
        if (!user) {
            return res.status(401).json({ error: 'Invalid username or password.' });
        }

        // 验证密码
        const valid = await User.verifyPassword(password, user.password_hash);
        if (!valid) {
            return res.status(401).json({ error: 'Invalid username or password.' });
        }

        // Duo 2FA
        if (DUO_CONFIG.enabled) {
            try {
                const duo = await createDuoAuthUrl(username);
                if (!duo.simulated) {
                    return res.json({
                        message: 'Duo 2FA required',
                        duoRequired: true,
                        duoAuthUrl: duo.authUrl,
                        duoState: duo.state,
                        duoUserId: user.id
                    });
                }
            } catch (err) {
                // Return 503 if Duo is unreachable to prevent unauthenticated access
                return res.status(503).json({ error: err.message });
            }
        }

        // 无 Duo 或 Duo 模拟模式/回退模式 — 直接登录
        const token = generateToken(user.id, user.username);
        res.json({
            message: 'Login successful',
            token,
            duoRequired: false,
            user: { id: user.id, username: user.username, email: user.email }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Login failed. Please try again.' });
    }
});

/**
 * POST /api/auth/duo-verify — Duo 2FA 验证
 */
router.post('/duo-verify', async (req, res) => {
    try {
        const { duoCode, duoState, username: bodyUsername } = req.body;

        if (!duoCode) {
            return res.status(400).json({ error: 'Duo verification code is required.' });
        }

        // Resolve username: prefer server-side state mapping, fallback to body
        let username = null;
        if (duoState) {
            username = consumeDuoState(duoState);
        }
        if (!username && bodyUsername) {
            username = bodyUsername;
        }
        if (!username) {
            return res.status(400).json({ error: 'Duo session expired or invalid. Please log in again.' });
        }

        const verification = await verifyDuoCallback(duoCode, username);
        if (!verification.success) {
            return res.status(401).json({ error: `Duo verification failed: ${verification.reason || 'Unknown error'}` });
        }

        const user = User.findByUsername(username);
        if (!user) {
            return res.status(401).json({ error: 'User not found.' });
        }

        const token = generateToken(user.id, user.username);
        res.json({
            message: 'Duo verification successful',
            token,
            user: { id: user.id, username: user.username, email: user.email }
        });
    } catch (err) {
        console.error('Duo verify error:', err);
        res.status(500).json({ error: 'Duo verification failed.' });
    }
});

/**
 * GET /api/auth/me — 获取当前用户信息
 */
router.get('/me', authenticate, (req, res) => {
    const user = User.findById(req.user.id);
    if (!user) {
        return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ user });
});

module.exports = router;
