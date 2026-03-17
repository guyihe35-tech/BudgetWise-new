/* ============================================================
   Routes: Budgets
   GET /api/budgets?month=YYYY-MM
   PUT /api/budgets
   DELETE /api/budgets/category
   ============================================================ */

const express = require('express');
const router = express.Router();
const Budget = require('../models/Budget');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

/**
 * GET /api/budgets — 获取月度预算
 */
router.get('/', (req, res) => {
    try {
        const monthKey = req.query.month || getCurrentMonthKey();
        const budget = Budget.getByMonth(req.user.id, monthKey);
        res.json({ budget, month: monthKey });
    } catch (err) {
        console.error('Get budgets error:', err);
        res.status(500).json({ error: 'Failed to load budgets.' });
    }
});

/**
 * PUT /api/budgets — 保存月度预算
 */
router.put('/', (req, res) => {
    try {
        const { month, overall, categories } = req.body;
        const monthKey = month || getCurrentMonthKey();

        const budget = Budget.save(req.user.id, monthKey, { overall, categories });
        res.json({ budget, month: monthKey });
    } catch (err) {
        console.error('Save budgets error:', err);
        res.status(500).json({ error: 'Failed to save budgets.' });
    }
});

/**
 * DELETE /api/budgets/category — 删除分类预算
 */
router.delete('/category', (req, res) => {
    try {
        const { month, category } = req.body;
        if (!category) {
            return res.status(400).json({ error: 'Category is required.' });
        }

        const monthKey = month || getCurrentMonthKey();
        Budget.removeCategoryBudget(req.user.id, monthKey, category);
        res.json({ message: 'Category budget removed.' });
    } catch (err) {
        console.error('Delete category budget error:', err);
        res.status(500).json({ error: 'Failed to remove category budget.' });
    }
});

function getCurrentMonthKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

module.exports = router;
