import { useState, useEffect, useRef } from 'react'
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
import Booking from './pages/Booking'
import Profile from './pages/Profile'
import Admin from './pages/Admin'
import Fleet from './pages/Fleet'

import { getMe, logout } from './api/api'

import './App.css'

function App() {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const channelRef = useRef(null)
    const requestVersion = useRef(0)

    const navigate = useNavigate()

    useEffect(() => {
        let cancelled = false

        const channel = new BroadcastChannel('auth')
        channelRef.current = channel

        async function syncSession() {
            const version = ++requestVersion.current

            try {
                const data = await getMe()

                if (
                    !cancelled &&
                    version === requestVersion.current
                ) {
                    setUser(data)
                    setError('')
                }

            } catch (error) {
                if (
                    !cancelled &&
                    version === requestVersion.current
                ) {
                    setUser(null)

                    if (error.status === 401) {
                        setError('')
                    } else {
                        setError(error.message)
                    }
                }

            } finally {
                if (
                    !cancelled &&
                    version === requestVersion.current
                ) {
                    setLoading(false)
                }
            }
        }

        function handleVisibility() {
            if (document.visibilityState === 'visible') {
                syncSession()
            }
        }

        channel.onmessage = () => {
            syncSession()
        }

        window.addEventListener('focus', syncSession)

        document.addEventListener(
            'visibilitychange',
            handleVisibility
        )

        syncSession()

        return () => {
            cancelled = true

            channel.close()
            channelRef.current = null

            window.removeEventListener(
                'focus',
                syncSession
            )

            document.removeEventListener(
                'visibilitychange',
                handleVisibility
            )
        }
    }, [])

    function handleLogin(newUser) {
        requestVersion.current++

        setUser(newUser)
        setError('')
        setLoading(false)

        channelRef.current?.postMessage('session-changed')
    }

    async function handleLogout() {
        setError('')

        try {
            await logout()

        } catch (error) {
            if (error.status !== 401) {
                setError(error.message)
                return
            }
        }

        requestVersion.current++

        setUser(null)
        setLoading(false)

        channelRef.current?.postMessage('session-changed')

        navigate('/')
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

                <Routes key={user?.user_id ?? 'guest'}>
                    <Route
                        path="/"
                        element={<Catalog user={user} />}
                    />

                    <Route
                        path="/login"
                        element={
                            user
                                ? <Navigate to="/" replace />
                                : <Login onLogin={handleLogin} />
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
                                ? <Profile user={user} />
                                : <Navigate to="/" replace />
                        }
                    />

                    <Route
                        path="/admin"
                        element={
                            user?.role === 'admin'
                                ? <Admin />
                                : <Navigate to="/" replace />
                        }
                    />

                    <Route
                        path="/booking/:id"
                        element={
                            user?.role === 'client'
                                ? <Booking />
                                : <Navigate
                                    to={user ? '/' : '/login'}
                                    replace
                                />
                        }
                    />

                    <Route
                        path="/admin/fleet"
                        element={
                            user?.role === 'admin'
                                ? <Fleet />
                                : <Navigate to="/" replace />
                        }
                    />

                    <Route
                        path="*"
                        element={
                            <h1>Страница не найдена</h1>
                        }
                    />
                </Routes>
            </main>
        </>
    )
}

export default App