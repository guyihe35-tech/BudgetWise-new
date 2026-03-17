/* ============================================================
   Model: ChatMessage
   ============================================================ */

const { queryAll, run } = require('../config/db');

const ChatMessage = {
    /**
     * 获取用户的聊天历史 (最近N条)
     */
    getHistory(userId, limit = 50) {
        return queryAll(
            'SELECT * FROM chat_messages WHERE user_id = ? ORDER BY created_at ASC LIMIT ?',
            [userId, limit]
        );
    },

    /**
     * 获取最近的对话上下文 (用于发送给AI)
     */
    getRecentContext(userId, limit = 10) {
        return queryAll(
            `SELECT role, content FROM chat_messages 
       WHERE user_id = ? AND role IN ('user', 'assistant')
       ORDER BY created_at DESC LIMIT ?`,
            [userId, limit]
        ).reverse();
    },

    /**
     * 保存一条消息
     */
    save(userId, role, content) {
        const result = run(
            'INSERT INTO chat_messages (user_id, role, content) VALUES (?, ?, ?)',
            [userId, role, content]
        );
        return { id: result.lastInsertRowid, role, content };
    },

    /**
     * 清空用户的聊天历史
     */
    clearHistory(userId) {
        run('DELETE FROM chat_messages WHERE user_id = ?', [userId]);
        return true;
    }
};

module.exports = ChatMessage;
