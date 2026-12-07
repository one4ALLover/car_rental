const express = require('express');
const { rateLimit } = require('express-rate-limit');
const pool = require('../db');


const {
    requireAuth,
    requireAdmin
} = require('../middleware/auth');

const {
    hashPassword,
    verifyPassword,
    generateToken,
    hashToken
} = require('../utils/security');

const router = express.Router();
const DUMMY_PASSWORD_HASH = '$argon2id$v=19$m=65536,t=3,p=1$P9BeatMV4BMNeRjJk476Sw$3C+V9mRCefhd1FbWUh7AruPBqTZdKL+ivUWewgLILD4';

// Настройки сессии

const SESSION_TTL_MS =
    Number(process.env.SESSION_TTL_HOURS || 24)
    * 60 * 60 * 1000;

const COOKIE_NAME = 'session_token';

const COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
};

// Ограничители запросов

const registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: {
        error: 'Слишком много попыток регистрации'
    }
});

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: {
        error: 'Слишком много попыток входа'
    }
});

// Регистрация

router.post('/register', registerLimiter, async (req, res) => {
    const { login, password, name, phone, address } = req.body ?? {};

    if (
        typeof login !== 'string' ||
        typeof password !== 'string' ||
        typeof name !== 'string' ||
        typeof phone !== 'string' ||
        typeof address !== 'string'
    ) {
        return res.status(400).json({
            error: 'Некорректные данные'
        });
    }

    if (
        !/^[a-zA-Z0-9_]{3,50}$/.test(login) ||
        password.length < 8 ||
        password.length > 128 ||
        name.trim().length === 0 ||
        name.length > 30 ||
        !/^\+?[0-9]{10,11}$/.test(phone) ||
        address.trim().length === 0 ||
        address.length > 30
    ) {
        return res.status(400).json({
            error: 'Неверный формат или длина полей'
        });
    }

    let connection;

    try {
        const passwordHash = await hashPassword(password);

        connection = await pool.getConnection();

        await connection.beginTransaction();

        const [clientResult] = await connection.execute(
            `INSERT INTO client (name, phone, address)
             VALUES (?, ?, ?)`,
            [name.trim(), phone, address.trim()]
        );

        const clientId = clientResult.insertId;

        const [userResult] = await connection.execute(
            `INSERT INTO users
                (login, password_hash, role, client_id)
             VALUES (?, ?, 'client', ?)`,
            [login, passwordHash, clientId]
        );

        await connection.commit();

        return res.status(201).json({
            message: 'Регистрация успешна',
            user_id: userResult.insertId
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                error: 'Логин уже занят'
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

// Вход в аккаунт

router.post('/login', loginLimiter, async (req, res) => {
    const { login, password } = req.body ?? {};

    if (
        typeof login !== 'string' ||
        typeof password !== 'string' ||
        !/^[a-zA-Z0-9_]{3,50}$/.test(login) ||
        password.length < 8 ||
        password.length > 128
    ) {
        return res.status(400).json({
            error: 'Некорректные данные'
        });
    }

    try {
        const [rows] = await pool.execute(
            `SELECT
                user_id,
                login,
                password_hash,
                role,
                client_id,
                is_active
             FROM users
             WHERE login = ?`,
            [login]
        );

        const user = rows[0];

        const passwordHash =
            user?.password_hash ?? DUMMY_PASSWORD_HASH;

        const passwordValid = await verifyPassword(
            passwordHash,
            password
        );

        if (
            !user ||
            !user.is_active ||
            !passwordValid
        ) {
            return res.status(401).json({
                error: 'Неверный логин или пароль'
            });
        }

        const token = generateToken();
        const tokenHash = hashToken(token);

        const expiresAt = new Date(
            Date.now() + SESSION_TTL_MS
        );

        await pool.execute(
            `INSERT INTO sessions
                (user_id, token_hash, expires_at)
             VALUES (?, ?, ?)`,
            [user.user_id, tokenHash, expiresAt]
        );

        res.cookie(COOKIE_NAME, token, {
            ...COOKIE_OPTIONS,
            maxAge: SESSION_TTL_MS
        });

        return res.status(200).json({
            message: 'Вход выполнен',
            user: {
                user_id: user.user_id,
                login: user.login,
                role: user.role,
                client_id: user.client_id
            }
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Ошибка сервера'
        });
    }
});

// Получение текущего пользователя

router.get('/me', requireAuth, (req, res) => {
    return res.json({
        user_id: req.user.user_id,
        login: req.user.login,
        role: req.user.role,
        client_id: req.user.client_id
    });
});

// Выход из аккаунта

router.post('/logout', requireAuth, async (req, res) => {
    try {
        await pool.execute(
            'DELETE FROM sessions WHERE session_id = ?',
            [req.user.session_id]
        );

        res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);

        return res.json({
            message: 'Выход выполнен'
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Ошибка сервера'
        });
    }
});

router.get(
    '/admin-check',
    requireAuth,
    requireAdmin,
    (req, res) => {
        res.json({
            message: 'Доступ администратора разрешён'
        });
    }
);

module.exports = router;