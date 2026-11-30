const express = require('express');
const { register, login } = require('../controllers/authController');
const { createRateLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

const authLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 10,
    keyPrefix: 'rl:auth',
})

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);

module.exports = router;