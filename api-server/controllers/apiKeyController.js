const crypto = require('crypto');
const prisma = require('../config/db');

// Helper: Hash raw string using SHA-256
const hashKey = (key) => {
  return crypto.createHash('sha256').update(key).digest('hex');
};

// Generate a new API Key for a Workspace
const createApiKey = async (req, res) => {
  try {
    const { name, workspaceId } = req.body;

    if (!name || !workspaceId) {
      return res.status(400).json({ error: 'Key name and workspaceId are required.' });
    }

    // Generate random secret token
    const rawSecret = crypto.randomBytes(24).toString('hex');
    const fullApiKey = `fl_live_${rawSecret}`;
    const prefix = fullApiKey.substring(0, 12); // e.g., "fl_live_a1b2"
    const keyHash = hashKey(fullApiKey);

    const apiKeyRecord = await prisma.apiKey.create({
      data: {
        name,
        prefix,
        keyHash,
        workspaceId,
        createdById: req.user.id,
      },
      select: {
        id: true,
        name: true,
        prefix: true,
        createdAt: true,
      },
    });

    // Return the full unhashed key ONLY ONCE during creation
    return res.status(201).json({
      message: 'API Key generated successfully. Save this secret key immediately; it will not be shown again.',
      apiKey: fullApiKey,
      keyDetails: apiKeyRecord,
    });
  } catch (error) {
    console.error('API Key Generation Error:', error);
    return res.status(500).json({ error: 'Failed to generate API Key.' });
  }
};

// List Active API Keys for a Workspace
const listApiKeys = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const keys = await prisma.apiKey.findMany({
      where: { workspaceId },
      select: {
        id: true,
        name: true,
        prefix: true,
        lastUsedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ keys });
  } catch (error) {
    console.error('Fetch API Keys Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve API keys.' });
  }
};

// Revoke API Key
const revokeApiKey = async (req, res) => {
  try {
    const { keyId } = req.params;

    await prisma.apiKey.delete({ where: { id: keyId } });

    return res.json({ message: 'API Key revoked and deleted successfully.' });
  } catch (error) {
    console.error('Revoke API Key Error:', error);
    return res.status(500).json({ error: 'Failed to revoke API key.' });
  }
};

module.exports = { createApiKey, listApiKeys, revokeApiKey, hashKey };