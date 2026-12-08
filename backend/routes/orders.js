const express = require('express');
const pool = require('../db');

const {
    requireAuth,
    requireClient,
    requireAdmin
} = require('../middleware/auth');

const router = express.Router();

function isValidDate(value) {
    if (
        typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const date = new Date(value);

    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value &&
        Number(value.slice(0, 4)) >= 1000
    );
}

// Создание заявки на аренду
router.post('/', requireAuth, requireClient, async (req, res) => {
    const {
        auto_id,
        issue_date,
        return_date
    } = req.body ?? {};

    if (
        !Number.isSafeInteger(auto_id) ||
        auto_id <= 0 ||
        !isValidDate(issue_date) ||
        !isValidDate(return_date) ||
        return_date <= issue_date
    ) {
        return res.status(400).json({
            error: 'Некорректные данные заявки'
        });
    }

    try {
        const [dates] = await pool.query(`
            SELECT DATE_FORMAT(
                CURRENT_DATE(),
                '%Y-%m-%d'
            ) AS today
        `);

        if (issue_date < dates[0].today) {
            return res.status(400).json({
                error: 'Дата начала аренды уже прошла'
            });
        }

        const [result] = await pool.execute(`
            INSERT INTO orrder (
                auto_id,
                client_id,
                issue_date,
                return_date,
                daily_rate,
                result,
                status
            )
            SELECT
                auto_id,
                ?,
                ?,
                ?,
                daily_rate,
                0,
                'pending'
            FROM auto
            WHERE auto_id = ?
                AND is_active = TRUE
        `, [
            req.user.client_id,
            issue_date,
            return_date,
            auto_id
        ]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                error: 'Автомобиль недоступен'
            });
        }

        return res.status(201).json({
            message: 'Заявка успешно создана',
            order_id: result.insertId
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Ошибка сервера'
        });
    }
});

// Получение собственных заявок
router.get('/my', requireAuth, requireClient, async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT
                o.order_id,
                o.auto_id,
                m.mark_name,
                a.model,
                a.plate_number,
                DATE_FORMAT(
                    o.issue_date, '%Y-%m-%d'
                ) AS issue_date,
                DATE_FORMAT(
                    o.return_date, '%Y-%m-%d'
                ) AS return_date,
                DATE_FORMAT(
                    o.actual_return_date, '%Y-%m-%d'
                ) AS actual_return_date,
                o.daily_rate,
                o.result,
                o.status,
                o.created_at
            FROM orrder o
            JOIN auto a ON o.auto_id = a.auto_id
            JOIN mark m ON a.mark_id = m.mark_id
            WHERE o.client_id = ?
            ORDER BY o.created_at DESC, o.order_id DESC
        `, [req.user.client_id]);

        return res.json(rows);

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Ошибка сервера'
        });
    }
});

// Получение всех заявок администратором
router.get('/', requireAuth, requireAdmin, async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT
                o.order_id,
                o.auto_id,
                o.client_id,
                c.name AS client_name,
                c.phone AS client_phone,
                m.mark_name,
                a.model,
                a.plate_number,
                DATE_FORMAT(
                    o.issue_date, '%Y-%m-%d'
                ) AS issue_date,
                DATE_FORMAT(
                    o.return_date, '%Y-%m-%d'
                ) AS return_date,
                DATE_FORMAT(
                    o.actual_return_date, '%Y-%m-%d'
                ) AS actual_return_date,
                o.daily_rate,
                o.result,
                o.status,
                o.created_at
            FROM orrder o
            JOIN auto a ON o.auto_id = a.auto_id
            JOIN mark m ON a.mark_id = m.mark_id
            JOIN client c ON o.client_id = c.client_id
            ORDER BY o.created_at DESC, o.order_id DESC
        `);

        return res.json(rows);

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Ошибка сервера'
        });
    }
});

// Одобрение заявки администратором
router.patch(
    '/:id/approve',
    requireAuth,
    requireAdmin,
    async (req, res) => {

        const orderId = Number(req.params.id);

        if (
            !Number.isSafeInteger(orderId) ||
            orderId <= 0
        ) {
            return res.status(400).json({
                error: 'Некорректный ID заявки'
            });
        }

        let connection;

        try {
            connection = await pool.getConnection();

            await connection.beginTransaction();

            // Определяем автомобиль заявки
            const [orders] = await connection.execute(`
                SELECT auto_id
                FROM orrder
                WHERE order_id = ?
            `, [orderId]);

            if (orders.length === 0) {
                await connection.rollback();

                return res.status(404).json({
                    error: 'Заявка не найдена'
                });
            }

            const autoId = orders[0].auto_id;

            // Блокируем строку автомобиля
            const [autos] = await connection.execute(`
                SELECT auto_id, is_active
                FROM auto
                WHERE auto_id = ?
                FOR UPDATE
            `, [autoId]);

            if (!autos[0]?.is_active) {
                await connection.rollback();

                return res.status(409).json({
                    error: 'Автомобиль недоступен'
                });
            }

            // Получаем актуальное состояние заявки
            const [currentOrders] = await connection.execute(`
                SELECT
                    status,
                    DATE_FORMAT(
                        issue_date, '%Y-%m-%d'
                    ) AS issue_date,
                    DATE_FORMAT(
                        return_date, '%Y-%m-%d'
                    ) AS return_date,
                    issue_date < CURRENT_DATE() AS is_expired
                FROM orrder
                WHERE order_id = ?
                FOR UPDATE
            `, [orderId]);

            const order = currentOrders[0];

            if (
                !order ||
                order.status !== 'pending' ||
                order.is_expired
            ) {
                await connection.rollback();

                return res.status(409).json({
                    error: 'Заявку невозможно одобрить'
                });
            }

            // Проверяем пересечение периодов аренды
            const [conflicts] = await connection.execute(`
                SELECT order_id
                FROM orrder
                WHERE auto_id = ?
                    AND order_id <> ?
                    AND status IN ('approved', 'active')
                    AND issue_date < ?
                    AND return_date > ?
                LIMIT 1
                FOR UPDATE
            `, [
                autoId,
                orderId,
                order.return_date,
                order.issue_date
            ]);

            if (conflicts.length > 0) {
                await connection.rollback();

                return res.status(409).json({
                    error: 'Автомобиль уже забронирован на этот период'
                });
            }

            await connection.execute(`
                UPDATE orrder
                SET status = 'approved'
                WHERE order_id = ?
            `, [orderId]);

            await connection.commit();

            return res.json({
                message: 'Заявка одобрена'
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
    }
);

router.patch(
    '/:id/reject',
    requireAuth,
    requireAdmin,
    async (req, res) => {
        const orderId = Number(req.params.id);

        if (!Number.isSafeInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                error: 'Некорректный ID заявки'
            });
        }

        try {
            const [result] = await pool.execute(`
                UPDATE orrder
                SET status = 'rejected'
                WHERE order_id = ?
                    AND status = 'pending'
            `, [orderId]);

            if (result.affectedRows === 0) {
                return res.status(409).json({
                    error: 'Заявку невозможно отклонить'
                });
            }

            return res.json({
                message: 'Заявка отклонена'
            });

        } catch (error) {
            console.error(error);

            return res.status(500).json({
                error: 'Ошибка сервера'
            });
        }
    }
);

router.patch(
    '/:id/cancel',
    requireAuth,
    requireClient,
    async (req, res) => {
        const orderId = Number(req.params.id);

        if (!Number.isSafeInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                error: 'Некорректный ID заявки'
            });
        }

        try {
            const [result] = await pool.execute(`
                UPDATE orrder
                SET status = 'cancelled'
                WHERE order_id = ?
                    AND client_id = ?
                    AND status IN ('pending', 'approved')
            `, [
                orderId,
                req.user.client_id
            ]);

            if (result.affectedRows === 0) {
                return res.status(409).json({
                    error: 'Заявку невозможно отменить'
                });
            }

            return res.json({
                message: 'Заявка отменена'
            });

        } catch (error) {
            console.error(error);

            return res.status(500).json({
                error: 'Ошибка сервера'
            });
        }
    }
);

// Выдача автомобиля
router.patch(
    '/:id/issue',
    requireAuth,
    requireAdmin,
    async (req, res) => {
        const orderId = Number(req.params.id);

        if (!Number.isSafeInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                error: 'Некорректный ID заявки'
            });
        }

        let connection;

        try {
            connection = await pool.getConnection();
            await connection.beginTransaction();

            const [orders] = await connection.execute(`
                SELECT auto_id
                FROM orrder
                WHERE order_id = ?
            `, [orderId]);

            if (orders.length === 0) {
                await connection.rollback();

                return res.status(404).json({
                    error: 'Заявка не найдена'
                });
            }

            const autoId = orders[0].auto_id;

            // Блокируем автомобиль
            const [autos] = await connection.execute(`
                SELECT auto_id, is_active
                FROM auto
                WHERE auto_id = ?
                FOR UPDATE
            `, [autoId]);

            if (!autos[0]?.is_active) {
                await connection.rollback();

                return res.status(409).json({
                    error: 'Автомобиль недоступен'
                });
            }

            // Проверяем наличие незавершённой аренды
            const [activeOrders] = await connection.execute(`
                SELECT order_id
                FROM orrder
                WHERE auto_id = ?
                    AND status = 'active'
                LIMIT 1
                FOR UPDATE
            `, [autoId]);

            if (activeOrders.length > 0) {
                await connection.rollback();

                return res.status(409).json({
                    error: 'Автомобиль ещё не возвращён'
                });
            }

            // Выдаём автомобиль
            const [result] = await connection.execute(`
                UPDATE orrder
                SET status = 'active'
                WHERE order_id = ?
                    AND status = 'approved'
                    AND issue_date <= CURRENT_DATE()
                    AND return_date > CURRENT_DATE()
            `, [orderId]);

            if (result.affectedRows === 0) {
                await connection.rollback();

                return res.status(409).json({
                    error: 'Выдача автомобиля невозможна'
                });
            }

            await connection.commit();

            return res.json({
                message: 'Автомобиль выдан'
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
    }
);

// Возврат автомобиля
router.patch(
    '/:id/complete',
    requireAuth,
    requireAdmin,
    async (req, res) => {
        const orderId = Number(req.params.id);

        if (!Number.isSafeInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                error: 'Некорректный ID заявки'
            });
        }

        try {
            const [result] = await pool.execute(`
                UPDATE orrder
                SET
                    status = 'completed',
                    actual_return_date = CURRENT_DATE()
                WHERE order_id = ?
                    AND status = 'active'
            `, [orderId]);

            if (result.affectedRows === 0) {
                return res.status(409).json({
                    error: 'Завершение аренды невозможно'
                });
            }

            return res.json({
                message: 'Автомобиль возвращён'
            });

        } catch (error) {
            console.error(error);

            return res.status(500).json({
                error: 'Ошибка сервера'
            });
        }
    }
);

// Начисление штрафа
router.post('/:id/fines', requireAuth, requireAdmin, async (req, res) => {
    const orderId = Number(req.params.id);
    const { fine_id } = req.body ?? {};

    if (
        !Number.isSafeInteger(orderId) ||
        orderId <= 0 ||
        !Number.isSafeInteger(fine_id) ||
        fine_id <= 0
    ) {
        return res.status(400).json({
            error: 'Некорректные данные'
        });
    }

    let connection;

    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        // Получаем и блокируем заказ
        const [orders] = await connection.execute(`
            SELECT order_id, status
            FROM orrder
            WHERE order_id = ?
            FOR UPDATE
        `, [orderId]);

        if (orders.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                error: 'Заказ не найден'
            });
        }

        const order = orders[0];

        // Проверяем статус аренды
        if (!['active', 'completed'].includes(order.status)) {
            await connection.rollback();

            return res.status(409).json({
                error: 'Начисление штрафа невозможно'
            });
        }

        // Проверяем существование штрафа
        const [fines] = await connection.execute(`
            SELECT fine_id, cost
            FROM fine
            WHERE fine_id = ?
            FOR SHARE
        `, [fine_id]);

        if (fines.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                error: 'Штраф не найден'
            });
        }

        if (
            fines[0].cost === null ||
            Number(fines[0].cost) <= 0
        ) {
            await connection.rollback();

            return res.status(409).json({
                error: 'Некорректная стоимость штрафа'
            });
        }

        // Начисляем штраф
        await connection.execute(`
            INSERT INTO fine_order (order_id, fine_id)
            VALUES (?, ?)
        `, [orderId, fine_id]);

        // Получаем обновлённую стоимость заказа
        const [updatedOrders] = await connection.execute(`
            SELECT result
            FROM orrder
            WHERE order_id = ?
        `, [orderId]);

        await connection.commit();

        return res.status(201).json({
            message: 'Штраф успешно начислен',
            result: updatedOrders[0].result
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                error: 'Этот штраф уже начислен'
            });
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

// Получение штрафов конкретного заказа
router.get('/:id/fines', requireAuth, async (req, res) => {
    const orderId = Number(req.params.id);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
        return res.status(400).json({
            error: 'Некорректный ID заказа'
        });
    }

    try {
        const [orders] = await pool.execute(`
            SELECT order_id, client_id
            FROM orrder
            WHERE order_id = ?
        `, [orderId]);

        const order = orders[0];

        if (
            !order ||
            (
                req.user.role !== 'admin' &&
                (
                    req.user.role !== 'client' ||
                    req.user.client_id !== order.client_id
                )
            )
        ) {
            return res.status(404).json({
                error: 'Заказ не найден'
            });
        }

        const [fines] = await pool.execute(`
            SELECT
                f.fine_id,
                f.type,
                f.cost
            FROM fine_order fo
            JOIN fine f ON fo.fine_id = f.fine_id
            WHERE fo.order_id = ?
            ORDER BY f.fine_id
        `, [orderId]);

        return res.json(fines);

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Ошибка сервера'
        });
    }
});

module.exports = router;