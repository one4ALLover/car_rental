import { Link, NavLink } from 'react-router-dom'

function Header({ user, onLogout }) {
    return (
        <header className="header">
            <div className="header-inner">
                <Link to="/" className="logo">
                    CarRental
                </Link>

                <nav className="navigation">
                    <NavLink to="/" end>
                        Каталог
                    </NavLink>

                    {!user ? (
                        <>
                            <NavLink to="/login">
                                Войти
                            </NavLink>

                            <NavLink to="/register">
                                Регистрация
                            </NavLink>
                        </>
                    ) : (
                        <>
                            {user.role === 'client' && (
                                <NavLink to="/profile">
                                    Личный кабинет
                                </NavLink>
                            )}

                            {user?.role === 'admin' && (
                                <Link to="/admin/fleet">
                                    Автопарк
                                </Link>
                            )}

                            {user.role === 'admin' && (
                                <NavLink to="/admin">
                                    Панель управления
                                </NavLink>
                            )}

                            <span className="username">
                                {user.login}
                            </span>

                            <button onClick={onLogout}>
                                Выйти
                            </button>
                        </>
                    )}
                </nav>
            </div>
        </header>
    )
}

export default Header