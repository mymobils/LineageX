import { Notice } from 'obsidian';
import { LineageView } from 'src/view/view';
import { lang } from 'src/lang/lang';
import { toggleTaskInContent } from 'src/lineagex/tasks/toggle-task';

export const toggleActiveTask = (view: LineageView) => {
    const viewState = view.viewStore.getValue();
    const activeNode = viewState.document.activeNode;
    const documentState = view.documentStore.getValue();
    const existingContent = documentState.document.content[activeNode];
    if (!existingContent) return;
    const updatedContent = toggleTaskInContent(existingContent.content);
    if (updatedContent === null) {
        new Notice(lang.notice_no_task_found);
        return;
    }
    view.documentStore.dispatch({
        type: 'document/update-node-content',
        payload: { nodeId: activeNode, content: updatedContent },
        context: { isInSidebar: viewState.document.editing.isInSidebar },
    });
};
