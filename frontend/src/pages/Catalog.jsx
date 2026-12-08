import { useState, useEffect } from 'react'
import { getAutos } from '../api/api'
import CarCard from '../components/CarCard'

function Catalog() {
    const [autos, setAutos] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        getAutos()
            .then(setAutos)
            .catch(error => setError(error.message))
            .finally(() => setLoading(false))
    }, [])

    if (loading) {
        return <p>Загрузка автомобилей...</p>
    }

    if (error) {
        return <p>Ошибка: {error}</p>
    }

    return (
        <section>
            <h1>Каталог автомобилей</h1>

            <div className="car-grid">
                {autos.map(auto => (
                    <CarCard
                        key={auto.auto_id}
                        auto={auto}
                    />
                ))}
            </div>
        </section>
    )
}

export default Catalog