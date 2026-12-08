import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../api/api'

function Login({ onLogin }) {
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const navigate = useNavigate()

    async function handleSubmit(event) {
        event.preventDefault()

        setError('')
        setLoading(true)

        try {
            const data = await login({
                login: username,
                password
            })

            onLogin(data.user)

            navigate(
                data.user.role === 'admin'
                    ? '/admin'
                    : '/profile'
            )
        } catch (error) {
            setError(error.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <section className="auth-card">
            <h1>Вход в аккаунт</h1>

            <form onSubmit={handleSubmit}>
                <label>
                    Логин

                    <input
                        type="text"
                        value={username}
                        onChange={event => setUsername(event.target.value)}
                        autoComplete="username"
                        required
                    />
                </label>

                <label>
                    Пароль

                    <input
                        type="password"
                        value={password}
                        onChange={event => setPassword(event.target.value)}
                        autoComplete="current-password"
                        required
                    />
                </label>

                {error && (
                    <p className="error-message">{error}</p>
                )}

                <button type="submit" disabled={loading}>
                    {loading ? 'Вход...' : 'Войти'}
                </button>
            </form>

            <p>
                Нет аккаунта?{' '}
                <Link to="/register">
                    Зарегистрироваться
                </Link>
            </p>
        </section>
    )
}

export default Login