const pool = require('../db');
const { hashPassword } = require('../utils/security');

async function createAdmin() {
    try {
        const login = process.env.ADMIN_LOGIN;
        const password = process.env.ADMIN_PASSWORD;

        if (
            !login ||
            !/^[a-zA-Z0-9_]{3,50}$/.test(login) ||
            !password ||
            password.length < 12 ||
            password.length > 128
        ) {
            throw new Error(
                'Некорректный логин или пароль администратора'
            );
        }

        const passwordHash = await hashPassword(password);

        const [result] = await pool.execute(
            `INSERT INTO users
                (login, password_hash, role, client_id)
             VALUES (?, ?, 'admin', NULL)`,
            [login, passwordHash]
        );

        console.log('Администратор успешно создан');
        console.log('ID:', result.insertId);
        console.log('Логин:', login);

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            console.error('Такой логин уже существует');
        } else {
            console.error(error.message);
        }

        process.exitCode = 1;

    } finally {
        await pool.end();
    }
}

createAdmin();