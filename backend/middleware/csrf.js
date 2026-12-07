const SAFE_METHODS = new Set([
    'GET',
    'HEAD',
    'OPTIONS'
]);

function csrfProtection(req, res, next) {
    if (SAFE_METHODS.has(req.method)) {
        return next();
    }

    const origin = req.get('Origin');

    if (!origin || origin !== process.env.APP_ORIGIN) {
        return res.status(403).json({
            error: 'Недопустимый источник запроса'
        });
    }

    next();
}

module.exports = csrfProtection;