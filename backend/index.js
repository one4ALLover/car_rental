const pool = require('./db');

async function main() {
    try {
        const [rows] = await pool.query(
            'SELECT auto_id, model, daily_rate FROM auto'
        );

        console.log('Подключение к MySQL успешно!');
        console.table(rows);
    } catch (error) {
        console.error('Ошибка подключения:', error.message);
    } finally {
        await pool.end();
    }
}

main();