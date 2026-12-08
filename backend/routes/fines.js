const express = require('express');
const pool = require('../db');
const {
    requireAuth,
    requireAdmin
} = require('../middleware/auth');

const router = express.Router();

// Получение справочника штрафов
router.get('/', requireAuth, requireAdmin, async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT
                fine_id,
                type,
                cost
            FROM fine
            ORDER BY fine_id
        `);

        return res.json(rows);

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Ошибка сервера'
        });
    }
});

module.exports = router;