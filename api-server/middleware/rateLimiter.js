const { connection: redis } = require('../config/redis');

/**
 * Distributed Sliding-Window Rate Limiter powered by Redis
 * @param {Object} options
 * @param {number} options.windowMs - Time window in milliseconds (e.g., 60000 = 1 minute)
 * @param {number} options.max - Maximum allowed requests within the window
 * @param {string} options.keyPrefix - Prefix for Redis key namespace
 */
const createRateLimiter = ({ windowMs = 60000, max = 60, keyPrefix = 'rl' }) => {
  const windowSec = Math.ceil(windowMs / 1000);
  
  return async (req, res, next) => {
    try {
      // Identify client by IP address or Workflow ID if available
      const identifier = req.params.workflowId || req.ip || req.headers['x-forwarded-for'] || 'global';
      const key = `${keyPrefix}:${identifier}`;

      // Atomic Redis transaction: Increment request counter
      const currentRequests = await redis.incr(key);

      // Set expiration only on the first request in the window
      if (currentRequests === 1) {
        await redis.expire(key, windowSec);
      }

      const ttl = await redis.ttl(key);

      // Set standard RFC rate-limiting HTTP headers
      res.setHeader('X-RateLimit-Limit', max);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, max - currentRequests));
      res.setHeader('X-RateLimit-Reset', Math.max(0, ttl));

      if (currentRequests > max) {
        return res.status(429).json({
          error: 'Too Many Requests',
          message: `Rate limit of ${max} requests per ${windowSec}s exceeded. Try again in ${ttl} seconds.`,
          retryAfter: ttl,
        });
      }

      next();
    } catch (err) {
      // Fail-open: If Redis is temporarily unreachable, do not block legitimate user traffic
      console.error('⚠️ Rate Limiter Redis failure (failing open):', err.message);
      next();
    }
  };
};

module.exports = { createRateLimiter };