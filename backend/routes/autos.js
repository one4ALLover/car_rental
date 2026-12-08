const express = require('express');
const pool = require('../db');
const {
    requireAuth,
    requireAdmin
} = require('../middleware/auth');

const router = express.Router();

function validateAuto(body) {
    const {
        mark_id,
        type_id,
        model,
        year,
        plate_number,
        cost,
        daily_rate
    } = body ?? {};

    return (
        Number.isSafeInteger(mark_id) &&
        mark_id > 0 &&
        Number.isSafeInteger(type_id) &&
        type_id > 0 &&
        typeof model === 'string' &&
        model.trim().length > 0 &&
        model.trim().length <= 50 &&
        Number.isInteger(year) &&
        year >= 1900 &&
        year <= new Date().getFullYear() + 1 &&
        typeof plate_number === 'string' &&
        plate_number.trim().length > 0 &&
        plate_number.trim().length <= 15 &&
        Number.isFinite(cost) &&
        cost > 0 &&
        cost <= 9999999999.99 &&
        Number.isFinite(daily_rate) &&
        daily_rate > 0 &&
        daily_rate <= 99999999.99
    );
}

// Публичный каталог
router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT
                a.auto_id,
                m.mark_name,
                a.model,
                t.type_name,
                a.year,
                a.daily_rate
            FROM auto a
            JOIN mark m ON a.mark_id = m.mark_id
            JOIN type t ON a.type_id = t.type_id
            WHERE a.is_active = TRUE
            ORDER BY a.auto_id
        `);

        return res.json(rows);

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Ошибка сервера'
        });
    }
});

// Полный список автомобилей для администратора
router.get('/admin', requireAuth, requireAdmin, async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT
                a.auto_id,
                a.mark_id,
                m.mark_name,
                a.model,
                a.type_id,
                t.type_name,
                a.year,
                a.plate_number,
                a.cost,
                a.daily_rate,
                a.is_active
            FROM auto a
            JOIN mark m ON a.mark_id = m.mark_id
            JOIN type t ON a.type_id = t.type_id
            ORDER BY a.auto_id
        `);

        return res.json(rows);

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Ошибка сервера'
        });
    }
});

// Получение справочников
router.get('/dictionaries', requireAuth, requireAdmin, async (req, res) => {
    try {
        const [[marks], [types]] = await Promise.all([
            pool.query(`
                SELECT mark_id, mark_name
                FROM mark
                ORDER BY mark_name
            `),
            pool.query(`
                SELECT type_id, type_name
                FROM type
                ORDER BY type_name
            `)
        ]);

        return res.json({
            marks,
            types
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Ошибка сервера'
        });
    }
});

// Добавление автомобиля
router.post('/', requireAuth, requireAdmin, async (req, res) => {
    if (!validateAuto(req.body)) {
        return res.status(400).json({
            error: 'Некорректные данные автомобиля'
        });
    }

    const {
        mark_id,
        type_id,
        model,
        year,
        plate_number,
        cost,
        daily_rate
    } = req.body;

    try {
        const [result] = await pool.execute(`
            INSERT INTO auto (
                mark_id,
                type_id,
                model,
                year,
                plate_number,
                cost,
                daily_rate
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            mark_id,
            type_id,
            model.trim(),
            year,
            plate_number.trim().toUpperCase(),
            cost,
            daily_rate
        ]);

        return res.status(201).json({
            message: 'Автомобиль добавлен',
            auto_id: result.insertId
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                error: 'Госномер уже используется'
            });
        }

        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({
                error: 'Марка или тип не существуют'
            });
        }

        console.error(error);

        return res.status(500).json({
            error: 'Ошибка сервера'
        });
    }
});

// Редактирование автомобиля
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
    const autoId = Number(req.params.id);

    if (
        !Number.isSafeInteger(autoId) ||
        autoId <= 0 ||
        !validateAuto(req.body)
    ) {
        return res.status(400).json({
            error: 'Некорректные данные автомобиля'
        });
    }

    const {
        mark_id,
        type_id,
        model,
        year,
        plate_number,
        cost,
        daily_rate
    } = req.body;

    try {
        const [result] = await pool.execute(`
            UPDATE auto
            SET
                mark_id = ?,
                type_id = ?,
                model = ?,
                year = ?,
                plate_number = ?,
                cost = ?,
                daily_rate = ?
            WHERE auto_id = ?
        `, [
            mark_id,
            type_id,
            model.trim(),
            year,
            plate_number.trim().toUpperCase(),
            cost,
            daily_rate,
            autoId
        ]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                error: 'Автомобиль не найден'
            });
        }

        return res.json({
            message: 'Автомобиль обновлён'
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                error: 'Госномер уже используется'
            });
        }

        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({
                error: 'Марка или тип не существуют'
            });
        }

        console.error(error);

        return res.status(500).json({
            error: 'Ошибка сервера'
        });
    }
});

// Изменение доступности автомобиля
router.patch('/:id/status', requireAuth, requireAdmin, async (req, res) => {
    const autoId = Number(req.params.id);
    const { is_active } = req.body ?? {};

    if (
        !Number.isSafeInteger(autoId) ||
        autoId <= 0 ||
        typeof is_active !== 'boolean'
    ) {
        return res.status(400).json({
            error: 'Некорректные данные'
        });
    }

    let connection;

    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [autos] = await connection.execute(`
            SELECT auto_id
            FROM auto
            WHERE auto_id = ?
            FOR UPDATE
        `, [autoId]);

        if (autos.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                error: 'Автомобиль не найден'
            });
        }

        if (!is_active) {
            const [orders] = await connection.execute(`
                SELECT order_id
                FROM orrder
                WHERE auto_id = ?
                AND status IN ('approved', 'active')
                LIMIT 1
                FOR UPDATE
            `, [autoId]);

            if (orders.length > 0) {
                await connection.rollback();

                return res.status(409).json({
                    error: 'У автомобиля есть одобренные или активные аренды'
                });
            }
        }

        await connection.execute(`
            UPDATE auto
            SET is_active = ?
            WHERE auto_id = ?
        `, [is_active, autoId]);

        await connection.commit();

        return res.json({
            message: is_active
                ? 'Автомобиль возвращён в прокат'
                : 'Автомобиль снят с проката'
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error(error);

        return res.status(500).json({
            error: 'Ошибка сервера'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});

module.exports = router;