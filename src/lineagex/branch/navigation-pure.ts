import { NodeId } from 'src/stores/document/document-state-type';

type GroupLike = { parentId: string; nodes: NodeId[] };
type ColumnLike = { groups: GroupLike[] };

export const findGroupByNodeId = (
    columns: ColumnLike[],
    nodeId: NodeId,
): GroupLike | undefined => {
    for (const column of columns) {
        for (const group of column.groups) {
            if (group.nodes.includes(nodeId)) return group;
        }
    }
    return undefined;
};

export const getAdjacentSiblingNode = (
    columns: ColumnLike[],
    activeNode: NodeId,
    direction: 'previous' | 'next',
): NodeId | null => {
    const group = findGroupByNodeId(columns, activeNode);
    if (!group) return null;
    const index = group.nodes.indexOf(activeNode);
    if (index === -1) return null;
    const targetIndex = index + (direction === 'next' ? 1 : -1);
    if (targetIndex < 0 || targetIndex >= group.nodes.length) return null;
    return group.nodes[targetIndex] ?? null;
};

export const getBranchRootId = (
    sortedParentNodes: NodeId[] | undefined,
    activeNode: NodeId,
): NodeId => {
    return sortedParentNodes?.[0] || activeNode;
};
