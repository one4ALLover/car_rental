function CarCard({ auto }) {
    return (
        <article className="car-card">
            <h2>
                {auto.mark_name} {auto.model}
            </h2>

            <p>{auto.type_name}</p>

            <p>Год выпуска: {auto.year}</p>

            <div className="car-price">
                {Number(auto.daily_rate).toLocaleString('ru-RU')} ₽ / сутки
            </div>
        </article>
    )
}

export default CarCard