/**
 * UniSmart AI - High Performance In-Memory Cache Utility
 * Features: TTL, Tag-based invalidation, LRU eviction, and Hit/Miss metrics
 */

class MemoryCache {
  constructor(defaultTtlSeconds = 300, maxEntries = 1000) {
    this.defaultTtlMs = defaultTtlSeconds * 1000;
    this.maxEntries = maxEntries;
    this.store = new Map();
    this.tagMap = new Map(); // tag -> Set of keys
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      invalidations: 0,
    };

    // Periodic sweep for expired items every 60 seconds (skip in test environment)
    if (process.env.NODE_ENV !== 'test') {
      this.cleanupInterval = setInterval(() => this.evictExpired(), 60000);
      if (this.cleanupInterval.unref) {
        this.cleanupInterval.unref();
      }
    }
  }

  /**
   * Set a cache entry
   * @param {string} key
   * @param {any} value
   * @param {number} [ttlSeconds]
   * @param {string} [tag]
   */
  set(key, value, ttlSeconds = null, tag = null) {
    if (this.store.size >= this.maxEntries) {
      // Evict oldest entry
      const oldestKey = this.store.keys().next().value;
      this.del(oldestKey);
    }

    const ttlMs = ttlSeconds !== null ? ttlSeconds * 1000 : this.defaultTtlMs;
    const expiresAt = Date.now() + ttlMs;

    this.store.set(key, { value, expiresAt, tag });
    this.stats.sets++;

    if (tag) {
      if (!this.tagMap.has(tag)) {
        this.tagMap.set(tag, new Set());
      }
      this.tagMap.get(tag).add(key);
    }
  }

  /**
   * Get a cache entry
   * @param {string} key
   * @returns {any|null}
   */
  get(key) {
    const entry = this.store.get(key);

    if (!entry) {
      this.stats.misses++;
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.del(key);
      this.stats.misses++;
      return null;
    }

    this.stats.hits++;
    return entry.value;
  }

  /**
   * Delete a key
   * @param {string} key
   */
  del(key) {
    const entry = this.store.get(key);
    if (entry && entry.tag && this.tagMap.has(entry.tag)) {
      this.tagMap.get(entry.tag).delete(key);
    }
    return this.store.delete(key);
  }

  /**
   * Invalidate all keys matching a specific tag
   * @param {string} tag
   * @returns {number} Count of invalidated keys
   */
  invalidateTag(tag) {
    let count = 0;
    if (this.tagMap.has(tag)) {
      const keys = this.tagMap.get(tag);
      for (const key of keys) {
        this.store.delete(key);
        count++;
      }
      this.tagMap.delete(tag);
    }
    this.stats.invalidations += count;
    return count;
  }

  /**
   * Evict all expired items
   */
  evictExpired() {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.del(key);
      }
    }
  }

  /**
   * Clear all cache entries
   */
  clear() {
    this.store.clear();
    this.tagMap.clear();
  }

  /**
   * Get metrics and health
   */
  getMetrics() {
    const totalLookups = this.stats.hits + this.stats.misses;
    const hitRate = totalLookups > 0 ? (this.stats.hits / totalLookups) * 100 : 0;
    return {
      size: this.store.size,
      maxEntries: this.maxEntries,
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate: `${hitRate.toFixed(2)}%`,
      sets: this.stats.sets,
      invalidations: this.stats.invalidations,
      tagsCount: this.tagMap.size,
    };
  }
}

const cache = new MemoryCache();

module.exports = {
  MemoryCache,
  cache,
};
