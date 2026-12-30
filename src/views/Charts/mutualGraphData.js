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

/**
 * Blend a hex color toward white to get a lighter pastel variant.
 *
 * @param {string} color
 * @param {number} amount 0 keeps the color, 1 becomes white
 * @returns {string}
 */
export function fadeHexColor(color, amount = 0.42) {
    if (typeof color !== 'string' || !color.startsWith('#')) return color;
    let hex = color.slice(1);
    if (hex.length === 3) {
        hex = hex
            .split('')
            .map((char) => char + char)
            .join('');
    }
    if (hex.length !== 6 || !/^[0-9a-f]{6}$/i.test(hex)) return color;
    const ratio = Math.min(1, Math.max(0, Number.isFinite(amount) ? amount : 0.42));
    const value = parseInt(hex, 16);
    const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) =>
        Math.round(channel + (255 - channel) * ratio)
    );
    return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}
