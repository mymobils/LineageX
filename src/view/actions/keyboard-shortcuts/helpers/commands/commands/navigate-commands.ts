import { LineageView } from 'src/view/view';
import { AllDirections } from 'src/stores/document/document-store-actions';
import { JumpTarget } from 'src/stores/view/reducers/document/jump-to-node';
import { DefaultViewCommand } from 'src/view/actions/keyboard-shortcuts/helpers/commands/default-view-hotkeys';
import { enableEditModeInMainSplit } from 'src/view/components/container/column/components/group/components/card/components/content/store-actions/enable-edit-mode-in-main-split';
import {
    getAdjacentSiblingNode,
    getBranchRootId,
} from 'src/lineagex/branch/navigation-pure';
import { openBranchSwitcherModal } from 'src/lineagex/branch/branch-runtime';

const outlineModeSelector = (view: LineageView) =>
    view.plugin.settings.getValue().view.outlineMode;

const maintainEditMode = (view: LineageView) =>
    view.plugin.settings.getValue().view.maintainEditMode;

const maybeEnableEditMode = (view: LineageView) => {
    const viewState = view.viewStore.getValue();
    const isEditing = viewState.document.editing.activeNodeId;
    const activeNode = viewState.document.activeNode;
    if (isEditing && maintainEditMode(view)) {
        setTimeout(() => {
            const newActiveNode = view.viewStore.getValue().document.activeNode;
            if (newActiveNode !== activeNode) {
                enableEditModeInMainSplit(view, newActiveNode);
            }
        }, 16);
    }
};

const spatialNavigation = (view: LineageView, direction: AllDirections) => {
    maybeEnableEditMode(view);
    view.viewStore.dispatch({
        type: 'view/set-active-node/keyboard',
        payload: {
            direction: direction,
        },
        context: {
            outlineMode: outlineModeSelector(view),
        },
    });
};

const sequentialNavigation = (
    view: LineageView,
    direction: 'forward' | 'back',
) => {
    maybeEnableEditMode(view);
    view.viewStore.dispatch({
        type: 'view/set-active-node/sequential/select-next',
        payload: {
            direction,
            sections: view.documentStore.getValue().sections,
        },
        context: {
            outlineMode: outlineModeSelector(view),
        },
    });
};

const jump = (view: LineageView, target: JumpTarget) => {
    maybeEnableEditMode(view);
    view.viewStore.dispatch({
        type: 'view/set-active-node/keyboard-jump',
        payload: {
            target,
        },
    });
};

const selectAdjacentBranch = (
    view: LineageView,
    direction: 'previous' | 'next',
) => {
    const viewState = view.viewStore.getValue();
    const columns = view.documentStore.getValue().document.columns;
    const activeNode = viewState.document.activeNode;
    if (!activeNode) return;
    const targetId = getAdjacentSiblingNode(columns, activeNode, direction);
    if (!targetId) return;
    maybeEnableEditMode(view);
    view.viewStore.dispatch({
        type: 'view/set-active-node/mouse',
        payload: { id: targetId },
    });
};

const selectBranchRoot = (view: LineageView) => {
    const viewState = view.viewStore.getValue();
    const activeNode = viewState.document.activeNode;
    if (!activeNode) return;
    const rootId = getBranchRootId(
        viewState.document.activeBranch.sortedParentNodes,
        activeNode,
    );
    if (rootId === activeNode) return;
    maybeEnableEditMode(view);
    view.viewStore.dispatch({
        type: 'view/set-active-node/mouse',
        payload: { id: rootId },
    });
};

export const navigateCommands = () => {
    const commands: DefaultViewCommand[] = [];
    commands.push(
        {
            name: 'go_right',
            callback: (view, event) => {
                event.preventDefault();
                if (!outlineModeSelector(view)) {
                    spatialNavigation(view, 'right');
                } else {
                    spatialNavigation(view, 'down');
                }
            },
            hotkeys: [
                { key: 'L', modifiers: [], editorState: 'editor-off' },
                { key: 'ArrowRight', modifiers: [], editorState: 'editor-off' },
            ],
        },
        {
            name: 'go_left',
            callback: (view, event) => {
                event.preventDefault();

                if (!outlineModeSelector(view)) {
                    spatialNavigation(view, 'left');
                } else {
                    spatialNavigation(view, 'up');
                }
            },
            hotkeys: [
                { key: 'H', modifiers: [], editorState: 'editor-off' },
                { key: 'ArrowLeft', modifiers: [], editorState: 'editor-off' },
            ],
        },
        {
            name: 'go_down',
            callback: (view, event) => {
                event.preventDefault();
                if (!outlineModeSelector(view)) {
                    spatialNavigation(view, 'down');
                } else {
                    sequentialNavigation(view, 'forward');
                }
            },
            hotkeys: [
                { key: 'J', modifiers: [], editorState: 'editor-off' },
                { key: 'ArrowDown', modifiers: [], editorState: 'editor-off' },
            ],
        },
        {
            name: 'go_up',
            callback: (view, event) => {
                event.preventDefault();
                if (!outlineModeSelector(view)) {
                    spatialNavigation(view, 'up');
                } else {
                    sequentialNavigation(view, 'back');
                }
            },
            hotkeys: [
                { key: 'K', modifiers: [], editorState: 'editor-off' },
                { key: 'ArrowUp', modifiers: [], editorState: 'editor-off' },
            ],
        },
        {
            name: 'select_parent',
            callback: (view, event) => {
                event.preventDefault();
                spatialNavigation(view, 'left');
            },
            hotkeys: [{ key: 'G', modifiers: [], editorState: 'editor-off' }],
        },
        {
            name: 'go_to_branch_root',
            callback: (view, event) => {
                event.preventDefault();
                selectBranchRoot(view);
            },
            hotkeys: [
                { key: 'G', modifiers: ['Shift'], editorState: 'editor-off' },
            ],
        },
        {
            name: 'select_previous_branch',
            callback: (view, event) => {
                event.preventDefault();
                selectAdjacentBranch(view, 'previous');
            },
            hotkeys: [
                {
                    key: 'ArrowUp',
                    modifiers: ['Alt'],
                    editorState: 'editor-off',
                },
            ],
        },
        {
            name: 'select_next_branch',
            callback: (view, event) => {
                event.preventDefault();
                selectAdjacentBranch(view, 'next');
            },
            hotkeys: [
                {
                    key: 'ArrowDown',
                    modifiers: ['Alt'],
                    editorState: 'editor-off',
                },
            ],
        },
        {
            name: 'open_branch_switcher',
            callback: (view, event) => {
                event.preventDefault();
                event.stopPropagation();
                openBranchSwitcherModal(view);
            },
            hotkeys: [
                { key: 'B', modifiers: ['Alt'], editorState: 'editor-off' },
            ],
        },
        {
            name: 'navigate_to_next_node',
            callback: (view, event) => {
                event.preventDefault();
                sequentialNavigation(view, 'forward');
            },
            hotkeys: [{ key: 'N', modifiers: [], editorState: 'editor-off' }],
        },
        {
            name: 'navigate_to_previous_node',
            callback: (view, event) => {
                event.preventDefault();
                sequentialNavigation(view, 'back');
            },
            hotkeys: [{ key: 'B', modifiers: [], editorState: 'editor-off' }],
        },
        {
            name: 'go_to_beginning_of_group',
            callback: (view, e) => {
                e.preventDefault();
                e.stopPropagation();
                jump(view, 'start-of-group');
            },
            hotkeys: [
                { key: 'PageUp', modifiers: [], editorState: 'editor-off' },
            ],
        },
        {
            name: 'go_to_end_of_group',
            callback: (view, e) => {
                e.preventDefault();
                e.stopPropagation();
                jump(view, 'end-of-group');
            },
            hotkeys: [
                { key: 'PageDown', modifiers: [], editorState: 'editor-off' },
            ],
        },
        {
            name: 'go_to_beginning_of_column',
            callback: (view, e) => {
                e.preventDefault();
                e.stopPropagation();
                jump(view, 'start-of-column');
            },
            hotkeys: [
                { key: 'Home', modifiers: [], editorState: 'editor-off' },
            ],
        },
        {
            name: 'go_to_end_of_column',
            callback: (view, e) => {
                e.preventDefault();
                e.stopPropagation();
                jump(view, 'end-of-column');
            },
            hotkeys: [{ key: 'End', modifiers: [], editorState: 'editor-off' }],
        },
        {
            name: 'navigate_back',
            callback: (view, event) => {
                event.preventDefault();
                view.viewStore.dispatch({
                    type: 'view/set-active-node/history/select-previous',
                });
            },
            hotkeys: [{ key: 'J', modifiers: ['Alt'], editorState: 'both' }],
        },
        {
            name: 'navigate_forward',
            callback: (view, event) => {
                event.preventDefault();
                view.viewStore.dispatch({
                    type: 'view/set-active-node/history/select-next',
                });
            },
            hotkeys: [{ key: 'K', modifiers: ['Alt'], editorState: 'both' }],
        },
    );
    return commands;
};
