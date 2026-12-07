const argon2 = require('argon2');
const crypto = require('node:crypto');

async function hashPassword(password) {
    return await argon2.hash(password, {
        type: argon2.argon2id,
        memoryCost: 65536,
        timeCost: 3,
        parallelism: 1
    });
}

async function verifyPassword(hash, password) {
    return await argon2.verify(hash, password);
}

function generateToken() {
    return crypto.randomBytes(32).toString('hex');
}

function hashToken(token) {
    return crypto
        .createHash('sha256')
        .update(token)
        .digest('hex');
}

module.exports = {
    hashPassword,
    verifyPassword,
    generateToken,
    hashToken
};