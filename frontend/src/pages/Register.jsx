import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../api/api'

function Register() {
    const [form, setForm] = useState({
        login: '',
        password: '',
        name: '',
        phone: '',
        address: ''
    })

    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const navigate = useNavigate()

    function handleChange(event) {
        const { name, value } = event.target

        setForm(previous => ({
            ...previous,
            [name]: value
        }))
    }

    async function handleSubmit(event) {
        event.preventDefault()

        setError('')
        setLoading(true)

        try {
            await register(form)
            navigate('/login')
        } catch (error) {
            setError(error.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <section className="auth-card">
            <h1>Регистрация</h1>

            <form onSubmit={handleSubmit}>
                <label>
                    Имя

                    <input
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        maxLength={30}
                        autoComplete="name"
                        required
                    />
                </label>

                <label>
                    Телефон

                    <input
                        type="tel"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        maxLength={12}
                        autoComplete="tel"
                        required
                    />
                </label>

                <label>
                    Адрес

                    <input
                        name="address"
                        value={form.address}
                        onChange={handleChange}
                        maxLength={30}
                        autoComplete="street-address"
                        required
                    />
                </label>

                <label>
                    Логин

                    <input
                        name="login"
                        value={form.login}
                        onChange={handleChange}
                        minLength={3}
                        maxLength={50}
                        pattern="[a-zA-Z0-9_]{3,50}"
                        autoComplete="username"
                        required
                    />
                </label>

                <label>
                    Пароль

                    <input
                        type="password"
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        minLength={8}
                        maxLength={128}
                        autoComplete="new-password"
                        required
                    />
                </label>

                {error && (
                    <p className="error-message">{error}</p>
                )}

                <button type="submit" disabled={loading}>
                    {loading
                        ? 'Регистрация...'
                        : 'Создать аккаунт'}
                </button>
            </form>

            <p>
                Уже есть аккаунт?{' '}
                <Link to="/login">Войти</Link>
            </p>
        </section>
    )
}

export default Register