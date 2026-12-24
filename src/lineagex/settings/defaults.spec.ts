import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from 'src/stores/settings/default-settings';

describe('LineageX defaults', () => {
    it('uses markdown outline lists as the default document format', () => {
        expect(DEFAULT_SETTINGS().general.defaultDocumentFormat).toBe(
            'outline',
        );
    });
});
