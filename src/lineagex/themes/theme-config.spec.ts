import { describe, expect, it } from 'vitest';
import {
    buildCustomThemeCss,
    LINEAGE_CUSTOM_THEME_DEFAULTS,
    normalizeCustomThemeColor,
    normalizeCustomThemeConfig,
    normalizeCustomThemeRadius,
    normalizeThemePreset,
} from 'src/lineagex/themes/theme-config';

describe('theme config', () => {
    it('normalizes hex colors and falls back on invalid values', () => {
        expect(normalizeCustomThemeColor(' #AABBCC ', '#000000')).toBe(
            '#aabbcc',
        );
        expect(normalizeCustomThemeColor('not-a-color', '#112233')).toBe(
            '#112233',
        );
        expect(normalizeCustomThemeColor(undefined, '#112233')).toBe(
            '#112233',
        );
    });

    it('clamps radius to 0..24 and rounds it', () => {
        expect(normalizeCustomThemeRadius(12.6, 10)).toBe(13);
        expect(normalizeCustomThemeRadius(-5, 10)).toBe(0);
        expect(normalizeCustomThemeRadius(100, 10)).toBe(24);
        expect(normalizeCustomThemeRadius('abc', 10)).toBe(10);
    });

    it('merges raw custom theme values with defaults', () => {
        expect(
            normalizeCustomThemeConfig({
                accentColor: '#FF0000',
                radius: 4,
                containerBg: 'bad',
            }),
        ).toEqual({
            ...LINEAGE_CUSTOM_THEME_DEFAULTS,
            accentColor: '#ff0000',
            radius: 4,
        });
    });

    it('builds custom theme css with the configured variables', () => {
        const css = buildCustomThemeCss({
            ...LINEAGE_CUSTOM_THEME_DEFAULTS,
            accentColor: '#123456',
            radius: 7,
        });
        expect(css).toContain('--lineage-accent: #123456;');
        expect(css).toContain('--lineage-theme-radius: 7px;');
    });

    it('falls back to the default preset for unknown ids', () => {
        expect(normalizeThemePreset('graphite')).toBe('graphite');
        expect(normalizeThemePreset('nope')).toBe('default');
        expect(normalizeThemePreset(undefined)).toBe('default');
    });
});
