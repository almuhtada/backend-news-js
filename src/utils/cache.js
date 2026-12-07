/**
 * Simple in-memory cache for fast GET responses on frontend
 */
class SimpleMemoryCache {
  constructor(ttlSeconds = 30) {
    this.cache = new Map();
    this.ttl = ttlSeconds * 1000;
  }

  get(key) {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiry) {
      this.cache.delete(key);
      return null;
    }
    return item.value;
  }

  set(key, value) {
    const expiry = Date.now() + this.ttl;
    this.cache.set(key, { value, expiry });
  }

  clear() {
    this.cache.clear();
  }
}

const postCache = new SimpleMemoryCache(30); // Cache 30 detik untuk endpoint GET berat

module.exports = {
  postCache,
};
