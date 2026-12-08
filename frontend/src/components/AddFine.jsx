import { useState } from 'react'
import {
    getFines,
    getOrderFines,
    addOrderFine
} from '../api/api'

function AddFine({ orderId, onSuccess }) {
    const [expanded, setExpanded] = useState(false)
    const [fines, setFines] = useState([])
    const [selectedFine, setSelectedFine] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    async function handleOpen() {
        setExpanded(true)
        setLoading(true)
        setError('')
        setSelectedFine('')

        try {
            const [catalog, assigned] = await Promise.all([
                getFines(),
                getOrderFines(orderId)
            ])

            const availableFines = catalog.filter(fine =>
                !assigned.some(item =>
                    item.fine_id === fine.fine_id
                )
            )

            setFines(availableFines)

        } catch (error) {
            setError(error.message)
        } finally {
            setLoading(false)
        }
    }

    async function handleSubmit(event) {
        event.preventDefault()

        if (!selectedFine || loading) return

        if (!window.confirm('Начислить выбранный штраф?')) {
            return
        }

        setLoading(true)
        setError('')

        try {
            await addOrderFine(
                orderId,
                Number(selectedFine)
            )
        } catch (error) {
            setError(error.message)
            setLoading(false)
            return
        }

        setExpanded(false)
        setSelectedFine('')
        setLoading(false)

        await onSuccess()
    }

    if (!expanded) {
        return (
            <button
                className="secondary-button"
                onClick={handleOpen}
            >
                Начислить штраф
            </button>
        )
    }

    return (
        <form
            className="add-fine-form"
            onSubmit={handleSubmit}
        >
            <label>Выберите штраф</label>

            <select
                value={selectedFine}
                onChange={event =>
                    setSelectedFine(event.target.value)
                }
                disabled={loading}
                required
            >
                <option value="">
                    Выберите из списка
                </option>

                {fines.map(fine => (
                    <option
                        key={fine.fine_id}
                        value={fine.fine_id}
                    >
                        {fine.type} — {Number(fine.cost)
                            .toLocaleString('ru-RU')} ₽
                    </option>
                ))}
            </select>

            {!loading && !error && fines.length === 0 && (
                <p>Нет доступных штрафов</p>
            )}

            {error && (
                <p className="error-message">{error}</p>
            )}

            <div className="order-actions">
                <button
                    type="submit"
                    className="danger-button"
                    disabled={loading || !selectedFine}
                >
                    {loading ? 'Подождите...' : 'Начислить'}
                </button>

                <button
                    type="button"
                    className="secondary-button"
                    disabled={loading}
                    onClick={() => setExpanded(false)}
                >
                    Отмена
                </button>
            </div>
        </form>
    )
}

export default AddFine