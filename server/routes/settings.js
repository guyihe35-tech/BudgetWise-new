/* ============================================================
   Routes: User Settings
   GET /api/settings
   PUT /api/settings
   ============================================================ */

const express = require('express');
const router = express.Router();
const UserSettings = require('../models/UserSettings');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

/**
 * GET /api/settings — 获取用户设置
 */
router.get('/', (req, res) => {
    try {
        const settings = UserSettings.get(req.user.id);
        res.json({ settings });
    } catch (err) {
        console.error('Get settings error:', err);
        res.status(500).json({ error: 'Failed to load settings.' });
    }
});

/**
 * PUT /api/settings — 保存用户设置
 */
router.put('/', (req, res) => {
    try {
        const settings = UserSettings.save(req.user.id, req.body);
        res.json({ settings });
    } catch (err) {
        console.error('Save settings error:', err);
        res.status(500).json({ error: 'Failed to save settings.' });
    }
});

module.exports = router;
