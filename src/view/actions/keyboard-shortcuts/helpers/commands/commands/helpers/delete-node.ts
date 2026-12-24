import { LineageView } from 'src/view/view';
import { saveNodeContent } from 'src/view/actions/keyboard-shortcuts/helpers/commands/commands/helpers/save-node-content';

export const deleteNode = (
    view: LineageView,
    nodeId: string,
    includeSelection = false,
) => {
    const documentStore = view.documentStore;
    const viewState = view.viewStore.getValue();
    if (viewState.document.pendingConfirmation.deleteNode.has(nodeId)) {
        const selectedNodes = includeSelection
            ? viewState.document.selectedNodes
            : undefined;
        documentStore.dispatch({
            type: 'document/delete-node',
            payload: {
                activeNodeId: nodeId,
                selectedNodes,
            },
        });
        view.viewStore.dispatch({
            type: 'view/delete-node/reset-confirmation',
        });
    } else {
        view.viewStore.dispatch({
            type: 'view/delete-node/confirm',
            payload: {
                id: nodeId,
                includeSelection,
            },
        });
    }
};

export const deleteNodeImmediately = (
    view: LineageView,
    nodeId: string,
    includeSelection = false,
) => {
    saveNodeContent(view);
    const viewState = view.viewStore.getValue();
    const selectedNodes =
        includeSelection && viewState.document.selectedNodes.size > 0
            ? new Set(viewState.document.selectedNodes)
            : undefined;
    view.viewStore.dispatch({ type: 'view/delete-node/reset-confirmation' });
    view.documentStore.dispatch({
        type: 'document/delete-node',
        payload: {
            activeNodeId: nodeId,
            selectedNodes,
        },
    });
};
