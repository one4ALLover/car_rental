const statusLabels = {
    pending: 'На рассмотрении',
    approved: 'Одобрена',
    active: 'В аренде',
    completed: 'Завершена',
    rejected: 'Отклонена',
    cancelled: 'Отменена'
}

function OrderStatus({ status }) {
    return (
        <span className={`order-status status-${status}`}>
            {statusLabels[status] || status}
        </span>
    )
}

export default OrderStatus