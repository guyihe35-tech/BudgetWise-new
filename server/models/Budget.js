/* ============================================================
   Model: Budget
   ============================================================ */

const { queryAll, queryOne, run } = require('../config/db');

const Budget = {
    /**
     * 获取某用户某月的预算
     */
    getByMonth(userId, monthKey) {
        const rows = queryAll(
            'SELECT * FROM budgets WHERE user_id = ? AND month_key = ?',
            [userId, monthKey]
        );

        const result = { overall: 0, categories: {} };
        for (const row of rows) {
            if (row.type === 'overall') {
                result.overall = row.amount;
            } else if (row.type === 'category') {
                result.categories[row.category] = row.amount;
            }
        }
        return result;
    },

    /**
     * 保存月度预算 (overall + category targets)
     */
    save(userId, monthKey, budgetData) {
        // Upsert overall budget
        if (budgetData.overall !== undefined) {
            const existing = queryOne(
                'SELECT id FROM budgets WHERE user_id = ? AND month_key = ? AND type = ?',
                [userId, monthKey, 'overall']
            );
            if (existing) {
                run('UPDATE budgets SET amount = ? WHERE id = ?', [budgetData.overall, existing.id]);
            } else {
                run(
                    'INSERT INTO budgets (user_id, month_key, type, category, amount) VALUES (?, ?, ?, ?, ?)',
                    [userId, monthKey, 'overall', '', budgetData.overall]
                );
            }
        }

        // Upsert category budgets
        if (budgetData.categories) {
            for (const [cat, amount] of Object.entries(budgetData.categories)) {
                const existing = queryOne(
                    'SELECT id FROM budgets WHERE user_id = ? AND month_key = ? AND type = ? AND category = ?',
                    [userId, monthKey, 'category', cat]
                );
                if (existing) {
                    run('UPDATE budgets SET amount = ? WHERE id = ?', [amount, existing.id]);
                } else {
                    run(
                        'INSERT INTO budgets (user_id, month_key, type, category, amount) VALUES (?, ?, ?, ?, ?)',
                        [userId, monthKey, 'category', cat, amount]
                    );
                }
            }
        }

        return this.getByMonth(userId, monthKey);
    },

    /**
     * 删除一个分类预算
     */
    removeCategoryBudget(userId, monthKey, category) {
        const result = run(
            'DELETE FROM budgets WHERE user_id = ? AND month_key = ? AND type = ? AND category = ?',
            [userId, monthKey, 'category', category]
        );
        return result.changes > 0;
    }
};

module.exports = Budget;
