/* ============================================================
   Model: Transaction
   ============================================================ */

const { queryAll, queryOne, run } = require('../config/db');

const Transaction = {
    /**
     * 获取某用户某月的所有交易
     */
    getByMonth(userId, monthKey) {
        return queryAll(
            `SELECT * FROM transactions 
       WHERE user_id = ? AND strftime('%Y-%m', date) = ?
       ORDER BY date DESC`,
            [userId, monthKey]
        );
    },

    /**
     * 获取某用户的月度汇总 (收入、支出、分类统计)
     */
    getMonthlySummary(userId, monthKey) {
        const totals = queryOne(
            `SELECT 
         COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) as income,
         COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) as expense
       FROM transactions 
       WHERE user_id = ? AND strftime('%Y-%m', date) = ?`,
            [userId, monthKey]
        );

        const categoryTotals = queryAll(
            `SELECT category, type,
         SUM(amount) as total
       FROM transactions 
       WHERE user_id = ? AND strftime('%Y-%m', date) = ?
       GROUP BY category, type`,
            [userId, monthKey]
        );

        return {
            income: totals ? totals.income : 0,
            expense: totals ? totals.expense : 0,
            balance: totals ? totals.income - totals.expense : 0,
            categories: categoryTotals
        };
    },

    /**
     * 获取用户最近N个月的花销概要 (用于AI上下文)
     */
    getRecentSpendingSummary(userId, months = 3) {
        return queryAll(
            `SELECT 
         strftime('%Y-%m', date) as month,
         category, type,
         SUM(amount) as total,
         COUNT(*) as count
       FROM transactions 
       WHERE user_id = ? 
         AND date >= date('now', '-' || ? || ' months')
       GROUP BY month, category, type
       ORDER BY month DESC, total DESC`,
            [userId, months]
        );
    },

    /**
     * 创建交易
     */
    create(userId, data) {
        const result = run(
            `INSERT INTO transactions (user_id, date, type, category, description, amount, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [userId, data.date, data.type, data.category, data.description, data.amount, data.notes || '']
        );
        return { id: result.lastInsertRowid, ...data };
    },

    /**
     * 更新交易
     */
    update(userId, transactionId, data) {
        const result = run(
            `UPDATE transactions SET date=?, type=?, category=?, description=?, amount=?, notes=?
       WHERE id = ? AND user_id = ?`,
            [data.date, data.type, data.category, data.description, data.amount, data.notes || '',
                transactionId, userId]
        );
        return result.changes > 0;
    },

    /**
     * 删除交易
     */
    delete(userId, transactionId) {
        const result = run(
            'DELETE FROM transactions WHERE id = ? AND user_id = ?',
            [transactionId, userId]
        );
        return result.changes > 0;
    },

    /**
     * 批量导入
     */
    bulkImport(userId, transactions) {
        let imported = 0;
        for (const t of transactions) {
            try {
                run(
                    `INSERT INTO transactions (user_id, date, type, category, description, amount, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [userId, t.date, t.type, t.category, t.description, t.amount, t.notes || '']
                );
                imported++;
            } catch (e) {
                console.warn('Import row failed:', e.message);
            }
        }
        return imported;
    },

    /**
     * 获取某用户所有交易 (导出用)
     */
    getAll(userId) {
        return queryAll(
            'SELECT * FROM transactions WHERE user_id = ? ORDER BY date ASC',
            [userId]
        );
    }
};

module.exports = Transaction;
