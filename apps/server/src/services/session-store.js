/**
 * session-store.js -In-memory caches for responses, pending sessions, and hot clusters.
 * Ported from docs/main.py lines 98-150.
 */
import { CACHE_TTL, SESSION_TTL, CACHE_MAX } from "../utils/medical-prompts.js";
const _responseCache = new Map();
const _cacheOrder = []; // track insertion order for LRU eviction
export function cacheGet(key) {
    const entry = _responseCache.get(key);
    if (!entry)
        return null;
    if (Date.now() / 1000 - entry.ts > CACHE_TTL) {
        _responseCache.delete(key);
        const idx = _cacheOrder.indexOf(key);
        if (idx !== -1)
            _cacheOrder.splice(idx, 1);
        return null;
    }
    // Move to end (most recently used)
    const idx = _cacheOrder.indexOf(key);
    if (idx !== -1)
        _cacheOrder.splice(idx, 1);
    _cacheOrder.push(key);
    return entry;
}
export function cacheSet(key, response, confidence) {
    _responseCache.set(key, {
        response,
        confidence,
        ts: Date.now() / 1000,
        cached_at: new Date().toISOString(),
    });
    const idx = _cacheOrder.indexOf(key);
    if (idx !== -1)
        _cacheOrder.splice(idx, 1);
    _cacheOrder.push(key);
    // Evict oldest if over max
    while (_responseCache.size > CACHE_MAX && _cacheOrder.length > 0) {
        const oldest = _cacheOrder.shift();
        _responseCache.delete(oldest);
    }
}
const _pendingSessions = new Map();
export function sessionStore(sessionId, data) {
    _pendingSessions.set(sessionId, { ...data, expires_at: Date.now() / 1000 + SESSION_TTL });
}
export function sessionGet(sessionId) {
    const entry = _pendingSessions.get(sessionId);
    if (!entry)
        return null;
    if (Date.now() / 1000 > entry.expires_at) {
        _pendingSessions.delete(sessionId);
        return null;
    }
    return entry;
}
export function sessionClear(sessionId) {
    _pendingSessions.delete(sessionId);
}
// â”€â”€â”€ Hot Clusters â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const _hotClusters = new Map();
export function hotClusterInc(key) {
    _hotClusters.set(key, (_hotClusters.get(key) ?? 0) + 1);
}
// â”€â”€â”€ Accessors (for health / debug endpoints) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function getPendingSessions() {
    const now = Date.now() / 1000;
    const result = [];
    for (const [sid, d] of _pendingSessions) {
        if (now < d.expires_at) {
            result.push({
                session_id: sid,
                disease_count: d.all_diseases?.length ?? 0,
                expires_in_s: Math.floor(d.expires_at - now),
                data_source: d.data_source ?? "",
            });
        }
    }
    return result;
}
export function getHotClusters(topN = 10) {
    return [..._hotClusters.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, topN)
        .map(([hash, query_count]) => ({ hash, query_count }));
}
export function getCacheSize() {
    return _responseCache.size;
}


