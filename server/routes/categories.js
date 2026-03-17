/* ============================================================
   Routes: Categories
   GET    /api/categories
   POST   /api/categories
   DELETE /api/categories/:id
   ============================================================ */

const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

/**
 * GET /api/categories — 获取所有分类
 */
router.get('/', (req, res) => {
    try {
        const categories = Category.getAll(req.user.id);
        res.json({ categories });
    } catch (err) {
        console.error('Get categories error:', err);
        res.status(500).json({ error: 'Failed to load categories.' });
    }
});

/**
 * POST /api/categories — 添加分类
 */
router.post('/', (req, res) => {
    try {
        const { name, type } = req.body;

        if (!name || !type) {
            return res.status(400).json({ error: 'Name and type are required.' });
        }

        if (!['expense', 'income'].includes(type)) {
            return res.status(400).json({ error: 'Type must be expense or income.' });
        }

        const category = Category.create(req.user.id, name.trim(), type);

        if (category.exists) {
            return res.status(409).json({ error: 'Category already exists.' });
        }

        res.status(201).json({ category });
    } catch (err) {
        console.error('Create category error:', err);
        res.status(500).json({ error: 'Failed to create category.' });
    }
});

/**
 * DELETE /api/categories/:id — 删除自定义分类
 */
router.delete('/:id', (req, res) => {
    try {
        const deleted = Category.delete(req.user.id, parseInt(req.params.id));
        if (!deleted) {
            return res.status(404).json({ error: 'Category not found or is a default category.' });
        }
        res.json({ message: 'Category deleted.' });
    } catch (err) {
        console.error('Delete category error:', err);
        res.status(500).json({ error: 'Failed to delete category.' });
    }
});

module.exports = router;
