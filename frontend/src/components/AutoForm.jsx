import { useState } from 'react'
import { createAuto, updateAuto } from '../api/api'

function AutoForm({ auto, dictionaries, onSuccess, onCancel }) {
    const [form, setForm] = useState({
        mark_id: auto?.mark_id ?? '',
        type_id: auto?.type_id ?? '',
        model: auto?.model ?? '',
        year: auto?.year ?? '',
        plate_number: auto?.plate_number ?? '',
        cost: auto?.cost ?? '',
        daily_rate: auto?.daily_rate ?? ''
    })

    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    function handleChange(event) {
        const { name, value } = event.target

        setForm(previous => ({
            ...previous,
            [name]: value
        }))
    }

    async function handleSubmit(event) {
        event.preventDefault()

        setLoading(true)
        setError('')

        const data = {
            ...form,
            mark_id: Number(form.mark_id),
            type_id: Number(form.type_id),
            year: Number(form.year),
            cost: Number(form.cost),
            daily_rate: Number(form.daily_rate)
        }

        try {
            if (auto) {
                await updateAuto(auto.auto_id, data)
            } else {
                await createAuto(data)
            }
        } catch (error) {
            setError(error.message)
            setLoading(false)
            return
        }

        setLoading(false)
        await onSuccess()
    }

    return (
        <form className="fleet-form" onSubmit={handleSubmit}>
            <h2>
                {auto
                    ? 'Редактирование автомобиля'
                    : 'Добавление автомобиля'}
            </h2>

            <div className="fleet-form-grid">
                <label>
                    Марка

                    <select
                        name="mark_id"
                        value={form.mark_id}
                        onChange={handleChange}
                        required
                    >
                        <option value="">Выберите марку</option>

                        {dictionaries.marks.map(mark => (
                            <option
                                key={mark.mark_id}
                                value={mark.mark_id}
                            >
                                {mark.mark_name}
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    Модель

                    <input
                        name="model"
                        value={form.model}
                        onChange={handleChange}
                        maxLength={50}
                        required
                    />
                </label>

                <label>
                    Тип автомобиля

                    <select
                        name="type_id"
                        value={form.type_id}
                        onChange={handleChange}
                        required
                    >
                        <option value="">Выберите тип</option>

                        {dictionaries.types.map(type => (
                            <option
                                key={type.type_id}
                                value={type.type_id}
                            >
                                {type.type_name}
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    Год выпуска

                    <input
                        type="number"
                        name="year"
                        value={form.year}
                        onChange={handleChange}
                        min={1900}
                        max={new Date().getFullYear() + 1}
                        required
                    />
                </label>

                <label>
                    Государственный номер

                    <input
                        name="plate_number"
                        value={form.plate_number}
                        onChange={handleChange}
                        maxLength={15}
                        required
                    />
                </label>

                <label>
                    Стоимость автомобиля, ₽

                    <input
                        type="number"
                        name="cost"
                        value={form.cost}
                        onChange={handleChange}
                        min="0.01"
                        max="9999999999.99"
                        step="0.01"
                        required
                    />
                </label>

                <label>
                    Стоимость аренды, ₽/сутки

                    <input
                        type="number"
                        name="daily_rate"
                        value={form.daily_rate}
                        onChange={handleChange}
                        min="0.01"
                        max="99999999.99"
                        step="0.01"
                        required
                    />
                </label>
            </div>

            {error && (
                <p className="error-message">{error}</p>
            )}

            <div className="order-actions">
                <button type="submit" disabled={loading}>
                    {loading
                        ? 'Сохранение...'
                        : auto
                            ? 'Сохранить изменения'
                            : 'Добавить автомобиль'}
                </button>

                <button
                    type="button"
                    className="secondary-button"
                    onClick={onCancel}
                    disabled={loading}
                >
                    Отмена
                </button>
            </div>
        </form>
    )
}

export default AutoForm