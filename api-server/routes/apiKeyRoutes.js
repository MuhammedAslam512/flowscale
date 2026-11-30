const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const { createApiKey, listApiKeys, revokeApiKey } = require('../controllers/apiKeyController');

const router = express.Router();

router.post('/', requireAuth, createApiKey);
router.get('/workspace/:workspaceId', requireAuth, listApiKeys);
router.delete('/:keyId', requireAuth, revokeApiKey);

module.exports = router;