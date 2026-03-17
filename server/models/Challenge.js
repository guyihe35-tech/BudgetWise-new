/* ============================================================
   Model: Challenge (365 Penny Challenge)
   ============================================================ */

const { queryOne, run } = require('../config/db');

const Challenge = {
    /**
     * 获取用户的挑战状态
     */
    get(userId) {
        const row = queryOne('SELECT * FROM challenges WHERE user_id = ?', [userId]);
        if (!row) return null;

        return {
            id: row.id,
            startDate: row.start_date,
            savedDays: JSON.parse(row.saved_days || '[]'),
            withdrawn: !!row.withdrawn
        };
    },

    /**
     * 开始新挑战
     */
    start(userId, startDate) {
        // 删除旧挑战
        run('DELETE FROM challenges WHERE user_id = ?', [userId]);

        run(
            'INSERT INTO challenges (user_id, start_date, saved_days, withdrawn) VALUES (?, ?, ?, 0)',
            [userId, startDate, '[]']
        );

        return this.get(userId);
    },

    /**
     * 标记某天已存钱
     */
    markDay(userId, day) {
        const current = this.get(userId);
        if (!current) return null;

        if (!current.savedDays.includes(day)) {
            current.savedDays.push(day);
            run(
                'UPDATE challenges SET saved_days = ? WHERE user_id = ?',
                [JSON.stringify(current.savedDays), userId]
            );
        }

        return this.get(userId);
    },

    /**
     * 重置挑战
     */
    reset(userId) {
        run('DELETE FROM challenges WHERE user_id = ?', [userId]);
        return null;
    },

    /**
     * 提取奖金
     */
    withdraw(userId) {
        run('UPDATE challenges SET withdrawn = 1 WHERE user_id = ?', [userId]);
        return this.get(userId);
    }
};

module.exports = Challenge;
