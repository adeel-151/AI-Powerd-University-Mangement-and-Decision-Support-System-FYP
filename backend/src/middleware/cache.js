const { cache } = require('../utils/cache');

/**
 * Cache Response Middleware
 * Caches successful GET responses by URL and attaches X-Cache headers
 * @param {Object} options
 * @param {number} [options.ttlSeconds=120]
 * @param {string} [options.tag='general']
 */
function cacheResponse(options = {}) {
  const ttlSeconds = options.ttlSeconds || 120;
  const tag = options.tag || 'general';

  return (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    const cacheKey = `http_cache:${req.originalUrl || req.url}`;
    const cachedData = cache.get(cacheKey);

    if (cachedData) {
      res.setHeader('X-Cache', 'HIT');
      res.setHeader('X-Cache-Tag', tag);
      return res.status(cachedData.statusCode || 200).json(cachedData.body);
    }

    // Intercept res.json to capture response
    res.setHeader('X-Cache', 'MISS');
    const originalJson = res.json.bind(res);

    res.json = (body) => {
      // Only cache successful 200 responses
      if (res.statusCode >= 200 && res.statusCode < 300) {
        cache.set(cacheKey, { statusCode: res.statusCode, body }, ttlSeconds, tag);
      }
      return originalJson(body);
    };

    next();
  };
}

/**
 * Invalidate a cache tag
 * @param {string} tag
 */
function invalidateCacheTag(tag) {
  return cache.invalidateTag(tag);
}

module.exports = {
  cacheResponse,
  invalidateCacheTag,
};
