import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from 'src/stores/settings/default-settings';
import {
    applySingleClickToEdit,
    getCardEditTrigger,
    isSingleClickEditTrigger,
} from 'src/lineagex/settings/edit-mode';

describe('LineageX editing settings', () => {
    it('maps the stored flag to the single/double-click option', () => {
        expect(getCardEditTrigger(true)).toBe('single');
        expect(getCardEditTrigger(false)).toBe('double');
        expect(isSingleClickEditTrigger('single')).toBe(true);
        expect(isSingleClickEditTrigger('double')).toBe(false);
    });

    it('updates the single-click editing setting', () => {
        const settings = DEFAULT_SETTINGS();
        expect(settings.view.singleClickToEdit).toBe(true);

        applySingleClickToEdit(settings, false);
        expect(settings.view.singleClickToEdit).toBe(false);

        applySingleClickToEdit(settings, true);
        expect(settings.view.singleClickToEdit).toBe(true);
    });
});
