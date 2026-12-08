import { useState, useEffect } from 'react'
import {
    Routes,
    Route,
    Navigate,
    useNavigate
} from 'react-router-dom'

import Header from './components/Header'
import Catalog from './pages/Catalog'
import Login from './pages/Login'
import Register from './pages/Register'

import { getMe, logout } from './api/api'

import './App.css'

function App() {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const navigate = useNavigate()

    useEffect(() => {
        let cancelled = false

        getMe()
            .then(data => {
                if (!cancelled) {
                    setUser(data)
                }
            })
            .catch(error => {
                if (!cancelled && error.status !== 401) {
                    setError(error.message)
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false)
                }
            })

        return () => {
            cancelled = true
        }
    }, [])

    async function handleLogout() {
        setError('')

        try {
            await logout()
            setUser(null)
            navigate('/')
        } catch (error) {
            if (error.status === 401) {
                setUser(null)
                navigate('/')
            } else {
                setError(error.message)
            }
        }
    }

    if (loading) {
        return <p className="container">Загрузка...</p>
    }

    return (
        <>
            <Header
                user={user}
                onLogout={handleLogout}
            />

            <main className="container">
                {error && (
                    <p className="error-message">{error}</p>
                )}

                <Routes>
                    <Route
                        path="/"
                        element={<Catalog />}
                    />

                    <Route
                        path="/login"
                        element={
                            user
                                ? <Navigate to="/" replace />
                                : <Login onLogin={setUser} />
                        }
                    />

                    <Route
                        path="/register"
                        element={
                            user
                                ? <Navigate to="/" replace />
                                : <Register />
                        }
                    />

                    <Route
                        path="/profile"
                        element={
                            user?.role === 'client'
                                ? <h1>Личный кабинет</h1>
                                : <Navigate to="/" replace />
                        }
                    />

                    <Route
                        path="/admin"
                        element={
                            user?.role === 'admin'
                                ? <h1>Панель управления</h1>
                                : <Navigate to="/" replace />
                        }
                    />

                    <Route
                        path="*"
                        element={<h1>Страница не найдена</h1>}
                    />
                </Routes>
            </main>
        </>
    )
}

export default App