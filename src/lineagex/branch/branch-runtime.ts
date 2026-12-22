import { FuzzySuggestModal } from 'obsidian';
import { LineageView } from 'src/view/view';
import { lang } from 'src/lang/lang';
import { sortTreeNodes } from 'src/lib/tree-utils/sort/sort-tree-nodes';
import { findGroupByNodeId } from 'src/lib/tree-utils/find/find-group-by-node-id';
import { findNodeColumn } from 'src/lib/tree-utils/find/find-node-column';
import { enableEditModeInMainSplit } from 'src/view/components/container/column/components/group/components/card/components/content/store-actions/enable-edit-mode-in-main-split';

const maybeEnableEditMode = (view: LineageView) => {
    const viewState = view.viewStore.getValue();
    const isEditing = viewState.document.editing.activeNodeId;
    const activeNode = viewState.document.activeNode;
    if (
        isEditing &&
        view.plugin.settings.getValue().view.maintainEditMode
    ) {
        setTimeout(() => {
            const newActiveNode =
                view.viewStore.getValue().document.activeNode;
            if (newActiveNode !== activeNode) {
                enableEditModeInMainSplit(view, newActiveNode);
            }
        }, 16);
    }
};

type BranchSwitcherItem = {
    id: string;
    section: string;
    title: string;
};

export class LineageBranchSwitcherModal extends FuzzySuggestModal<BranchSwitcherItem> {
    constructor(private view: LineageView) {
        super(view.plugin.app);
        this.setPlaceholder(lang.branch_switcher_placeholder);
        this.emptyStateText = lang.branch_switcher_empty;
    }

    getItems(): BranchSwitcherItem[] {
        const view = this.view;
        if (!view) return [];
        const docState = view.documentStore.getValue();
        const columns = docState.document.columns;
        const content = docState.document.content;
        const sections = docState.sections;
        let ids: string[] = [];
        try {
            ids = sortTreeNodes(columns) || [];
        } catch (_) {
            ids = Object.keys(content);
        }
        if (!ids.length) ids = Object.keys(content);
        return ids
            .filter((id) => content[id])
            .map((id) => {
                const raw = (content[id].content || '')
                    .replace(/\s+/g, ' ')
                    .trim();
                return {
                    id,
                    section: sections.id_section[id] || '',
                    title: raw || lang.branch_nav_empty_node,
                };
            });
    }

    getItemText(item: BranchSwitcherItem): string {
        return (item.section ? item.section + ' · ' : '') + item.title;
    }

    onChooseItem(item: BranchSwitcherItem) {
        if (!this.view) return;
        maybeEnableEditMode(this.view);
        this.view.viewStore.dispatch({
            type: 'view/set-active-node/mouse',
            payload: { id: item.id },
        });
    }
}

export const openBranchSwitcherModal = (view: LineageView | null) => {
    if (!view || !view.file) return;
    new LineageBranchSwitcherModal(view).open();
};

export const initLineageHoverHighlight = (view: LineageView) => {
    const mainEl = view.contentEl.querySelector(
        '.lineage-main',
    ) as HTMLElement | null;
    const columnsContainer = view.contentEl.querySelector(
        '#columns-container',
    ) as HTMLElement | null;
    if (!mainEl || !columnsContainer) return () => {};
    let hoveredId: string | null = null;
    const clearHover = () => {
        hoveredId = null;
        columnsContainer
            .querySelectorAll('.lineage-hover-related, .lineage-hover-target')
            .forEach((el) => {
                el.classList.remove(
                    'lineage-hover-related',
                    'lineage-hover-target',
                );
            });
        columnsContainer
            .querySelectorAll('.lineage-hover-branch')
            .forEach((el) => {
                el.classList.remove('lineage-hover-branch');
            });
    };
    const applyHover = (nodeId: string) => {
        clearHover();
        const docState = view.documentStore.getValue();
        const columns = docState.document.columns;
        const content = docState.document.content;
        if (!content[nodeId]) return;
        hoveredId = nodeId;
        const ancestors = new Set<string>();
        let current = nodeId;
        const seen = new Set<string>();
        while (current && !seen.has(current)) {
            seen.add(current);
            const group = findGroupByNodeId(columns, current);
            if (!group || !content[group.parentId]) break;
            ancestors.add(group.parentId);
            current = group.parentId;
        }
        const descendants = new Set<string>();
        const branchGroupParents = new Set<string>();
        const nodeColumnIndex = findNodeColumn(columns, nodeId);
        if (nodeColumnIndex !== -1) {
            let frontier = new Set([nodeId]);
            for (
                let i = nodeColumnIndex + 1;
                i < columns.length && frontier.size > 0;
                i += 1
            ) {
                const next = new Set<string>();
                for (const group of columns[i].groups) {
                    if (frontier.has(group.parentId)) {
                        branchGroupParents.add(group.parentId);
                        for (const id of group.nodes) {
                            if (id !== nodeId) {
                                descendants.add(id);
                                next.add(id);
                            }
                        }
                    }
                }
                frontier = next;
            }
        }
        const cards = columnsContainer.querySelectorAll<HTMLElement>(
            '.lineage-card',
        );
        for (const card of Array.from(cards)) {
            if (!card.id) continue;
            if (card.id === nodeId) card.classList.add('lineage-hover-target');
            else if (ancestors.has(card.id) || descendants.has(card.id))
                card.classList.add('lineage-hover-related');
        }
        const groups = columnsContainer.querySelectorAll<HTMLElement>(
            ".group[id^='group-']",
        );
        for (const group of Array.from(groups)) {
            if (branchGroupParents.has(group.id.slice(6)))
                group.classList.add('lineage-hover-branch');
        }
    };
    const handleOver = (e: MouseEvent) => {
        const target = e.target;
        const card =
            target && typeof (target as HTMLElement).closest === 'function'
                ? (target as HTMLElement).closest(
                      '#columns-container .lineage-card',
                  )
                : null;
        if (!card || !card.id || card.id === hoveredId) return;
        applyHover(card.id);
    };
    const handleOut = (e: MouseEvent) => {
        if (!hoveredId) return;
        const target = e.target;
        const card =
            target && typeof (target as HTMLElement).closest === 'function'
                ? (target as HTMLElement).closest(
                      '#columns-container .lineage-card',
                  )
                : null;
        if (!card || card.id !== hoveredId) return;
        const related = e.relatedTarget as HTMLElement | null;
        if (related && typeof related.closest === 'function') {
            const nextCard = related.closest(
                '#columns-container .lineage-card',
            );
            if (nextCard && nextCard.id === hoveredId) return;
        }
        clearHover();
    };
    mainEl.addEventListener('mouseover', handleOver);
    mainEl.addEventListener('mouseout', handleOut);
    mainEl.addEventListener('mousedown', clearHover, true);
    return () => {
        mainEl.removeEventListener('mouseover', handleOver);
        mainEl.removeEventListener('mouseout', handleOut);
        mainEl.removeEventListener('mousedown', clearHover, true);
        clearHover();
    };
};

export const initLineageBranchNavigator = (view: LineageView) => {
    const mainEl = view.contentEl.querySelector(
        '.lineage-main',
    ) as HTMLElement | null;
    if (!mainEl) return () => {};
    const doc = mainEl.ownerDocument || document;
    const nav = doc.createElement('div');
    nav.className = 'lineage-branch-nav';
    nav.setAttribute('role', 'navigation');
    nav.setAttribute('aria-label', 'Навигация по ветке');
    mainEl.appendChild(nav);
    let lastSignature = '';
    const buildItem = (
        id: string,
        docState: ReturnType<LineageView['documentStore']['getValue']>,
        isCurrent: boolean,
    ) => {
        const section = docState.sections.id_section[id] || '';
        const raw = (docState.document.content[id]?.content || '')
            .replace(/\s+/g, ' ')
            .trim();
        const label =
            raw ||
            (isCurrent
                ? lang.branch_nav_empty_current
                : lang.branch_nav_empty_node);
        const btn = doc.createElement('button');
        btn.type = 'button';
        btn.className =
            'lineage-branch-nav-item' + (isCurrent ? ' is-current' : '');
        btn.title = (section ? section + ' · ' : '') + label;
        if (isCurrent) btn.setAttribute('aria-current', 'true');
        if (section) {
            const sectionEl = doc.createElement('span');
            sectionEl.className = 'lineage-branch-nav-section';
            sectionEl.textContent = section;
            btn.appendChild(sectionEl);
        }
        const titleEl = doc.createElement('span');
        titleEl.className = 'lineage-branch-nav-title';
        titleEl.textContent = label;
        btn.appendChild(titleEl);
        if (!isCurrent) {
            btn.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                maybeEnableEditMode(view);
                view.viewStore.dispatch({
                    type: 'view/set-active-node/mouse',
                    payload: { id },
                });
            });
        }
        return btn;
    };
    const render = () => {
        const viewState = view.viewStore.getValue();
        const docState = view.documentStore.getValue();
        const activeNode = viewState.document.activeNode;
        const ancestors =
            viewState.document.activeBranch.sortedParentNodes || [];
        const ids = activeNode ? [...ancestors, activeNode] : [];
        const signature = [
            view.file?.path || '',
            ids.join('|'),
            ids
                .map((id) => docState.sections.id_section[id] || '')
                .join('|'),
            ids
                .map((id) =>
                    (docState.document.content[id]?.content || '').slice(
                        0,
                        120,
                    ),
                )
                .join('|'),
        ].join('::');
        if (signature === lastSignature) return;
        lastSignature = signature;
        nav.textContent = '';
        if (!ids.length) {
            nav.style.display = 'none';
            return;
        }
        nav.style.display = 'flex';
        ids.forEach((id, index) => {
            if (index > 0) {
                const sep = doc.createElement('span');
                sep.className = 'lineage-branch-nav-sep';
                sep.textContent = '›';
                nav.appendChild(sep);
            }
            nav.appendChild(buildItem(id, docState, index === ids.length - 1));
        });
        const spacer = doc.createElement('span');
        spacer.className = 'lineage-branch-nav-spacer';
        nav.appendChild(spacer);
        const switcher = doc.createElement('button');
        switcher.type = 'button';
        switcher.className = 'lineage-branch-nav-switcher';
        switcher.title = lang.branch_nav_switcher_hint;
        switcher.setAttribute('aria-label', lang.hk_open_branch_switcher);
        const icon = doc.createElement('span');
        icon.className = 'lineage-branch-nav-icon';
        icon.innerHTML =
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13"></path><path d="M8 12h13"></path><path d="M8 18h13"></path><path d="M3 6h.01"></path><path d="M3 12h.01"></path><path d="M3 18h.01"></path></svg>';
        const labelEl = doc.createElement('span');
        labelEl.textContent = lang.branch_nav_switcher;
        switcher.appendChild(icon);
        switcher.appendChild(labelEl);
        switcher.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            openBranchSwitcherModal(view);
        });
        nav.appendChild(switcher);
    };
    const unsubView = view.viewStore.subscribe(() => render());
    const unsubDoc = view.documentStore.subscribe(() => render());
    render();
    return () => {
        try {
            unsubView();
        } catch (_) {}
        try {
            unsubDoc();
        } catch (_) {}
        nav.remove();
    };
};
