const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const { startSessionCleanup } = require('./utils/sessions');
const finesRouter = require('./routes/fines');

const authRouter = require('./routes/auth');
const ordersRouter = require('./routes/orders');
const csrfProtection = require('./middleware/csrf');
const autosRouter = require('./routes/autos');

const app = express();

const PORT = Number(process.env.PORT) || 3000;

// Глобальные middleware

app.use(helmet());
app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());
app.use(csrfProtection);

// Маршруты REST API

app.use('/api/auth', authRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/fines', finesRouter);
app.use('/api/autos', autosRouter);

// Запуск сервера

app.listen(PORT, '127.0.0.1', () => {
    console.log(
        `Сервер запущен: http://127.0.0.1:${PORT}`
    );
});

startSessionCleanup();