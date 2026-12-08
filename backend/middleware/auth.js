const pool = require('../db');
const { hashToken } = require('../utils/security');

async function requireAuth(req, res, next) {
    const token = req.cookies.session_token;

    if (
        typeof token !== 'string' ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        return res.status(401).json({
            error: 'Необходима авторизация'
        });
    }

    try {
        const tokenHash = hashToken(token);

        const [rows] = await pool.execute(`
            SELECT
                s.session_id,
                u.user_id,
                u.login,
                u.role,
                u.client_id
            FROM sessions s
            JOIN users u ON s.user_id = u.user_id
            WHERE s.token_hash = ?
                AND s.expires_at > NOW()
                AND u.is_active = TRUE
        `, [tokenHash]);

        if (rows.length === 0) {
            return res.status(401).json({
                error: 'Недействительная или просроченная сессия'
            });
        }

        req.user = rows[0];

        next();

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Ошибка сервера'
        });
    }
}

function requireAdmin(req, res, next) {
    if (!req.user) {
        return res.status(401).json({
            error: 'Необходима авторизация'
        });
    }

    if (req.user.role !== 'admin') {
        return res.status(403).json({
            error: 'Недостаточно прав'
        });
    }

    next();
}

function requireClient(req, res, next) {
    if (!req.user) {
        return res.status(401).json({
            error: 'Необходима авторизация'
        });
    }

    if (req.user.role !== 'client' || !req.user.client_id) {
        return res.status(403).json({
            error: 'Доступ разрешён только клиентам'
        });
    }

    next();
}

module.exports = {
    requireAuth,
    requireAdmin,
    requireClient
};