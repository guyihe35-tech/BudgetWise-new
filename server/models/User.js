/* ============================================================
   Model: User
   ============================================================ */

const { queryAll, queryOne, run } = require('../config/db');
const bcrypt = require('bcryptjs');

const DEFAULT_EXPENSE_CATS = [
    'Housing', 'Groceries', 'Transport', 'Utilities', 'Entertainment',
    'Dining Out', 'Health', 'Shopping', 'Education', 'Subscriptions', 'Other'
];
const DEFAULT_INCOME_CATS = [
    'Salary', 'Freelance', 'Investments', 'Benefits', 'Gifts', 'Other'
];

const User = {
    /**
     * 创建新用户 (含密码哈希和默认分类初始化)
     */
    async create(username, email, password) {
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const result = run(
            'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
            [username, email, passwordHash]
        );

        const userId = result.lastInsertRowid;

        // 插入默认分类
        for (const cat of DEFAULT_EXPENSE_CATS) {
            run('INSERT INTO categories (user_id, name, type, is_default) VALUES (?, ?, ?, 1)',
                [userId, cat, 'expense']);
        }
        for (const cat of DEFAULT_INCOME_CATS) {
            run('INSERT INTO categories (user_id, name, type, is_default) VALUES (?, ?, ?, 1)',
                [userId, cat, 'income']);
        }

        // 创建默认主题设置
        run('INSERT INTO user_settings (user_id) VALUES (?)', [userId]);

        return { id: userId, username, email };
    },

    /**
     * 通过用户名查找用户
     */
    findByUsername(username) {
        return queryOne('SELECT * FROM users WHERE username = ?', [username]);
    },

    /**
     * 通过邮箱查找用户
     */
    findByEmail(email) {
        return queryOne('SELECT * FROM users WHERE email = ?', [email]);
    },

    /**
     * 通过 ID 查找用户
     */
    findById(id) {
        return queryOne('SELECT id, username, email, created_at FROM users WHERE id = ?', [id]);
    },

    /**
     * 验证密码
     */
    async verifyPassword(plainPassword, hashedPassword) {
        return bcrypt.compare(plainPassword, hashedPassword);
    }
};

module.exports = User;
