/**
 * Normalize outer-ring data into `Map<userId, friendId[]>`.
 *
 * `chartsStore.fetchMutualGraph()` returns `{ friendIds, optedOut }` values
 * (the shape persisted by `saveOuterGraphSnapshot`), while
 * `database.getOuterGraphSnapshot()` returns plain `friendId[]` arrays.
 * The graph builder and the exclude picker both expect arrays, so normalize
 * at the boundary to keep fetch results and cached snapshots interchangeable.
 *
 * @param {Map<string, string[] | { friendIds?: string[] }> | null | undefined} outerMap
 * @returns {Map<string, string[]> | null}
 */
export function normalizeOuterMap(outerMap) {
    if (!outerMap || typeof outerMap.entries !== 'function') return null;
    const normalized = new Map();
    for (const [userId, value] of outerMap.entries()) {
        if (!userId) continue;
        let friendIds = [];
        if (Array.isArray(value)) {
            friendIds = value;
        } else if (Array.isArray(value?.friendIds)) {
            friendIds = value.friendIds;
        }
        normalized.set(userId, friendIds);
    }
    return normalized;
}
