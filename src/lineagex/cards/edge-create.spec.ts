import { describe, expect, it } from 'vitest';
import {
    CARD_EDGE_CREATE_THRESHOLD,
    getCardCreateEdge,
} from 'src/lineagex/cards/edge-create';

const rect = { right: 500, bottom: 300 };

describe('getCardCreateEdge', () => {
    it('uses a compact edge zone', () => {
        expect(CARD_EDGE_CREATE_THRESHOLD).toBeLessThanOrEqual(10);
    });

    it('detects the right edge zone', () => {
        expect(getCardCreateEdge(rect, 490, 150)).toBe('right');
        expect(getCardCreateEdge(rect, 489, 150)).toBeNull();
    });

    it('detects the bottom edge zone', () => {
        expect(getCardCreateEdge(rect, 250, 290)).toBe('bottom');
        expect(getCardCreateEdge(rect, 250, 289)).toBeNull();
    });

    it('returns null away from edges', () => {
        expect(getCardCreateEdge(rect, 250, 150)).toBeNull();
        expect(getCardCreateEdge(rect, 470, 270)).toBeNull();
    });

    it('chooses the closest edge in the bottom-right corner', () => {
        expect(getCardCreateEdge(rect, 496, 294)).toBe('right');
        expect(getCardCreateEdge(rect, 490, 298)).toBe('bottom');
    });
});
