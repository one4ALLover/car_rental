import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { getAutos, createOrder } from '../api/api'

function Booking() {
    const { id } = useParams()
    const navigate = useNavigate()

    const [auto, setAuto] = useState(null)
    const [issueDate, setIssueDate] = useState('')
    const [returnDate, setReturnDate] = useState('')

    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')

    const now = new Date()

    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0')
    ].join('-')

    useEffect(() => {
        getAutos()
            .then(autos => {
                const selectedAuto = autos.find(
                    item => item.auto_id === Number(id)
                )

                if (!selectedAuto) {
                    throw new Error('Автомобиль не найден')
                }

                setAuto(selectedAuto)
            })
            .catch(error => setError(error.message))
            .finally(() => setLoading(false))
    }, [id])

    const days = issueDate && returnDate
        ? Math.max(
            0,
            (new Date(returnDate) - new Date(issueDate))
                / 86400000
        )
        : 0

    const total = auto
        ? days * Number(auto.daily_rate)
        : 0

    async function handleSubmit(event) {
        event.preventDefault()
        setError('')

        if (issueDate < today || days <= 0) {
            setError('Укажите корректные даты аренды')
            return
        }

        setSubmitting(true)

        try {
            await createOrder({
                auto_id: auto.auto_id,
                issue_date: issueDate,
                return_date: returnDate
            })

            navigate('/profile')

        } catch (error) {
            setError(error.message)

        } finally {
            setSubmitting(false)
        }
    }

    if (loading) {
        return <p>Загрузка автомобиля...</p>
    }

    if (!auto) {
        return <p className="error-message">{error}</p>
    }

    return (
        <section className="booking-card">
            <Link to="/" className="back-link">
                ← Вернуться в каталог
            </Link>

            <h1>Аренда автомобиля</h1>

            <div className="booking-auto">
                <h2>{auto.mark_name} {auto.model}</h2>

                <p>{auto.type_name}</p>
                <p>Год выпуска: {auto.year}</p>

                <strong>
                    {Number(auto.daily_rate).toLocaleString('ru-RU')}
                    {' '}₽ / сутки
                </strong>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="booking-dates">
                    <label>
                        Дата получения
                        <input
                            type="date"
                            min={today}
                            value={issueDate}
                            onChange={event =>
                                setIssueDate(event.target.value)
                            }
                            required
                        />
                    </label>

                    <label>
                        Дата возврата
                        <input
                            type="date"
                            min={issueDate || today}
                            value={returnDate}
                            onChange={event =>
                                setReturnDate(event.target.value)
                            }
                            required
                        />
                    </label>
                </div>

                <div className="booking-summary">
                    <p>Продолжительность: {days} сут.</p>

                    <h2>
                        {total.toLocaleString('ru-RU')} ₽
                    </h2>

                    <p className="muted">
                        Предварительная стоимость без учёта скидки
                    </p>
                </div>

                {error && (
                    <p className="error-message">{error}</p>
                )}

                <button
                    type="submit"
                    disabled={
                        submitting ||
                        days <= 0 ||
                        issueDate < today
                    }
                >
                    {submitting
                        ? 'Отправка...'
                        : 'Отправить заявку'}
                </button>

                <p className="muted">
                    Заявка будет отправлена администратору
                    на рассмотрение.
                </p>
            </form>
        </section>
    )
}

export default Booking