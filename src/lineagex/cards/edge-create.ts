export type CardCreateEdge = 'right' | 'bottom';

export const CARD_EDGE_CREATE_THRESHOLD = 10;

export const getCardCreateEdge = (
    rect: { right: number; bottom: number },
    clientX: number,
    clientY: number,
    threshold = CARD_EDGE_CREATE_THRESHOLD,
): CardCreateEdge | null => {
    const rightDistance = rect.right - clientX;
    const bottomDistance = rect.bottom - clientY;
    const nearRight =
        rightDistance >= 0 && rightDistance <= threshold;
    const nearBottom =
        bottomDistance >= 0 && bottomDistance <= threshold;
    if (!nearRight && !nearBottom) return null;
    if (nearRight && nearBottom) {
        return rightDistance < bottomDistance ? 'right' : 'bottom';
    }
    return nearRight ? 'right' : 'bottom';
};
