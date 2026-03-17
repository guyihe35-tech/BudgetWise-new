/* ============================================================
   Routes: AI Chat
   POST   /api/chat
   GET    /api/chat/history
   DELETE /api/chat/history
   ============================================================ */

const express = require('express');
const router = express.Router();
const ChatMessage = require('../models/ChatMessage');
const Transaction = require('../models/Transaction');
const { authenticate } = require('../middleware/auth');
const { getAIResponse, buildSpendingContext } = require('../services/aiService');

router.use(authenticate);

/**
 * POST /api/chat — 发送消息并获取AI回复
 */
router.post('/', async (req, res) => {
    try {
        const { message } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({ error: 'Message is required.' });
        }

        // 保存用户消息
        ChatMessage.save(req.user.id, 'user', message.trim());

        // 获取最近对话上下文
        const recentMessages = ChatMessage.getRecentContext(req.user.id, 10);

        // 获取用户花销数据作为AI上下文
        const spendingSummary = Transaction.getRecentSpendingSummary(req.user.id, 3);
        const spendingContext = buildSpendingContext(spendingSummary);

        // 构建消息给AI
        const aiMessages = recentMessages.map(m => ({
            role: m.role,
            content: m.content
        }));

        // 获取AI回复
        const aiResponse = await getAIResponse(aiMessages, spendingContext);

        // 保存AI回复
        ChatMessage.save(req.user.id, 'assistant', aiResponse.content);

        res.json({
            reply: aiResponse.content,
            isBuiltIn: aiResponse.isBuiltIn
        });
    } catch (err) {
        console.error('Chat error:', err);
        res.status(500).json({ error: 'Failed to get AI response.' });
    }
});

/**
 * GET /api/chat/history — 获取聊天历史
 */
router.get('/history', (req, res) => {
    try {
        const messages = ChatMessage.getHistory(req.user.id, 50);
        res.json({ messages });
    } catch (err) {
        console.error('Get chat history error:', err);
        res.status(500).json({ error: 'Failed to load chat history.' });
    }
});

/**
 * DELETE /api/chat/history — 清空聊天历史
 */
router.delete('/history', (req, res) => {
    try {
        ChatMessage.clearHistory(req.user.id);
        res.json({ message: 'Chat history cleared.' });
    } catch (err) {
        console.error('Clear chat history error:', err);
        res.status(500).json({ error: 'Failed to clear chat history.' });
    }
});

module.exports = router;
