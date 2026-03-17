/* ============================================================
   Routes: Transactions
   GET    /api/transactions?month=YYYY-MM
   GET    /api/transactions/summary?month=YYYY-MM
   POST   /api/transactions
   PUT    /api/transactions/:id
   DELETE /api/transactions/:id
   POST   /api/transactions/import
   GET    /api/transactions/export
   ============================================================ */

const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const { authenticate } = require('../middleware/auth');

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/transactions — 获取当月交易
 */
router.get('/', (req, res) => {
    try {
        const monthKey = req.query.month || getCurrentMonthKey();
        const transactions = Transaction.getByMonth(req.user.id, monthKey);
        res.json({ transactions, month: monthKey });
    } catch (err) {
        console.error('Get transactions error:', err);
        res.status(500).json({ error: 'Failed to load transactions.' });
    }
});

/**
 * GET /api/transactions/summary — 月度汇总
 */
router.get('/summary', (req, res) => {
    try {
        const monthKey = req.query.month || getCurrentMonthKey();
        const summary = Transaction.getMonthlySummary(req.user.id, monthKey);
        res.json({ summary, month: monthKey });
    } catch (err) {
        console.error('Get summary error:', err);
        res.status(500).json({ error: 'Failed to load summary.' });
    }
});

/**
 * GET /api/transactions/export — 导出所有交易为 CSV
 */
router.get('/export', (req, res) => {
    try {
        const transactions = Transaction.getAll(req.user.id);
        let csv = 'Date,Type,Category,Description,Amount,Notes\n';
        transactions.forEach(t => {
            csv += `${escapeCSV(t.date)},${escapeCSV(t.type)},${escapeCSV(t.category)},${escapeCSV(t.description)},${t.amount.toFixed(2)},${escapeCSV(t.notes || '')}\n`;
        });

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=budgetwise_transactions.csv');
        res.send(csv);
    } catch (err) {
        console.error('Export error:', err);
        res.status(500).json({ error: 'Failed to export transactions.' });
    }
});

/**
 * POST /api/transactions — 创建交易
 */
router.post('/', (req, res) => {
    try {
        const { date, type, category, description, amount, notes } = req.body;

        if (!date || !type || !category || !description || !amount) {
            return res.status(400).json({ error: 'Missing required fields.' });
        }

        if (!['income', 'expense'].includes(type)) {
            return res.status(400).json({ error: 'Type must be income or expense.' });
        }

        const parsedAmount = parseFloat(amount);
        if (isNaN(parsedAmount) || parsedAmount <= 0) {
            return res.status(400).json({ error: 'Amount must be a positive number.' });
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({ error: 'Date must be in YYYY-MM-DD format.' });
        }

        const transaction = Transaction.create(req.user.id, {
            date, type, category, description, amount: parsedAmount, notes
        });

        res.status(201).json({ transaction });
    } catch (err) {
        console.error('Create transaction error:', err);
        res.status(500).json({ error: 'Failed to create transaction.' });
    }
});

/**
 * POST /api/transactions/import — 批量导入
 */
router.post('/import', (req, res) => {
    try {
        const { transactions } = req.body;
        if (!Array.isArray(transactions) || transactions.length === 0) {
            return res.status(400).json({ error: 'No transactions to import.' });
        }

        const imported = Transaction.bulkImport(req.user.id, transactions);
        res.json({ message: `Imported ${imported} transactions.`, imported });
    } catch (err) {
        console.error('Import error:', err);
        res.status(500).json({ error: 'Failed to import transactions.' });
    }
});

/**
 * PUT /api/transactions/:id — 更新交易
 */
router.put('/:id', (req, res) => {
    try {
        const { date, type, category, description, amount, notes } = req.body;

        if (!date || !type || !category || !description || !amount) {
            return res.status(400).json({ error: 'Missing required fields.' });
        }

        const updated = Transaction.update(req.user.id, parseInt(req.params.id, 10), {
            date, type, category, description, amount: parseFloat(amount), notes
        });

        if (!updated) {
            return res.status(404).json({ error: 'Transaction not found.' });
        }

        res.json({ message: 'Transaction updated.' });
    } catch (err) {
        console.error('Update transaction error:', err);
        res.status(500).json({ error: 'Failed to update transaction.' });
    }
});

/**
 * DELETE /api/transactions/:id — 删除交易
 */
router.delete('/:id', (req, res) => {
    try {
        const deleted = Transaction.delete(req.user.id, parseInt(req.params.id, 10));
        if (!deleted) {
            return res.status(404).json({ error: 'Transaction not found.' });
        }
        res.json({ message: 'Transaction deleted.' });
    } catch (err) {
        console.error('Delete transaction error:', err);
        res.status(500).json({ error: 'Failed to delete transaction.' });
    }
});

// ─── Helpers ───
function getCurrentMonthKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

function escapeCSV(val) {
    const s = String(val == null ? '' : val);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
}

module.exports = router;
