const express = require('express');
const pool = require('./db');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { startSessionCleanup } = require('./utils/sessions');
const finesRouter = require('./routes/fines');

const authRouter = require('./routes/auth');
const ordersRouter = require('./routes/orders');
const csrfProtection = require('./middleware/csrf');

const app = express();

const PORT = Number(process.env.PORT) || 3000;

// Глобальные middleware

app.use(helmet());
app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());
app.use(csrfProtection);

// Маршруты аутентификации

app.use('/api/auth', authRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/fines', finesRouter);

// Каталог автомобилей

app.get('/api/autos', async (req, res) => {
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

        res.json(rows);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: 'Ошибка сервера'
        });
    }
});

// Запуск сервера

app.listen(PORT, '127.0.0.1', () => {
    console.log(
        `Сервер запущен: http://127.0.0.1:${PORT}`
    );
});

startSessionCleanup();