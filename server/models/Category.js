/* ============================================================
   Model: Category
   ============================================================ */

const { queryAll, queryOne, run } = require('../config/db');

const Category = {
    /**
     * 获取用户的所有分类
     */
    getAll(userId) {
        const rows = queryAll(
            'SELECT * FROM categories WHERE user_id = ? ORDER BY is_default DESC, name ASC',
            [userId]
        );

        const expense = rows.filter(r => r.type === 'expense').map(r => ({ id: r.id, name: r.name, isDefault: !!r.is_default }));
        const income = rows.filter(r => r.type === 'income').map(r => ({ id: r.id, name: r.name, isDefault: !!r.is_default }));

        return { expense, income };
    },

    /**
     * 添加自定义分类
     */
    create(userId, name, type) {
        const existing = queryOne(
            'SELECT id FROM categories WHERE user_id = ? AND name = ? AND type = ?',
            [userId, name, type]
        );
        if (existing) {
            return { id: existing.id, name, type, exists: true };
        }

        const result = run(
            'INSERT INTO categories (user_id, name, type, is_default) VALUES (?, ?, ?, 0)',
            [userId, name, type]
        );
        return { id: result.lastInsertRowid, name, type, exists: false };
    },

    /**
     * 删除自定义分类
     */
    delete(userId, categoryId) {
        const result = run(
            'DELETE FROM categories WHERE id = ? AND user_id = ? AND is_default = 0',
            [categoryId, userId]
        );
        return result.changes > 0;
    }
};

module.exports = Category;
