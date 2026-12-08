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

export function createOrder(data) {
    return request('/orders', {
        method: 'POST',
        body: JSON.stringify(data)
    })
}

export function getMyOrders() {
    return request('/orders/my')
}

export function getOrders() {
    return request('/orders')
}

export function approveOrder(id) {
    return request(`/orders/${id}/approve`, {
        method: 'PATCH'
    })
}

export function rejectOrder(id) {
    return request(`/orders/${id}/reject`, {
        method: 'PATCH'
    })
}

export function cancelOrder(id) {
    return request(`/orders/${id}/cancel`, {
        method: 'PATCH'
    })
}

export function issueOrder(id) {
    return request(`/orders/${id}/issue`, {
        method: 'PATCH'
    })
}

export function completeOrder(id) {
    return request(`/orders/${id}/complete`, {
        method: 'PATCH'
    })
}

export function getFines() {
    return request('/fines')
}

export function getOrderFines(orderId) {
    return request(`/orders/${orderId}/fines`)
}

export function addOrderFine(orderId, fineId) {
    return request(`/orders/${orderId}/fines`, {
        method: 'POST',
        body: JSON.stringify({
            fine_id: fineId
        })
    })
}