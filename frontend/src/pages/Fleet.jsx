import { useState, useEffect } from 'react'
import {
    getAdminAutos,
    getAutoDictionaries,
    updateAutoStatus
} from '../api/api'

import AutoForm from '../components/AutoForm'

function Fleet() {
    const [autos, setAutos] = useState([])
    const [dictionaries, setDictionaries] = useState({
        marks: [],
        types: []
    })

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [formOpen, setFormOpen] = useState(false)
    const [editingAuto, setEditingAuto] = useState(null)
    const [processing, setProcessing] = useState(null)

    useEffect(() => {
        Promise.all([
            getAdminAutos(),
            getAutoDictionaries()
        ])
            .then(([autosData, dictionariesData]) => {
                setAutos(autosData)
                setDictionaries(dictionariesData)
            })
            .catch(error => setError(error.message))
            .finally(() => setLoading(false))
    }, [])

    function handleCreate() {
        setEditingAuto(null)
        setFormOpen(true)
    }

    function handleEdit(auto) {
        setEditingAuto(auto)
        setFormOpen(true)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    function handleClose() {
        setFormOpen(false)
        setEditingAuto(null)
    }

    async function handleSuccess() {
        handleClose()
        setError('')

        try {
            setAutos(await getAdminAutos())
        } catch (error) {
            setError(error.message)
        }
    }

    async function handleStatus(auto) {
        const nextStatus = !auto.is_active

        const message = nextStatus
            ? 'Вернуть автомобиль в прокат?'
            : 'Снять автомобиль с проката?'

        if (!window.confirm(message)) return

        setProcessing(auto.auto_id)
        setError('')

        try {
            await updateAutoStatus(
                auto.auto_id,
                nextStatus
            )

            setAutos(await getAdminAutos())

        } catch (error) {
            setError(error.message)
        } finally {
            setProcessing(null)
        }
    }

    const activeCount = autos.filter(
        auto => auto.is_active
    ).length

    if (loading) {
        return <p>Загрузка автопарка...</p>
    }

    return (
        <section>
            <div className="admin-toolbar">
                <h1>Управление автопарком</h1>

                <button
                    onClick={handleCreate}
                    disabled={formOpen || processing !== null}
                >
                    Добавить автомобиль
                </button>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <p>Всего автомобилей</p>
                    <strong>{autos.length}</strong>
                </div>

                <div className="stat-card">
                    <p>В прокате</p>
                    <strong>{activeCount}</strong>
                </div>

                <div className="stat-card">
                    <p>Снято с проката</p>
                    <strong>
                        {autos.length - activeCount}
                    </strong>
                </div>
            </div>

            {error && (
                <p className="error-message">{error}</p>
            )}

            {formOpen && (
                <AutoForm
                    key={editingAuto?.auto_id ?? 'new'}
                    auto={editingAuto}
                    dictionaries={dictionaries}
                    onSuccess={handleSuccess}
                    onCancel={handleClose}
                />
            )}

            <div className="orders-grid">
                {autos.map(auto => (
                    <article
                        className="order-card"
                        key={auto.auto_id}
                    >
                        <div className="order-header">
                            <span className="muted">
                                Автомобиль №{auto.auto_id}
                            </span>

                            <span className={
                                `order-status ${
                                    auto.is_active
                                        ? 'status-completed'
                                        : 'status-cancelled'
                                }`
                            }>
                                {auto.is_active
                                    ? 'В прокате'
                                    : 'Неактивен'}
                            </span>
                        </div>

                        <h2>
                            {auto.mark_name} {auto.model}
                        </h2>

                        <p>Тип: {auto.type_name}</p>
                        <p>Год выпуска: {auto.year}</p>
                        <p>Госномер: {auto.plate_number}</p>

                        <p>
                            Стоимость автомобиля:{' '}
                            {Number(auto.cost)
                                .toLocaleString('ru-RU')} ₽
                        </p>

                        <div className="order-footer">
                            <strong className="order-price">
                                {Number(auto.daily_rate)
                                    .toLocaleString('ru-RU')}
                                {' '}₽/сутки
                            </strong>
                        </div>

                        <div className="order-actions">
                            <button
                                className="secondary-button"
                                disabled={
                                    formOpen ||
                                    processing !== null
                                }
                                onClick={() => handleEdit(auto)}
                            >
                                Редактировать
                            </button>

                            <button
                                className={
                                    auto.is_active
                                        ? 'danger-button'
                                        : 'success-button'
                                }
                                disabled={
                                    formOpen ||
                                    processing !== null
                                }
                                onClick={() => handleStatus(auto)}
                            >
                                {auto.is_active
                                    ? 'Снять с проката'
                                    : 'Вернуть в прокат'}
                            </button>
                        </div>
                    </article>
                ))}
            </div>
        </section>
    )
}

export default Fleet