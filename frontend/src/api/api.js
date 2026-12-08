async function request(path, options = {}) {
    const response = await fetch(`/api${path}`, {
        ...options,
        credentials: 'same-origin',
        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        }
    })

    const data = await response.json()

if (!response.ok) {
    const error = new Error(data.error || 'Ошибка запроса')
    error.status = response.status
    throw error
}
    return data
}

export function getAutos() {
    return request('/autos')
}

export function register(data) {
    return request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data)
    })
}

export function login(data) {
    return request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(data)
    })
}

export function logout() {
    return request('/auth/logout', {
        method: 'POST'
    })
}

export function getMe() {
    return request('/auth/me')
}