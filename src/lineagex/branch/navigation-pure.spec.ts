import { describe, expect, it } from 'vitest';
import {
    getAdjacentSiblingNode,
    getBranchRootId,
} from 'src/lineagex/branch/navigation-pure';

const columns = [
    {
        groups: [{ parentId: 'root', nodes: ['a', 'b', 'c'] }],
    },
    {
        groups: [
            { parentId: 'a', nodes: ['a1', 'a2'] },
            { parentId: 'b', nodes: ['b1'] },
        ],
    },
];

describe('branch navigation helpers', () => {
    it('finds previous and next siblings in the same group', () => {
        expect(getAdjacentSiblingNode(columns, 'b', 'next')).toBe('c');
        expect(getAdjacentSiblingNode(columns, 'b', 'previous')).toBe('a');
        expect(getAdjacentSiblingNode(columns, 'a', 'previous')).toBeNull();
        expect(getAdjacentSiblingNode(columns, 'c', 'next')).toBeNull();
    });

    it('finds siblings inside nested groups', () => {
        expect(getAdjacentSiblingNode(columns, 'a1', 'next')).toBe('a2');
        expect(getAdjacentSiblingNode(columns, 'b1', 'previous')).toBeNull();
    });

    it('resolves branch root and falls back to active node', () => {
        expect(getBranchRootId(['root-node', 'parent'], 'active')).toBe(
            'root-node',
        );
        expect(getBranchRootId([], 'active')).toBe('active');
        expect(getBranchRootId(undefined, 'active')).toBe('active');
    });
});
