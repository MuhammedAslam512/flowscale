const Redis = require('ioredis');

const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

const redisConfig = {
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,
};

const connection = new Redis(redisUrl, redisConfig);

connection.on('error', (err) => {
  console.error('⚠️ Redis Connection Error:', err.message);
});

connection.on('connect', () => {
  console.log('⚡ Connected to Redis instance successfully.');
});

module.exports = { connection, redisUrl };