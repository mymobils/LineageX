import { Modal, Notice } from 'obsidian';
import Lineage from 'src/main';
import { LineageView } from 'src/view/view';
import {
    buildCustomThemeCss,
    CustomThemeConfig,
    getCustomThemeConfigFromRaw,
    LINEAGE_CUSTOM_THEME_FIELDS,
    LINEAGE_THEMES,
    normalizeCustomThemeColor,
    normalizeThemePreset,
} from 'src/lineagex/themes/theme-config';

export const getCustomThemeConfig = (plugin: Lineage): CustomThemeConfig => {
    const raw = plugin?.settings?.getValue?.().view?.customTheme;
    return getCustomThemeConfigFromRaw(raw);
};

export const applyCustomThemeCss = (config: CustomThemeConfig) => {
    let styleEl = document.getElementById('lineage-custom-theme-vars');
    if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'lineage-custom-theme-vars';
        document.head.appendChild(styleEl);
    }
    styleEl.textContent = buildCustomThemeCss(config);
};

export const getThemePreset = (plugin: Lineage): string => {
    return normalizeThemePreset(
        plugin.settings.getValue().view.themePreset || 'default',
    );
};

export const applyThemePreset = (view: LineageView, preset: unknown) => {
    const value = normalizeThemePreset(preset);
    for (const theme of LINEAGE_THEMES) {
        view.containerEl.classList.toggle(
            'lineage-theme-' + theme.id,
            theme.id === value,
        );
    }
    applyCustomThemeCss(getCustomThemeConfig(view.plugin));
};

export class ThemePickerModal extends Modal {
    plugin: Lineage;
    constructor(plugin: Lineage) {
        super(plugin.app);
        this.plugin = plugin;
    }

    onOpen() {
        this.modalEl.addClass('lineage-theme-modal');
        this.setTitle('Тема оформления Lineage');
        this.render();
    }

    render() {
        this.contentEl.empty();
        const active = getThemePreset(this.plugin);
        const customConfig = getCustomThemeConfig(this.plugin);
        const list = this.contentEl.createDiv({ cls: 'lineage-theme-list' });
        for (const theme of LINEAGE_THEMES) {
            const option = list.createEl('button', {
                cls:
                    'lineage-theme-option' +
                    (theme.id === active ? ' is-selected' : ''),
            });
            option.type = 'button';
            const swatches = option.createDiv({
                cls: 'lineage-theme-swatches',
            });
            const swatchColors =
                theme.id === 'custom'
                    ? [
                          customConfig.containerBg,
                          customConfig.activeNodeBg,
                          customConfig.activeBranchBg,
                          customConfig.accentColor,
                      ]
                    : theme.swatches;
            for (const color of swatchColors) {
                const swatch = swatches.createDiv({
                    cls: 'lineage-theme-swatch',
                });
                swatch.style.backgroundColor = color;
            }
            const text = option.createDiv({ cls: 'lineage-theme-text' });
            text.createDiv({
                cls: 'lineage-theme-name',
                text: theme.name + (theme.id === active ? ' ✓' : ''),
            });
            text.createDiv({
                cls: 'lineage-theme-desc',
                text: theme.description,
            });
            option.addEventListener('click', () => {
                this.plugin.settings.dispatch({
                    type: 'settings/view/set-theme-preset',
                    payload: { preset: theme.id },
                });
                if (theme.id === 'custom') {
                    this.render();
                    new Notice(
                        'Тема Lineage: ' +
                            theme.name +
                            ' — настройте цвета ниже',
                    );
                } else {
                    this.close();
                    new Notice('Тема Lineage: ' + theme.name);
                }
            });
        }
        if (active === 'custom') this.renderCustomEditor(customConfig);
    }

    updateCustomTheme(key: keyof CustomThemeConfig, value: string | number) {
        this.plugin.settings.dispatch({
            type: 'settings/view/custom-theme/set',
            payload: { key, value },
        });
    }

    renderCustomEditor(config: CustomThemeConfig) {
        const section = this.contentEl.createDiv({
            cls: 'lineage-custom-theme-editor',
        });
        section.createDiv({
            cls: 'lineage-custom-theme-heading',
            text: 'Настройка своей темы',
        });
        section.createDiv({
            cls: 'lineage-custom-theme-hint',
            text: 'Изменения применяются сразу и сохраняются автоматически.',
        });
        for (const field of LINEAGE_CUSTOM_THEME_FIELDS) {
            const row = section.createDiv({ cls: 'lineage-custom-theme-row' });
            row.createEl('label', {
                cls: 'lineage-custom-theme-label',
                text: field.label,
            });
            const control = row.createDiv({
                cls: 'lineage-custom-theme-control',
            });
            if (field.type === 'range') {
                const range = control.createEl('input', {
                    cls: 'lineage-custom-theme-range',
                });
                range.type = 'range';
                range.min = String(field.min);
                range.max = String(field.max);
                range.step = String(field.step);
                range.value = String(config[field.key]);
                const value = control.createSpan({
                    cls: 'lineage-custom-theme-value',
                    text: config[field.key] + ' px',
                });
                range.addEventListener('input', () => {
                    value.textContent = range.value + ' px';
                    this.updateCustomTheme(field.key, Number(range.value));
                });
            } else {
                const picker = control.createEl('input', {
                    cls: 'lineage-custom-theme-color',
                });
                picker.type = 'color';
                picker.value = config[field.key] as string;
                const hex = control.createEl('input', {
                    cls: 'lineage-custom-theme-hex',
                });
                hex.type = 'text';
                hex.value = config[field.key] as string;
                picker.addEventListener('input', () => {
                    hex.value = picker.value;
                    this.updateCustomTheme(field.key, picker.value);
                });
                hex.addEventListener('change', () => {
                    const normalized = normalizeCustomThemeColor(
                        hex.value,
                        picker.value,
                    );
                    hex.value = normalized;
                    picker.value = normalized;
                    this.updateCustomTheme(field.key, normalized);
                });
            }
        }
        const actions = section.createDiv({
            cls: 'lineage-custom-theme-actions',
        });
        const resetBtn = actions.createEl('button', { text: 'Сбросить' });
        resetBtn.type = 'button';
        resetBtn.addEventListener('click', () => {
            this.plugin.settings.dispatch({
                type: 'settings/view/custom-theme/reset',
            });
            this.render();
            new Notice('Своя тема сброшена к значениям по умолчанию');
        });
        const doneBtn = actions.createEl('button', {
            cls: 'mod-cta',
            text: 'Готово',
        });
        doneBtn.type = 'button';
        doneBtn.addEventListener('click', () => this.close());
    }
}

export const openThemePickerModal = (plugin: Lineage) => {
    new ThemePickerModal(plugin).open();
};
