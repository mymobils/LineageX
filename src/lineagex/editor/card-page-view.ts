import {
    ItemView,
    MarkdownView,
    Notice,
    WorkspaceLeaf,
} from 'obsidian';
import Lineage from 'src/main';
import { LINEAGE_VIEW_TYPE, LineageView } from 'src/view/view';
import { lang } from 'src/lang/lang';
import { getExistingRightTabGroup } from 'src/view/components/container/column/components/group/components/card/components/content/event-handlers/handle-links/helpers/get-existing-right-tab-group';
import { saveNodeContent } from 'src/view/actions/keyboard-shortcuts/helpers/commands/commands/helpers/save-node-content';

export const LINEAGE_CARD_PAGE_VIEW_TYPE = 'lineagex-card-page';

type AnyRecord = Record<string, any>;

const getLeafId = (leaf: WorkspaceLeaf | null | undefined): string | null =>
    ((leaf as unknown as { id?: string } | null)?.id ?? null);

export class LineageCardPageView extends ItemView {
    plugin: Lineage;
    lineageView: LineageView | null = null;
    lineageLeafId: string | null = null;
    lineageFilePath: string | null = null;
    nodeId: string | null = null;
    pendingNodeId: string | null = null;
    section = '';
    markdownView: AnyRecord | null = null;
    markdownViewFile: any = null;
    editorHost: HTMLElement | null = null;
    opened = false;
    closing = false;
    settingContent = false;
    lastSyncedContent = '';
    pendingSyncTimer: ReturnType<typeof setTimeout> | null = null;
    pendingSwitchTimer: ReturnType<typeof setTimeout> | null = null;
    unsubViewStore: (() => void) | null = null;
    unsubDocumentStore: (() => void) | null = null;
    editorChangeCleanup: (() => void) | null = null;
    restoreTimer: ReturnType<typeof setTimeout> | null = null;
    windowKeyHandler: ((e: KeyboardEvent) => void) | null = null;

    constructor(leaf: WorkspaceLeaf, plugin: Lineage) {
        super(leaf);
        this.plugin = plugin;
    }

    getViewType() {
        return LINEAGE_CARD_PAGE_VIEW_TYPE;
    }

    getDisplayText() {
        const file = this.lineageView?.file;
        const name =
            file?.basename ||
            (this.lineageFilePath
                ? this.lineageFilePath.split('/').pop()!.replace(/\.md$/i, '')
                : lang.modal_large_editor_title);
        return this.section ? this.section + ' · ' + name : name;
    }

    getIcon() {
        return 'file-text';
    }

    getState() {
        const state = super.getState() as AnyRecord;
        state.lineageLeafId = this.lineageLeafId;
        state.lineageFilePath = this.lineageFilePath;
        state.nodeId = this.nodeId || this.pendingNodeId;
        return state;
    }

    async setState(state: any, result: any) {
        if (state) {
            if (state.lineageLeafId) this.lineageLeafId = state.lineageLeafId;
            if (state.lineageFilePath)
                this.lineageFilePath = state.lineageFilePath;
            if (state.nodeId) this.pendingNodeId = state.nodeId;
        }
        await super.setState(state, result);
        if (this.opened) await this.restoreOrAttach();
    }

    findLineageView(): LineageView | null {
        const ws = this.app.workspace as AnyRecord;
        if (this.lineageLeafId) {
            let found: LineageView | null = null;
            ws.iterateAllLeaves((leaf: WorkspaceLeaf) => {
                if (
                    !found &&
                    (leaf as unknown as { id?: string }).id === this.lineageLeafId &&
                    leaf.view instanceof LineageView
                )
                    found = leaf.view;
            });
            if (found) return found;
        }
        if (this.lineageFilePath) {
            const leaves = this.app.workspace.getLeavesOfType(
                LINEAGE_VIEW_TYPE,
            );
            for (const leaf of leaves) {
                if (
                    leaf.view instanceof LineageView &&
                    leaf.view.file?.path === this.lineageFilePath
                ) {
                    this.lineageLeafId = getLeafId(leaf);
                    return leaf.view;
                }
            }
        }
        return null;
    }

    async onOpen() {
        this.opened = true;
        this.containerEl.addClass('lineage-card-page-leaf');
        this.contentEl.addClass('lineage-card-page-content');
        this.contentEl.empty();
        this.editorHost = this.contentEl.createDiv({
            cls: 'lineage-card-page-markdown',
        });
        this.windowKeyHandler = (e: KeyboardEvent) => {
            if (!this.containerEl) return;
            const target = e.target;
            if (
                target instanceof Node &&
                target !== this.containerEl &&
                !this.containerEl.contains(target)
            )
                return;
            this.handleKeydown(e);
        };
        window.addEventListener('keydown', this.windowKeyHandler, true);
        this.registerDomEvent(
            this.editorHost,
            'input',
            () => {
                if (!this.settingContent) this.scheduleSync();
            },
            true,
        );
        this.restoreTimer = setTimeout(() => {
            this.restoreTimer = null;
            this.restoreOrAttach();
        }, 0);
    }

    async restoreOrAttach() {
        if (!this.opened || !this.editorHost || this.closing) return;
        if (this.lineageView && this.nodeId && this.markdownView) {
            if (!this.pendingNodeId || this.pendingNodeId === this.nodeId)
                return;
            const nextId = this.pendingNodeId;
            this.pendingNodeId = null;
            if (
                this.lineageView.documentStore.getValue().document.content[
                    nextId
                ]
            ) {
                await this.setTarget(this.lineageView, nextId, {
                    focus: false,
                });
                return;
            }
        }
        const lv = this.findLineageView();
        if (!lv) {
            this.showMessage('Исходная заметка Lineage не открыта');
            return;
        }
        const docState = lv.documentStore.getValue();
        const activeNode = lv.viewStore.getValue().document.activeNode;
        let nodeId = this.pendingNodeId || activeNode;
        if (!nodeId || !docState.document.content[nodeId]) nodeId = activeNode;
        if (!nodeId || !docState.document.content[nodeId]) {
            this.showMessage('Секция не найдена');
            return;
        }
        await this.setTarget(lv, nodeId, { focus: false });
    }

    showMessage(text: string) {
        if (!this.editorHost) return;
        this.editorHost.empty();
        this.editorHost.createDiv({ cls: 'lineage-card-page-message', text });
    }

    async ensureMarkdownView(lineageView: LineageView) {
        if (this.markdownView && this.markdownViewFile === lineageView.file)
            return;
        await this.destroyMarkdownView();
        if (!this.editorHost) return;
        this.editorHost.empty();
        const ViewCtor = MarkdownView as unknown as new (
            options: AnyRecord,
        ) => AnyRecord;
        const markdownView = new ViewCtor({
            containerEl: this.editorHost,
            app: this.app,
            workspace: this.app.workspace,
            history: { backHistory: [], forwardHistory: [] },
        });
        markdownView.save = async () => {};
        markdownView.requestSave = () => {
            if (!this.settingContent) this.scheduleSync();
        };
        markdownView.__setViewData__ = markdownView.setViewData;
        markdownView.setViewData = async () => {};
        if (markdownView.getMode() === 'preview') {
            await markdownView.setState(
                { mode: 'source' },
                { history: false },
            );
        }
        markdownView.file = lineageView.file;
        await markdownView.onLoadFile(lineageView.file);
        this.markdownView = markdownView;
        this.markdownViewFile = lineageView.file;
        this.hookEditorChanges(markdownView);
    }

    hookEditorChanges(markdownView: AnyRecord) {
        const cm = markdownView?.editor?.cm;
        if (!cm || typeof cm.dispatch !== 'function') return;
        const original = cm.dispatch;
        const page = this;
        const wrapped = function (this: any, ...args: any[]) {
            const result = original.apply(cm, args);
            if (!page.settingContent && page.markdownView === markdownView)
                page.scheduleSync();
            return result;
        };
        try {
            cm.dispatch = wrapped;
            this.editorChangeCleanup = () => {
                try {
                    if (cm.dispatch === wrapped) cm.dispatch = original;
                } catch (_) {}
            };
        } catch (e) {
            console.warn('Lineage: could not hook editor changes', e);
        }
    }

    setEditorContent(content: string) {
        if (!this.markdownView) return;
        this.settingContent = true;
        try {
            if (typeof this.markdownView.__setViewData__ === 'function')
                this.markdownView.__setViewData__(content ?? '', true);
            else if (this.markdownView.editor)
                this.markdownView.editor.setValue(content ?? '');
        } finally {
            this.settingContent = false;
        }
    }

    getEditorContent(): string {
        try {
            if (this.markdownView?.editor)
                return this.markdownView.editor.getValue();
        } catch (_) {}
        return '';
    }

    moveCursorToEnd() {
        try {
            const ed = this.markdownView?.editor;
            if (!ed) return;
            const lastLine = ed.lastLine();
            ed.setCursor({ line: lastLine, ch: ed.getLine(lastLine).length });
        } catch (_) {}
    }

    focusEditor() {
        setTimeout(() => {
            try {
                this.markdownView?.editor?.focus();
            } catch (_) {}
        }, 0);
    }

    scheduleSync() {
        if (this.pendingSyncTimer) clearTimeout(this.pendingSyncTimer);
        this.pendingSyncTimer = setTimeout(() => {
            this.pendingSyncTimer = null;
            this.syncContent();
        }, 100);
    }

    syncContent() {
        if (
            this.settingContent ||
            !this.lineageView ||
            !this.nodeId ||
            !this.markdownView
        )
            return;
        let content: unknown;
        try {
            content = this.markdownView.editor.getValue();
        } catch (_) {
            return;
        }
        if (typeof content !== 'string') return;
        const lv = this.lineageView;
        const nodeId = this.nodeId;
        const docState = lv.documentStore.getValue();
        if (!docState.document.content[nodeId]) return;
        const existing = docState.document.content[nodeId].content ?? '';
        if (content === existing) {
            this.lastSyncedContent = content;
            return;
        }
        try {
            const viewState = lv.viewStore.getValue();
            lv.documentStore.dispatch({
                type: 'document/update-node-content',
                payload: { nodeId, content },
                context: { isInSidebar: viewState.document.editing.isInSidebar },
            });
            this.lastSyncedContent = content;
        } catch (e) {
            console.error('Lineage card page save error', e);
        }
    }

    flushSync() {
        if (this.pendingSyncTimer) {
            clearTimeout(this.pendingSyncTimer);
            this.pendingSyncTimer = null;
        }
        this.syncContent();
    }

    attachSubscriptions() {
        this.detachSubscriptions();
        const lv = this.lineageView;
        if (!lv) return;
        this.unsubViewStore = lv.viewStore.subscribe((state) => {
            if (!this.lineageView || this.lineageView !== lv || this.closing)
                return;
            const nextActive = state.document.activeNode;
            if (!nextActive || nextActive === this.nodeId) return;
            if (this.pendingSwitchTimer)
                clearTimeout(this.pendingSwitchTimer);
            this.pendingSwitchTimer = setTimeout(async () => {
                this.pendingSwitchTimer = null;
                if (this.lineageView !== lv || this.closing) return;
                if (lv.viewStore.getValue().document.activeNode !== nextActive)
                    return;
                if (!lv.documentStore.getValue().document.content[nextActive])
                    return;
                await this.setTarget(lv, nextActive, { focus: false });
            }, 0);
        });
        this.unsubDocumentStore = lv.documentStore.subscribe((state, action) => {
            if (!action || !this.lineageView || this.lineageView !== lv || this.closing)
                return;
            const id = this.nodeId;
            if (!id) return;
            const nodeContent = state.document.content[id];
            if (!nodeContent) return;
            const content = nodeContent.content ?? '';
            if (content === this.lastSyncedContent) return;
            const editorValue = this.getEditorContent();
            if (content === editorValue) {
                this.lastSyncedContent = content;
                return;
            }
            if (this.pendingSyncTimer) {
                clearTimeout(this.pendingSyncTimer);
                this.pendingSyncTimer = null;
            }
            this.lastSyncedContent = content;
            this.setEditorContent(content);
        });
    }

    detachSubscriptions() {
        if (this.pendingSwitchTimer) {
            clearTimeout(this.pendingSwitchTimer);
            this.pendingSwitchTimer = null;
        }
        if (this.unsubViewStore) {
            try {
                this.unsubViewStore();
            } catch (_) {}
            this.unsubViewStore = null;
        }
        if (this.unsubDocumentStore) {
            try {
                this.unsubDocumentStore();
            } catch (_) {}
            this.unsubDocumentStore = null;
        }
    }

    async setTarget(
        lineageView: LineageView,
        nodeId: string,
        opts: { focus?: boolean } = {},
    ) {
        if (!lineageView || !nodeId || this.closing) return;
        const docState = lineageView.documentStore.getValue();
        if (!docState.document.content[nodeId]) return;
        this.detachSubscriptions();
        if (
            this.lineageView === lineageView &&
            this.nodeId === nodeId &&
            this.markdownView
        ) {
            this.section = docState.sections.id_section[nodeId] || '';
            this.pendingNodeId = null;
            this.attachSubscriptions();
            try {
                (this.leaf as AnyRecord)?.updateHeader?.();
            } catch (_) {}
            if (opts.focus) this.focusEditor();
            return;
        }
        this.flushSync();
        this.lineageView = lineageView;
        this.lineageLeafId = getLeafId(lineageView.leaf) || this.lineageLeafId;
        this.lineageFilePath =
            lineageView.file?.path || this.lineageFilePath;
        this.nodeId = nodeId;
        this.pendingNodeId = null;
        this.section = docState.sections.id_section[nodeId] || '';
        const content = docState.document.content[nodeId]?.content ?? '';
        try {
            await this.ensureMarkdownView(lineageView);
        } catch (e) {
            console.error('Lineage card page editor error', e);
            this.showMessage('Не удалось открыть редактор Obsidian');
            return;
        }
        if (this.closing) return;
        const latest = lineageView.documentStore.getValue();
        const latestContent = latest.document.content[nodeId]?.content ?? content;
        this.lastSyncedContent = latestContent;
        this.setEditorContent(latestContent);
        this.moveCursorToEnd();
        this.attachSubscriptions();
        try {
            (this.leaf as AnyRecord)?.updateHeader?.();
        } catch (_) {}
        if (opts.focus) this.focusEditor();
    }

    handleKeydown(e: KeyboardEvent) {
        if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            this.saveAndClose();
        } else if (e.key.toLowerCase() === 's') {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            this.flushSync();
        }
    }

    async saveAndClose() {
        if (this.closing) return;
        this.flushSync();
        this.closing = true;
        const lv = this.lineageView;
        const leaf = this.leaf;
        try {
            leaf?.detach();
        } catch (_) {}
        this.closing = false;
        if (
            lv?.leaf &&
            lv.plugin?.app?.workspace
                .getLeavesOfType(LINEAGE_VIEW_TYPE)
                .includes(lv.leaf)
        ) {
            try {
                lv.plugin.app.workspace.setActiveLeaf(lv.leaf, { focus: true });
                requestAnimationFrame(() => {
                    try {
                        lv.contentEl?.focus?.();
                    } catch (_) {}
                });
            } catch (_) {}
        }
    }

    async destroyMarkdownView() {
        if (this.editorChangeCleanup) {
            try {
                this.editorChangeCleanup();
            } catch (_) {}
            this.editorChangeCleanup = null;
        }
        if (this.pendingSyncTimer) {
            clearTimeout(this.pendingSyncTimer);
            this.pendingSyncTimer = null;
        }
        const mv = this.markdownView;
        this.markdownView = null;
        this.markdownViewFile = null;
        if (mv) {
            try {
                const file = mv.file;
                mv.file = null;
                if (file) await mv.onUnloadFile(file);
            } catch (e) {
                console.error('Lineage card page cleanup error', e);
            }
        }
        if (this.editorHost) this.editorHost.empty();
    }

    async onClose() {
        this.opened = false;
        if (this.windowKeyHandler) {
            window.removeEventListener('keydown', this.windowKeyHandler, true);
            this.windowKeyHandler = null;
        }
        if (this.restoreTimer) {
            clearTimeout(this.restoreTimer);
            this.restoreTimer = null;
        }
        try {
            this.flushSync();
        } catch (_) {}
        this.closing = true;
        this.detachSubscriptions();
        await this.destroyMarkdownView();
        this.lineageView = null;
        this.nodeId = null;
        this.closing = false;
    }
}

const findCardPageView = (lineageView: LineageView) => {
    const ws = lineageView.plugin.app.workspace;
    const leaves = ws.getLeavesOfType(LINEAGE_CARD_PAGE_VIEW_TYPE);
    const leafId = getLeafId(lineageView.leaf);
    const filePath = lineageView.file?.path;
    for (const leaf of leaves) {
        const page = leaf.view;
        if (!(page instanceof LineageCardPageView)) continue;
        if (page.lineageLeafId && leafId && page.lineageLeafId === leafId)
            return page;
        if (!page.lineageLeafId && filePath && page.lineageFilePath === filePath)
            return page;
    }
    return null;
};

export const closeCardEditorPagesForLineageView = (
    lineageView: LineageView,
) => {
    const ws = lineageView.plugin?.app?.workspace;
    if (!ws) return;
    const leaves = ws.getLeavesOfType(LINEAGE_CARD_PAGE_VIEW_TYPE);
    for (const leaf of leaves) {
        const page = leaf.view;
        if (!(page instanceof LineageCardPageView)) continue;
        if (
            page.lineageView === lineageView ||
            (page.lineageLeafId &&
                page.lineageLeafId === getLeafId(lineageView.leaf))
        ) {
            try {
                page.flushSync();
            } catch (_) {}
            try {
                leaf.detach();
            } catch (_) {}
        }
    }
};

export const openCardEditorModal = async (view: LineageView) => {
    const viewState = view.viewStore.getValue();
    const activeNode = viewState.document.activeNode;
    if (!activeNode || !view.file) return;
    if (viewState.document.editing.activeNodeId) {
        saveNodeContent(view);
        setTimeout(() => {
            openCardEditorModal(view);
        }, 100);
        return;
    }
    const ws = view.plugin.app.workspace as AnyRecord;
    const existing = findCardPageView(view);
    if (existing) {
        try {
            await existing.setTarget(view, activeNode, { focus: true });
            if (existing.leaf) await ws.revealLeaf(existing.leaf);
            if (existing.leaf) ws.setActiveLeaf(existing.leaf, { focus: true });
            existing.focusEditor();
        } catch (e: any) {
            console.error('Lineage card page reuse error', e);
            new Notice('Не удалось открыть редактор: ' + (e?.message || e));
        }
        return;
    }
    let leaf: WorkspaceLeaf | null = null;
    try {
        const rightGroup = getExistingRightTabGroup(view) as any;
        if (rightGroup && typeof ws.createLeafInTabGroup === 'function') {
            leaf = ws.createLeafInTabGroup(rightGroup);
        } else {
            if (ws.activeLeaf !== view.leaf)
                ws.setActiveLeaf(view.leaf, { focus: false });
            leaf = ws.getLeaf('split', 'vertical');
        }
    } catch (e) {
        console.error('Lineage card page create leaf error', e);
    }
    if (!leaf) {
        new Notice('Не удалось открыть боковую панель редактора');
        return;
    }
    try {
        await leaf.setViewState({
            type: LINEAGE_CARD_PAGE_VIEW_TYPE,
            active: true,
            state: {
                lineageLeafId: getLeafId(view.leaf),
                lineageFilePath: view.file.path,
                nodeId: activeNode,
            },
        });
        const page = leaf.view;
        if (!(page instanceof LineageCardPageView))
            throw new Error('Unexpected view type');
        page.lineageLeafId = getLeafId(view.leaf);
        page.lineageFilePath = view.file.path;
        await page.setTarget(view, activeNode, { focus: true });
        await ws.revealLeaf(leaf);
        ws.setActiveLeaf(leaf, { focus: true });
        page.focusEditor();
    } catch (e: any) {
        console.error('Lineage card page open error', e);
        new Notice('Не удалось открыть редактор: ' + (e?.message || e));
        try {
            leaf.detach();
        } catch (_) {}
    }
};
