const express = require('express')
const {ingestWebhook} = require('../controllers/webhookController');
const { createRateLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

const webhookLimiter = createRateLimiter ({
    windowMs: 60 * 1000,
    max: 100,
    keyPrefix: 'rl:webhook'
})

router.post('/ingest/:workflowId',webhookLimiter, ingestWebhook);

module.exports = router