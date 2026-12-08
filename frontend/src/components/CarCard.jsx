import { Link } from 'react-router-dom'

function CarCard({ auto, user }) {
    return (
        <article className="car-card">
            <h2>{auto.mark_name} {auto.model}</h2>

            <p>{auto.type_name}</p>
            <p>Год выпуска: {auto.year}</p>

            <div className="car-price">
                {Number(auto.daily_rate).toLocaleString('ru-RU')}
                {' '}₽ / сутки
            </div>

            {user?.role !== 'admin' && (
                <Link
                    to={`/booking/${auto.auto_id}`}
                    className="button-link"
                >
                    Арендовать
                </Link>
            )}
        </article>
    )
}

export default CarCard