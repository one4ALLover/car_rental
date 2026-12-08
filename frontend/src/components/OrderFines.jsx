import { useState } from 'react'
import { getOrderFines } from '../api/api'

function OrderFines({ orderId }) {
    const [fines, setFines] = useState([])
    const [expanded, setExpanded] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    async function handleToggle() {
        if (expanded) {
            setExpanded(false)
            return
        }

        setExpanded(true)
        setLoading(true)
        setError('')

        try {
            const data = await getOrderFines(orderId)
            setFines(data)
        } catch (error) {
            setError(error.message)
        } finally {
            setLoading(false)
        }
    }

    const total = fines.reduce(
        (sum, fine) => sum + Number(fine.cost),
        0
    )

    return (
        <div className="order-fines">
            <button
                type="button"
                className="secondary-button"
                onClick={handleToggle}
                disabled={loading}
            >
                {expanded ? 'Скрыть штрафы' : 'Показать штрафы'}
            </button>

            {expanded && (
                <div className="fines-content">
                    {loading ? (
                        <p>Загрузка штрафов...</p>
                    ) : error ? (
                        <p className="error-message">{error}</p>
                    ) : fines.length === 0 ? (
                        <p>Штрафы отсутствуют</p>
                    ) : (
                        <>
                            {fines.map(fine => (
                                <div
                                    className="fine-item"
                                    key={fine.fine_id}
                                >
                                    <span>{fine.type}</span>

                                    <strong>
                                        {Number(fine.cost)
                                            .toLocaleString('ru-RU')} ₽
                                    </strong>
                                </div>
                            ))}

                            <div className="fines-total">
                                <span>Всего штрафов:</span>

                                <strong>
                                    {total.toLocaleString('ru-RU')} ₽
                                </strong>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    )
}

export default OrderFines