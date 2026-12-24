import type { Settings } from 'src/stores/settings/settings-type';

export type CardEditTrigger = 'single' | 'double';

export const getCardEditTrigger = (
    singleClickToEdit: boolean,
): CardEditTrigger => (singleClickToEdit ? 'single' : 'double');

export const isSingleClickEditTrigger = (trigger: CardEditTrigger) =>
    trigger === 'single';

export const applySingleClickToEdit = (
    settings: Settings,
    enabled: boolean,
) => {
    settings.view.singleClickToEdit = enabled;
};
