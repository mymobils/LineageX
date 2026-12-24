import { describe, expect, it, vi } from 'vitest';
import type { LineageView } from 'src/view/view';
import { deleteNodeImmediately } from 'src/view/actions/keyboard-shortcuts/helpers/commands/commands/helpers/delete-node';

const createView = (selected = new Set<string>()) =>
    ({
        inlineEditor: { nodeId: '' },
        viewStore: {
            getValue: () => ({ document: { selectedNodes: selected } }),
            dispatch: vi.fn(),
        },
        documentStore: { dispatch: vi.fn() },
    }) as unknown as LineageView;

describe('deleteNodeImmediately', () => {
    it('deletes a card immediately without confirmation', () => {
        const view = createView();
        deleteNodeImmediately(view, 'node-1');

        expect(view.viewStore.dispatch).toHaveBeenCalledWith({
            type: 'view/delete-node/reset-confirmation',
        });
        expect(view.documentStore.dispatch).toHaveBeenCalledWith({
            type: 'document/delete-node',
            payload: {
                activeNodeId: 'node-1',
                selectedNodes: undefined,
            },
        });
    });

    it('deletes multiple selected cards in one undoable action', () => {
        const selected = new Set(['node-1', 'node-2']);
        const view = createView(selected);
        deleteNodeImmediately(view, 'node-1', true);

        const payload = (view.documentStore.dispatch as ReturnType<
            typeof vi.fn
        >).mock.calls[0][0].payload;
        expect(payload.activeNodeId).toBe('node-1');
        expect(payload.selectedNodes).toEqual(selected);
        expect(payload.selectedNodes).not.toBe(selected);
    });
});
