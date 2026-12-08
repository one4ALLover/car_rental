import { useState, useEffect } from 'react'
import {
    getOrders,
    approveOrder,
    rejectOrder,
    issueOrder,
    completeOrder
} from '../api/api'

import OrderStatus from '../components/OrderStatus'
import { formatDate } from '../utils/format'
import OrderFines from '../components/OrderFines'
import AddFine from '../components/AddFine'

const actions = {
    approve: approveOrder,
    reject: rejectOrder,
    issue: issueOrder,
    complete: completeOrder
}

const confirmations = {
    approve: 'Одобрить заявку?',
    reject: 'Отклонить заявку?',
    issue: 'Подтвердить выдачу автомобиля?',
    complete: 'Подтвердить возврат автомобиля?'
}

function Admin() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [processing, setProcessing] = useState(null)
    const [filter, setFilter] = useState('all')
    const [fineVersion, setFineVersion] = useState(0)

    useEffect(() => {
        getOrders()
            .then(setOrders)
            .catch(error => setError(error.message))
            .finally(() => setLoading(false))
    }, [])

    async function handleFineSuccess() {
        setError('')
        setFineVersion(version => version + 1)

        try {
            const updatedOrders = await getOrders()
            setOrders(updatedOrders)
        } catch (error) {
            setError(error.message)
        }
    }

    async function handleAction(orderId, action) {
        if (!window.confirm(confirmations[action])) {
            return
        }

        setError('')
        setProcessing(orderId)

        try {
            await actions[action](orderId)

            const updatedOrders = await getOrders()
            setOrders(updatedOrders)

        } catch (error) {
            setError(error.message)

        } finally {
            setProcessing(null)
        }
    }

    const filteredOrders = filter === 'all'
        ? orders
        : orders.filter(order => order.status === filter)

    const pendingCount = orders.filter(
        order => order.status === 'pending'
    ).length

    const approvedCount = orders.filter(
        order => order.status === 'approved'
    ).length

    const activeCount = orders.filter(
        order => order.status === 'active'
    ).length

    if (loading) {
        return <p>Загрузка заявок...</p>
    }

    return (
        <section>
            <h1>Панель управления</h1>

            <div className="stats-grid">
                <div className="stat-card">
                    <p>Всего заявок</p>
                    <strong>{orders.length}</strong>
                </div>

                <div className="stat-card">
                    <p>На рассмотрении</p>
                    <strong>{pendingCount}</strong>
                </div>

                <div className="stat-card">
                    <p>Одобрено</p>
                    <strong>{approvedCount}</strong>
                </div>

                <div className="stat-card">
                    <p>В аренде</p>
                    <strong>{activeCount}</strong>
                </div>
            </div>

            <div className="admin-toolbar">
                <h2>Заявки клиентов</h2>

                <select
                    value={filter}
                    onChange={event =>
                        setFilter(event.target.value)
                    }
                >
                    <option value="all">Все статусы</option>
                    <option value="pending">На рассмотрении</option>
                    <option value="approved">Одобрена</option>
                    <option value="active">В аренде</option>
                    <option value="completed">Завершена</option>
                    <option value="rejected">Отклонена</option>
                    <option value="cancelled">Отменена</option>
                </select>
            </div>

            {error && (
                <p className="error-message">{error}</p>
            )}

            {filteredOrders.length === 0 && !error && (
                <div className="empty-state">
                    Заявки не найдены
                </div>
            )}

            <div className="orders-grid">
                {filteredOrders.map(order => (
                    <article
                        className="order-card"
                        key={order.order_id}
                    >
                        <div className="order-header">
                            <span className="muted">
                                Заявка №{order.order_id}
                            </span>

                            <OrderStatus status={order.status} />
                        </div>

                        <h2>
                            {order.mark_name} {order.model}
                        </h2>

                        <p>Госномер: {order.plate_number}</p>

                        <div className="order-client">
                            <p>Клиент: {order.client_name}</p>
                            <p>Телефон: {order.client_phone}</p>
                        </div>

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
                            <>
                                <OrderFines
                                    key={`${order.order_id}-${fineVersion}`}
                                    orderId={order.order_id}
                                />

                                <AddFine
                                    orderId={order.order_id}
                                    onSuccess={handleFineSuccess}
                                />
                            </>
                        )}

                        <div className="order-footer">
                            <strong className="order-price">
                                {Number(order.result)
                                    .toLocaleString('ru-RU')}
                                {' '}₽
                            </strong>
                        </div>

                        <div className="order-actions">
                            {order.status === 'pending' && (
                                <>
                                    <button
                                        disabled={processing !== null}
                                        onClick={() =>
                                            handleAction(
                                                order.order_id,
                                                'approve'
                                            )
                                        }
                                    >
                                        Одобрить
                                    </button>

                                    <button
                                        className="danger-button"
                                        disabled={processing !== null}
                                        onClick={() =>
                                            handleAction(
                                                order.order_id,
                                                'reject'
                                            )
                                        }
                                    >
                                        Отклонить
                                    </button>
                                </>
                            )}

                            {order.status === 'approved' && (
                                <button
                                    disabled={processing !== null}
                                    onClick={() =>
                                        handleAction(
                                            order.order_id,
                                            'issue'
                                        )
                                    }
                                >
                                    Выдать автомобиль
                                </button>
                            )}

                            {order.status === 'active' && (
                                <button
                                    className="success-button"
                                    disabled={processing !== null}
                                    onClick={() =>
                                        handleAction(
                                            order.order_id,
                                            'complete'
                                        )
                                    }
                                >
                                    Принять автомобиль
                                </button>
                            )}
                        </div>

                        {processing === order.order_id && (
                            <p>Выполняется операция...</p>
                        )}
                    </article>
                ))}
            </div>
        </section>
    )
}

export default Admin