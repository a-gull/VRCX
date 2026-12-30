import { describe, expect, test } from 'vitest';
import { computeOuterRingPositions } from '../outerRingLayout.js';

const TAU = Math.PI * 2;

function polar(position, centerX = 0, centerY = 0) {
    const dx = position.x - centerX;
    const dy = position.y - centerY;
    return {
        radius: Math.hypot(dx, dy),
        angle: ((Math.atan2(dy, dx) % TAU) + TAU) % TAU
    };
}

describe('computeOuterRingPositions', () => {
    test('returns empty map for empty input', () => {
        expect(computeOuterRingPositions([], {}).size).toBe(0);
        expect(computeOuterRingPositions(null).size).toBe(0);
    });

    test('places all nodes outside the inner radius on evenly spaced angles', () => {
        const items = Array.from({ length: 12 }, (_, index) => ({
            id: `usr_${index}`,
            // All nodes prefer the same direction: layout must still spread them around the ring.
            angle: 0
        }));

        const positions = computeOuterRingPositions(items, {
            centerX: 10,
            centerY: -5,
            innerRadius: 200,
            spacing: 60
        });

        expect(positions.size).toBe(12);
        const radii = [];
        const angles = [];
        for (const item of items) {
            const pos = positions.get(item.id);
            const { radius, angle } = polar(pos, 10, -5);
            radii.push(radius);
            angles.push(angle);
        }

        // Single ring, all at the same radius beyond the inner graph.
        expect(new Set(radii.map((r) => r.toFixed(6))).size).toBe(1);
        expect(radii[0]).toBeGreaterThan(200);

        // Evenly spaced: sorted angular gaps are all TAU / 12.
        angles.sort((a, b) => a - b);
        const gaps = angles.map((angle, index) =>
            index === angles.length - 1 ? angles[0] + TAU - angle : angles[index + 1] - angle
        );
        for (const gap of gaps) {
            expect(gap).toBeCloseTo(TAU / 12, 5);
        }
    });

    test('uses concentric rings instead of radial spikes when many nodes share directions', () => {
        const items = Array.from({ length: 300 }, (_, index) => ({
            id: `usr_${index}`,
            angle: 0
        }));

        const positions = computeOuterRingPositions(items, {
            innerRadius: 300,
            spacing: 60
        });
        expect(positions.size).toBe(300);

        const ringRadii = new Set();
        for (const item of items) {
            const { radius } = polar(positions.get(item.id));
            ringRadii.add(Number(radius.toFixed(4)));
        }

        // More than one ring because 300 nodes cannot fit onto the first ring.
        expect(ringRadii.size).toBeGreaterThan(1);
        const sortedRadii = [...ringRadii].sort((a, b) => a - b);
        expect(sortedRadii[0]).toBeGreaterThan(300);

        // Rings are evenly spaced radially.
        const radialGaps = sortedRadii.slice(1).map((radius, index) => radius - sortedRadii[index]);
        for (const gap of radialGaps) {
            expect(gap).toBeCloseTo(radialGaps[0], 3);
        }

        // No two nodes on the same ring share an angle (no radial stacking).
        const ringAngles = new Map();
        for (const item of items) {
            const { radius, angle } = polar(positions.get(item.id));
            const key = radius.toFixed(4);
            if (!ringAngles.has(key)) ringAngles.set(key, []);
            ringAngles.get(key).push(angle);
        }
        for (const angles of ringAngles.values()) {
            const unique = new Set(angles.map((angle) => angle.toFixed(6)));
            expect(unique.size).toBe(angles.length);
        }
    });

    test('keeps a clear gap between the inner graph and the first outer ring', () => {
        const items = Array.from({ length: 120 }, (_, index) => ({
            id: `usr_${index}`,
            angle: (index / 120) * TAU
        }));

        const positions = computeOuterRingPositions(items, {
            innerRadius: 300,
            spacing: 100
        });
        const radii = [...positions.values()].map((pos) => polar(pos).radius);
        const firstRingRadius = Math.min(...radii);

        // The moat is wider than the spacing between outer rings, so outermost
        // friend nodes stay clearly separated from the outer halo.
        expect(firstRingRadius - 300).toBeGreaterThanOrEqual(100 * 0.85 - 1e-6);
        const ringRadii = [...new Set(radii.map((r) => r.toFixed(4)))].map(Number).sort((a, b) => a - b);
        if (ringRadii.length > 1) {
            const ringGap = ringRadii[1] - ringRadii[0];
            expect(firstRingRadius - 300).toBeGreaterThan(ringGap);
        }
    });

    test('keeps nodes close to their preferred angle ordering', () => {
        const items = Array.from({ length: 6 }, (_, index) => ({
            id: String.fromCharCode(97 + index),
            angle: (index / 6) * TAU
        }));

        const positions = computeOuterRingPositions(items, {
            innerRadius: 100,
            spacing: 60
        });

        // With evenly distributed preferred angles, slots should align exactly with them.
        for (const item of items) {
            const { angle } = polar(positions.get(item.id));
            const circularDiff = Math.abs(Math.atan2(Math.sin(angle - item.angle), Math.cos(angle - item.angle)));
            expect(circularDiff).toBeLessThan(1e-5);
        }
    });

    test('is deterministic and supports custom centers', () => {
        const items = Array.from({ length: 20 }, (_, index) => ({
            id: `usr_${index}`,
            angle: (index / 20) * TAU
        }));
        const options = { centerX: 50, centerY: -30, innerRadius: 120, spacing: 80 };

        const first = computeOuterRingPositions(items, options);
        const second = computeOuterRingPositions(items, options);
        expect([...first.entries()]).toEqual([...second.entries()]);

        let sumX = 0;
        let sumY = 0;
        for (const value of first.values()) {
            sumX += value.x;
            sumY += value.y;
        }
        expect(sumX / first.size).toBeCloseTo(50, 5);
        expect(sumY / first.size).toBeCloseTo(-30, 5);
    });
});
