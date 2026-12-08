import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getMyOrders, cancelOrder } from '../api/api'
import OrderStatus from '../components/OrderStatus'
import { formatDate } from '../utils/format'
import OrderFines from '../components/OrderFines'

function Profile({ user }) {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [processing, setProcessing] = useState(null)

    useEffect(() => {
        getMyOrders()
            .then(setOrders)
            .catch(error => setError(error.message))
            .finally(() => setLoading(false))
    }, [])

    async function handleCancel(orderId) {
        const confirmed = window.confirm(
            'Вы действительно хотите отменить заявку?'
        )

        if (!confirmed) return

        setError('')
        setProcessing(orderId)

        try {
            await cancelOrder(orderId)

            const updatedOrders = await getMyOrders()
            setOrders(updatedOrders)

        } catch (error) {
            setError(error.message)

        } finally {
            setProcessing(null)
        }
    }

    return (
        <section>
            <h1>Личный кабинет</h1>

            <p className="muted">
                Вы вошли как {user.login}
            </p>

            <h2>Мои заявки</h2>

            {error && (
                <p className="error-message">{error}</p>
            )}

            {loading ? (
                <p>Загрузка заявок...</p>
            ) : orders.length === 0 ? (
                !error && (
                    <div className="empty-state">
                        <p>У вас пока нет заявок</p>

                        <Link to="/" className="button-link">
                            Перейти в каталог
                        </Link>
                    </div>
                )
            ) : (
                <div className="orders-grid">
                    {orders.map(order => (
                        <article
                            className="order-card"
                            key={order.order_id}
                        >
                            <div className="order-header">
                                <span className="muted">
                                    Заявка №{order.order_id}
                                </span>

                                <OrderStatus
                                    status={order.status}
                                />
                            </div>

                            <h2>
                                {order.mark_name} {order.model}
                            </h2>

                            <p>
                                Госномер: {order.plate_number}
                            </p>

                            <p>
                                Получение: {formatDate(order.issue_date)}
                            </p>

                            <p>
                                Возврат: {formatDate(order.return_date)}
                            </p>

                            {order.actual_return_date && (
                                <p>
                                    Фактический возврат:{' '}
                                    {formatDate(order.actual_return_date)}
                                </p>
                            )}

                            {['active', 'completed'].includes(order.status) && (
                                <OrderFines orderId={order.order_id} />
                            )}

                            <div className="order-footer">
                                <strong className="order-price">
                                    {Number(order.result)
                                        .toLocaleString('ru-RU')}
                                    {' '}₽
                                </strong>

                                {['pending', 'approved']
                                    .includes(order.status) && (
                                    <button
                                        className="danger-button"
                                        disabled={processing !== null}
                                        onClick={() =>
                                            handleCancel(order.order_id)
                                        }
                                    >
                                        {processing === order.order_id
                                            ? 'Отмена...'
                                            : 'Отменить заявку'}
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </section>
    )
}

export default Profile