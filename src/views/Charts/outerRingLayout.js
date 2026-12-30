const TAU = Math.PI * 2;

const NODE_ARC_FACTOR = 0.32;
const NODE_ARC_MIN = 12;
const NODE_ARC_MAX = 70;
const RING_GAP_FACTOR = 0.45;
const RING_GAP_MIN = 16;
const RING_GAP_MAX = 100;
const INNER_GAP_RING_FACTOR = 1.8;
const INNER_GAP_SPACING_FACTOR = 0.85;

function clampNumber(value, min, max) {
    const normalized = Number.isFinite(value) ? value : min;
    return Math.min(max, Math.max(min, normalized));
}

function normalizeAngle(angle) {
    if (!Number.isFinite(angle)) return 0;
    const mod = angle % TAU;
    return mod < 0 ? mod + TAU : mod;
}

/**
 * Rotate a sorted list so it starts right after its largest angular gap.
 * Keeps similar angles contiguous and pushes the wrap-around seam to an empty sector.
 *
 * @template {{ angle: number }} T
 * @param {T[]} sorted
 * @returns {T[]}
 */
function rotateToLargestGap(sorted) {
    const count = sorted.length;
    if (count <= 2) return sorted;
    let gapIndex = 0;
    let maxGap = -1;
    for (let i = 0; i < count; i += 1) {
        const next = sorted[(i + 1) % count].angle;
        const current = sorted[i].angle;
        const gap = i === count - 1 ? next + TAU - current : next - current;
        if (gap > maxGap) {
            maxGap = gap;
            gapIndex = i;
        }
    }
    const start = (gapIndex + 1) % count;
    return sorted.slice(start).concat(sorted.slice(0, start));
}

/**
 * Compute concentric ring layout for outer nodes.
 *
 * Nodes are evenly spaced around each ring and ordered by their preferred angle,
 * so the halo stays circular instead of stacking into radial spikes.
 *
 * @param {{ id: string; angle: number }[]} items
 * @param {object} options
 * @param {number} [options.centerX]
 * @param {number} [options.centerY]
 * @param {number} [options.innerRadius]
 * @param {number} [options.spacing]
 * @returns {Map<string, { x: number; y: number }>}
 */
export function computeOuterRingPositions(items, options = {}) {
    const positions = new Map();
    if (!Array.isArray(items) || !items.length) return positions;

    const centerX = Number.isFinite(options.centerX) ? options.centerX : 0;
    const centerY = Number.isFinite(options.centerY) ? options.centerY : 0;
    const innerRadius = Number.isFinite(options.innerRadius) ? Math.max(0, options.innerRadius) : 0;
    const spacing = Number.isFinite(options.spacing) ? options.spacing : 60;

    const nodeArc = clampNumber(spacing * NODE_ARC_FACTOR, NODE_ARC_MIN, NODE_ARC_MAX);
    const ringGap = clampNumber(spacing * RING_GAP_FACTOR, RING_GAP_MIN, RING_GAP_MAX);
    // Keep a clear moat between the inner friend graph and the outer halo so
    // outermost friends do not visually blend into the first outer ring.
    const innerGap = Math.max(ringGap * INNER_GAP_RING_FACTOR, spacing * INNER_GAP_SPACING_FACTOR);
    const baseRadius = Math.max(innerRadius + innerGap, ringGap * 2);

    const normalized = items
        .filter((item) => item && item.id)
        .map((item) => ({ id: item.id, angle: normalizeAngle(item.angle) }))
        .sort((a, b) => a.angle - b.angle || String(a.id).localeCompare(String(b.id)));
    if (!normalized.length) return positions;

    const sorted = rotateToLargestGap(normalized);

    // Determine how many rings are needed to keep the requested arc spacing.
    const rings = [];
    let totalCapacity = 0;
    for (let ringIndex = 0; totalCapacity < sorted.length && ringIndex < 1000; ringIndex += 1) {
        const radius = baseRadius + ringIndex * ringGap;
        const capacity = Math.max(1, Math.floor((TAU * radius) / nodeArc));
        rings.push({ radius, capacity });
        totalCapacity += capacity;
    }

    // Distribute node counts proportionally to each ring's capacity.
    const exactQuotas = rings.map((ring) => (sorted.length * ring.capacity) / totalCapacity);
    const quotas = exactQuotas.map((value) => Math.floor(value));
    let remaining = sorted.length - quotas.reduce((sum, value) => sum + value, 0);
    const byRemainder = exactQuotas
        .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
        .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
    for (let i = 0; remaining > 0; i += 1, remaining -= 1) {
        quotas[byRemainder[i % byRemainder.length].index] += 1;
    }

    // Interleave nodes across rings while preserving angular order within each ring.
    const ringItems = rings.map(() => []);
    const assigned = rings.map(() => 0);
    for (const item of sorted) {
        let bestRing = -1;
        let bestRatio = Infinity;
        for (let ringIndex = 0; ringIndex < rings.length; ringIndex += 1) {
            if (assigned[ringIndex] >= quotas[ringIndex]) continue;
            const ratio = (assigned[ringIndex] + 0.5) / quotas[ringIndex];
            if (ratio < bestRatio) {
                bestRatio = ratio;
                bestRing = ringIndex;
            }
        }
        if (bestRing === -1) continue;
        assigned[bestRing] += 1;
        ringItems[bestRing].push(item);
    }

    rings.forEach((ring, ringIndex) => {
        const ringNodes = ringItems[ringIndex];
        const count = ringNodes.length;
        if (!count) return;

        let sinSum = 0;
        let cosSum = 0;
        ringNodes.forEach((item, index) => {
            const baseSlot = (TAU * index) / count;
            const diff = item.angle - baseSlot;
            sinSum += Math.sin(diff);
            cosSum += Math.cos(diff);
        });
        // Align the ring's even spacing to the average preferred angle.
        const phase = Math.abs(sinSum) < 1e-9 && Math.abs(cosSum) < 1e-9 ? 0 : Math.atan2(sinSum, cosSum);

        ringNodes.forEach((item, index) => {
            const angle = (TAU * index) / count + phase;
            positions.set(item.id, {
                x: centerX + Math.cos(angle) * ring.radius,
                y: centerY + Math.sin(angle) * ring.radius
            });
        });
    });

    return positions;
}
