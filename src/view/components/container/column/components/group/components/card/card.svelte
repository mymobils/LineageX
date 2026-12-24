<script lang="ts">
    import { NodeId } from 'src/stores/document/document-state-type';
    import { ActiveStatus } from 'src/view/components/container/column/components/group/components/active-status.enum';
    import Draggable from './components/dnd/draggable.svelte';
    import InlineEditor from './components/content/inline-editor.svelte';
    import Content from './components/content/content.svelte';
    import CardButtons
        from 'src/view/components/container/column/components/group/components/card/components/card-buttons/card-buttons/card-buttons.svelte';
    import { NodeStyle } from 'src/stores/settings/types/style-rules-types';
    import clx from 'classnames';
    import Bridges
        from 'src/view/components/container/column/components/group/components/card/components/bridges/bridges.svelte';
    import { droppable } from 'src/view/actions/dnd/droppable';
    import TreeIndex
        from 'src/view/components/container/column/components/group/components/card/components/card-buttons/tree-index-button.svelte';
    import CardStyle from './components/card-style.svelte';
    import { getView } from 'src/view/components/container/context';
    import { saveNodeAndInsertNode } from 'src/view/actions/keyboard-shortcuts/helpers/commands/commands/helpers/save-node-and-insert-node';
    import {
        getCardCreateEdge,
        type CardCreateEdge,
    } from 'src/lineagex/cards/edge-create';

    export let node: NodeId;
    export let editing: boolean;
    export let active: ActiveStatus | null;
    export let hasActiveChildren: boolean;
    export let hasChildren: boolean;
    export let firstColumn: boolean;
    export let confirmDisableEdit: boolean;
    export let confirmDelete: boolean;
    export let section: string;
    export let selected: boolean;
    export let pinned: boolean;
    export let isInSidebar = false;
    export let isSearchMatch = false;
    export let style: NodeStyle | undefined;
    export let outlineMode: boolean;
    export let collapsed: boolean;
    export let hidden: boolean;
    export let alwaysShowCardButtons: boolean;
    const activeStatusClasses = {
        [ActiveStatus.node]: 'active-node',
        [ActiveStatus.child]: 'active-child',
        [ActiveStatus.parent]: 'active-parent',
        [ActiveStatus.sibling]: 'active-sibling',
    };

    let depth = 0;
    $: depth = section ? section.split('.').length - 1 : 0;

    const view = getView();
    let createEdge: CardCreateEdge | null = null;
    $: if (editing) createEdge = null;

    const isEdgeBlockedTarget = (target: EventTarget | null) => {
        if (!(target instanceof HTMLElement)) return false;
        return Boolean(
            target.closest(
                'button, a, input, textarea, select, label, .task-list-item-checkbox, .lineage-floating-button, .tree-index, .collapse-button, .lineage-inline-editor, .editor-container, .cm-editor, .cm-scroller, .cm-content, .modal',
            ),
        );
    };
    const isOverScrollbar = (target: EventTarget | null, e: MouseEvent) => {
        if (!(target instanceof HTMLElement)) return false;
        const scroller = target.closest('.lng-prev');
        if (!(scroller instanceof HTMLElement)) return false;
        if (scroller.scrollHeight <= scroller.clientHeight) return false;
        const rect = scroller.getBoundingClientRect();
        return e.clientX >= rect.left + scroller.clientWidth;
    };
    const getEdgeForEvent = (e: MouseEvent) => {
        if (
            editing ||
            isInSidebar ||
            isEdgeBlockedTarget(e.target) ||
            isOverScrollbar(e.target, e)
        ) {
            return null;
        }
        const card = e.currentTarget as HTMLElement;
        return getCardCreateEdge(
            card.getBoundingClientRect(),
            e.clientX,
            e.clientY,
        );
    };
    const handleCardMouseMove = (e: MouseEvent) => {
        const nextEdge = getEdgeForEvent(e);
        if (nextEdge !== createEdge) createEdge = nextEdge;
    };
    const clearCreateEdge = () => {
        createEdge = null;
    };
    const handleCardClickCapture = (e: MouseEvent) => {
        if (e.button !== 0) return;
        if (
            editing ||
            isInSidebar ||
            isEdgeBlockedTarget(e.target) ||
            isOverScrollbar(e.target, e)
        ) {
            return;
        }
        const edge = getEdgeForEvent(e);
        if (!edge) return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        createEdge = null;
        saveNodeAndInsertNode(
            view,
            edge === 'right' ? 'right' : 'down',
            undefined,
            node,
        );
    };
</script>

<div
    style={outlineMode && depth > 0
        ? `margin-left: calc(var(--node-indentation-width) * ${depth})`
        : ''}
    class={clx(
        'lineage-card',
        hidden ? 'hidden-node' : '',
        active
            ? activeStatusClasses[active]
            : outlineMode
              ? ' active-sibling'
              : ' inactive-node',
        confirmDelete
            ? 'node-border--delete'
            : confirmDisableEdit
              ? 'node-border--discard'
              : editing
                ? 'node-border--editing'
                : selected
                  ? 'node-border--selected'
                  : isSearchMatch
                    ? 'node-border--search-match'
                    : active === ActiveStatus.node
                      ? 'node-border--active'
                      : undefined,
    )}
    id={node}
    use:droppable
    on:mousemove={handleCardMouseMove}
    on:mouseleave={clearCreateEdge}
    on:click|capture={handleCardClickCapture}
    class:lineage-edge-create-right={createEdge === 'right'}
    class:lineage-edge-create-bottom={createEdge === 'bottom'}
>
    {#if style}
        <CardStyle {style} />
    {/if}
    {#if active === ActiveStatus.node && editing}
        <InlineEditor nodeId={node} {style} />
    {:else}
        <Draggable nodeId={node} {isInSidebar}>
            <Content nodeId={node} {isInSidebar} {active} />
        </Draggable>
    {/if}

    <CardButtons
        {editing}
        nodeId={node}
        {hasChildren}
        {isInSidebar}
        {collapsed}
        {active}
        {alwaysShowCardButtons}
        {outlineMode}
    />
    <TreeIndex
        activeStatus={active}
        nodeId={node}
        {section}
        {pinned}
    />
    <Bridges {active} {editing} {hasActiveChildren} {firstColumn} {style} />

    <!--    <div class="debug-node-id">{node}</div>-->
</div>

<style>
    :root {
        --node-width: 400px;
        --min-node-height: 100px;
    }

    .lineage-card {
        width: var(--node-width);
        height: fit-content;
        display: flex;
        position: relative;
        font-size: 16px;
        --scrollbar-thumb-bg: var(--color-base-30);
        --scrollbar-active-thumb-bg: var(--color-base-40);
    }

    .lineage-card:hover {
        z-index: 10;
    }

    .lineage-card::-webkit-scrollbar {
        display: initial;
    }

    /* .node-border--active,
    .node-border--discard,
    .node-border--delete,
    .node-border--selected,
    .node-border--search-match {
        & .node-style-container {
            border-left: 1px solid var(--background-active-node);
        }
    }*/

    /*  .node-border--editing {
        & .node-style-container {
            display: none;
        }
    }*/
    /* .debug-node-id {
        position: absolute;
        bottom: 0;
        right: 0;
        font-size: 12px;
        color: var(--text-on-accent);
        background-color: var(--color-accent);
    }*/
</style>
