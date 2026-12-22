import { LineageView } from 'src/view/view';
import { lang } from 'src/lang/lang';
import { isEditing } from 'src/view/actions/keyboard-shortcuts/helpers/commands/commands/helpers/is-editing';
import { saveNodeContent } from 'src/view/actions/keyboard-shortcuts/helpers/commands/commands/helpers/save-node-content';

type OutlineNode = {
    id: string;
    section: string;
    title: string;
    children: OutlineNode[];
};

export const toggleDocumentStructure = (view: LineageView) => {
    const settings = view.plugin.settings;
    const state = settings.getValue().view;
    if (!state.showLeftSidebar) {
        settings.dispatch({
            type: 'view/left-sidebar/set-active-tab',
            payload: { tab: 'structure' },
        });
        settings.dispatch({ type: 'view/left-sidebar/toggle' });
    } else if (state.leftSidebarActiveTab !== 'structure') {
        settings.dispatch({
            type: 'view/left-sidebar/set-active-tab',
            payload: { tab: 'structure' },
        });
    } else {
        settings.dispatch({ type: 'view/left-sidebar/toggle' });
    }
};

export const attachDocumentOutlinePanel = (view: LineageView) => {
    const sidebar = view.contentEl.querySelector('.sidebar') as HTMLElement | null;
    const headerButtons = sidebar?.querySelector(
        '.sidebar-tabs-header .tab-header-buttons',
    ) as HTMLElement | null;
    if (!sidebar || !headerButtons) return () => {};
    const tabBtn = document.createElement('button');
    tabBtn.type = 'button';
    tabBtn.addClasses([
        'clickable-icon',
        'nav-action-button',
        'lineage-structure-tab-button',
        'svelte-1scmxe1',
    ]);
    tabBtn.setAttribute('aria-label', lang.sidebar_tab_structure);
    tabBtn.title = lang.sidebar_tab_structure;
    tabBtn.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/></svg>';
    headerButtons.appendChild(tabBtn);
    const content = document.createElement('div');
    content.addClass('lineage-structure-content');
    const list = content.createDiv({ cls: 'lineage-document-outline-list' });
    sidebar.appendChild(content);
    let collapsed = new Set<string>();
    let frame: number | null = null;
    let disposed = false;
    let activeRow: HTMLElement | null = null;
    const cleanTitle = (contentText: string) => {
        const line =
            (contentText || '')
                .split('\n')
                .map((l) => l.trim())
                .find(Boolean) || '';
        const cleaned = line
            .replace(/^#{1,6}\s+/, '')
            .replace(/^[-*+]\s+/, '')
            .replace(/^\[[ xX]\]\s*/, '')
            .replace(
                /!?\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|([^\]]+))?\]\]/g,
                (_, a, b) => b || a,
            )
            .replace(/[*_`~]/g, '')
            .trim();
        return cleaned || '(пусто)';
    };
    const buildTree = (
        documentState: ReturnType<LineageView['documentStore']['getValue']>,
    ): OutlineNode[] => {
        const nodes = new Map<string, OutlineNode>();
        const roots: OutlineNode[] = [];
        const document = documentState.document;
        for (const column of document.columns || []) {
            for (const group of column.groups || []) {
                for (const id of group.nodes || []) {
                    const node: OutlineNode = {
                        id,
                        section: documentState.sections.id_section[id] || '',
                        title: cleanTitle(document.content[id]?.content || ''),
                        children: [],
                    };
                    nodes.set(id, node);
                    const parent = nodes.get(group.parentId);
                    if (parent) parent.children.push(node);
                    else roots.push(node);
                }
            }
        }
        return roots;
    };
    const renderNode = (
        node: OutlineNode,
        container: HTMLElement,
        depth: number,
    ) => {
        const row = container.createDiv({
            cls: 'lineage-document-outline-row',
        });
        row.style.paddingLeft = 6 + depth * 12 + 'px';
        row.dataset.nodeId = node.id;
        const hasChildren = node.children.length > 0;
        if (hasChildren) {
            const toggle = row.createEl('button', {
                cls: 'lineage-document-outline-toggle',
                text: collapsed.has(node.id) ? '▸' : '▾',
                attr: { 'aria-label': 'Свернуть/развернуть' },
            });
            toggle.addEventListener('click', (e) => {
                e.stopPropagation();
                if (collapsed.has(node.id)) collapsed.delete(node.id);
                else collapsed.add(node.id);
                schedule();
            });
        } else {
            row.createSpan({
                cls: 'lineage-document-outline-toggle is-empty',
                text: '•',
            });
        }
        if (node.section)
            row.createSpan({
                cls: 'lineage-document-outline-section',
                text: node.section,
            });
        const title = row.createSpan({
            cls: 'lineage-document-outline-title',
            text: node.title,
        });
        title.title = node.title;
        row.addEventListener('click', () => {
            if (isEditing(view)) saveNodeContent(view);
            view.viewStore.dispatch({
                type: 'view/set-active-node/mouse',
                payload: { id: node.id },
            });
        });
        const activeId = view.viewStore.getValue().document.activeNode;
        if (node.id === activeId) {
            row.addClass('is-active');
            activeRow = row;
        }
        if (hasChildren && !collapsed.has(node.id)) {
            const childContainer = container.createDiv({
                cls: 'lineage-document-outline-children',
            });
            for (const child of node.children)
                renderNode(child, childContainer, depth + 1);
        }
    };
    const render = () => {
        if (disposed) return;
        list.empty();
        activeRow = null;
        const roots = buildTree(view.documentStore.getValue());
        if (roots.length === 0) {
            list.createDiv({
                cls: 'lineage-document-outline-empty',
                text: 'Нет секций',
            });
            return;
        }
        for (const root of roots) renderNode(root, list, 0);
        if (activeRow) {
            requestAnimationFrame(() => {
                if (activeRow && activeRow.isConnected)
                    activeRow.scrollIntoView({
                        block: 'nearest',
                        inline: 'nearest',
                    });
            });
        }
    };
    const schedule = () => {
        if (disposed || frame !== null) return;
        frame = requestAnimationFrame(() => {
            frame = null;
            render();
        });
    };
    const sync = () => {
        const viewSettings = view.plugin.settings.getValue().view;
        const active = viewSettings.leftSidebarActiveTab === 'structure';
        tabBtn.classList.toggle('clickable-icon--active', active);
        tabBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
        content.classList.toggle('is-hidden', !active);
        if (active) schedule();
    };
    tabBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        view.plugin.settings.dispatch({
            type: 'view/left-sidebar/set-active-tab',
            payload: { tab: 'structure' },
        });
        if (!view.plugin.settings.getValue().view.showLeftSidebar)
            view.plugin.settings.dispatch({ type: 'view/left-sidebar/toggle' });
    });
    const unsubDoc = view.documentStore.subscribe(() => schedule());
    const unsubView = view.viewStore.subscribe(() => schedule());
    const unsubSettings = view.plugin.settings.subscribe((_state, action) => {
        if (!action) return;
        if (
            action.type === 'view/left-sidebar/set-active-tab' ||
            action.type === 'view/left-sidebar/toggle'
        ) {
            sync();
        }
    });
    sync();
    return () => {
        disposed = true;
        if (frame !== null) cancelAnimationFrame(frame);
        unsubDoc();
        unsubView();
        unsubSettings();
        content.remove();
        tabBtn.remove();
    };
};
