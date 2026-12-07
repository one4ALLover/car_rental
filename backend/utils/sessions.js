const pool = require('../db');

async function cleanupExpiredSessions() {
    try {
        const [result] = await pool.execute(`
            DELETE FROM sessions
            WHERE expires_at <= NOW()
        `);

        if (result.affectedRows > 0) {
            console.log(
                `Удалено просроченных сессий: ${result.affectedRows}`
            );
        }

    } catch (error) {
        console.error('Ошибка очистки сессий:', error);
    }
}

function startSessionCleanup() {
    cleanupExpiredSessions();

    setInterval(
        cleanupExpiredSessions,
        60 * 60 * 1000
    ).unref();
}

module.exports = {
    startSessionCleanup
};