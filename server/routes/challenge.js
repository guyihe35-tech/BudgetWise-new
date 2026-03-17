/* ============================================================
   Routes: 365 Penny Challenge
   GET  /api/challenge
   POST /api/challenge/start
   POST /api/challenge/mark-day
   POST /api/challenge/reset
   POST /api/challenge/withdraw
   ============================================================ */

const express = require('express');
const router = express.Router();
const Challenge = require('../models/Challenge');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

/**
 * GET /api/challenge — 获取挑战状态
 */
router.get('/', (req, res) => {
    try {
        const challenge = Challenge.get(req.user.id);
        res.json({ challenge });
    } catch (err) {
        console.error('Get challenge error:', err);
        res.status(500).json({ error: 'Failed to load challenge.' });
    }
});

/**
 * POST /api/challenge/start — 开始挑战
 */
router.post('/start', (req, res) => {
    try {
        const d = new Date();
        const startDate = d.getFullYear() + '-' +
            String(d.getMonth() + 1).padStart(2, '0') + '-' +
            String(d.getDate()).padStart(2, '0');

        const challenge = Challenge.start(req.user.id, startDate);
        res.json({ challenge });
    } catch (err) {
        console.error('Start challenge error:', err);
        res.status(500).json({ error: 'Failed to start challenge.' });
    }
});

/**
 * POST /api/challenge/mark-day — 标记今天已存钱
 */
router.post('/mark-day', (req, res) => {
    try {
        const { day } = req.body;
        if (!day || day < 1 || day > 365) {
            return res.status(400).json({ error: 'Invalid day number.' });
        }

        const challenge = Challenge.markDay(req.user.id, day);
        if (!challenge) {
            return res.status(404).json({ error: 'No active challenge. Please start one first.' });
        }

        res.json({ challenge });
    } catch (err) {
        console.error('Mark day error:', err);
        res.status(500).json({ error: 'Failed to mark day.' });
    }
});

/**
 * POST /api/challenge/reset — 重置挑战
 */
router.post('/reset', (req, res) => {
    try {
        Challenge.reset(req.user.id);
        res.json({ message: 'Challenge reset.' });
    } catch (err) {
        console.error('Reset challenge error:', err);
        res.status(500).json({ error: 'Failed to reset challenge.' });
    }
});

/**
 * POST /api/challenge/withdraw — 提取奖金
 */
router.post('/withdraw', (req, res) => {
    try {
        const challenge = Challenge.withdraw(req.user.id);
        res.json({ challenge, message: 'Congratulations! £667.95 withdrawn!' });
    } catch (err) {
        console.error('Withdraw error:', err);
        res.status(500).json({ error: 'Failed to withdraw.' });
    }
});

module.exports = router;
