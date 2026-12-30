import { describe, expect, test } from 'vitest';

import { fadeHexColor, normalizeOuterMap } from '../mutualGraphData.js';

describe('normalizeOuterMap', () => {
    test('normalizes fetch-shaped entries with friendIds/optedOut objects into arrays', () => {
        const fetchOuterMap = new Map([
            ['usr_outer_1', { friendIds: ['usr_friend_1', 'usr_friend_2'], optedOut: false }],
            ['usr_outer_2', { friendIds: [], optedOut: true }]
        ]);

        const normalized = normalizeOuterMap(fetchOuterMap);

        expect(normalized).toBeInstanceOf(Map);
        expect(normalized.get('usr_outer_1')).toEqual(['usr_friend_1', 'usr_friend_2']);
        expect(normalized.get('usr_outer_2')).toEqual([]);
        expect(normalized.size).toBe(2);
    });

    test('keeps array entries from the database snapshot as-is', () => {
        const snapshot = new Map([['usr_outer_1', ['usr_friend_1']]]);

        const normalized = normalizeOuterMap(snapshot);

        expect(normalized.get('usr_outer_1')).toEqual(['usr_friend_1']);
    });

    test('drops empty user ids and tolerates malformed values', () => {
        const normalized = normalizeOuterMap(
            new Map([
                ['', ['usr_friend_1']],
                ['usr_outer_1', null],
                ['usr_outer_2', { optedOut: true }]
            ])
        );

        expect(normalized.has('')).toBe(false);
        expect(normalized.get('usr_outer_1')).toEqual([]);
        expect(normalized.get('usr_outer_2')).toEqual([]);
    });

    test('returns null when there is no outer map', () => {
        expect(normalizeOuterMap(null)).toBeNull();
        expect(normalizeOuterMap(undefined)).toBeNull();
    });
});

describe('fadeHexColor', () => {
    test('blends a hex color toward white', () => {
        expect(fadeHexColor('#5470c6', 0.5)).toBe('#aab8e3');
        expect(fadeHexColor('#ffffff', 0.5)).toBe('#ffffff');
        expect(fadeHexColor('#000000', 1)).toBe('#ffffff');
        expect(fadeHexColor('#5470c6', 0)).toBe('#5470c6');
    });

    test('supports short hex and falls back for invalid input', () => {
        expect(fadeHexColor('#f00', 1)).toBe('#ffffff');
        expect(fadeHexColor('#abc', 0)).toBe('#aabbcc');
        expect(fadeHexColor('not-a-color')).toBe('not-a-color');
        expect(fadeHexColor(null)).toBeNull();
    });
});
