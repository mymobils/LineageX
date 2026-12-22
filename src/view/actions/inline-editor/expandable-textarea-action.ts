import { LineageView } from 'src/view/view';
import { getView } from 'src/view/components/container/context';
import { get } from 'svelte/store';
import { limitPreviewHeightStore } from 'src/stores/settings/derived/limit-preview-height-store';

const deletionKeys = new Set(['Backspace', 'Delete', 'x', ' ']);

export const AdjustHeight = (view: LineageView, el: HTMLElement) => {
    let previousHeight = 0;
    let x: HTMLElement;
    const limitCardHeight = get(limitPreviewHeightStore(view));
    const viewState = view.viewStore.getValue();
    const isInSidebar = viewState.document.editing.isInSidebar;

    return (e?: KeyboardEvent) => {
        if (!x) {
            x = el.querySelector('.cm-scroller') as HTMLElement;
        }

        if (!x) return;
        requestAnimationFrame(() => {
            const contentEl = x.querySelector('.cm-content') as HTMLElement | null;
            const scrollerStyle = getComputedStyle(x);
            const naturalHeight = contentEl
                ? Math.ceil(
                      contentEl.offsetHeight +
                          parseFloat(scrollerStyle.paddingTop || '0') +
                          parseFloat(scrollerStyle.paddingBottom || '0'),
                  )
                : x.scrollHeight;
            const heightChanged = naturalHeight !== previousHeight;
            if (heightChanged || (e && deletionKeys.has(e.key))) {
                previousHeight = naturalHeight;
                if (!isInSidebar && limitCardHeight && heightChanged) {
                    view.alignBranch.align({
                        type: 'view/align-branch/reveal-node',
                    });
                }
            }
        });
    };
};
export const expandableTextareaAction = (el: HTMLElement) => {
    const view = getView();
    const adjustHeight = AdjustHeight(view, el);

    el.addEventListener('keydown', adjustHeight);

    return {
        destroy: () => {
            el.removeEventListener('keydown', adjustHeight);
        },
    };
};
