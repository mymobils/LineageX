export type CustomThemeConfig = {
    containerBg: string;
    activeNodeBg: string;
    activeBranchBg: string;
    activeNodeText: string;
    activeBranchText: string;
    accentColor: string;
    radius: number;
};

export type CustomThemeField = {
    key: keyof CustomThemeConfig;
    label: string;
    type: 'color' | 'range';
    min?: number;
    max?: number;
    step?: number;
};

export const LINEAGE_CUSTOM_THEME_DEFAULTS: CustomThemeConfig = {
    containerBg: '#1b1b1d',
    activeNodeBg: '#2a2b2f',
    activeBranchBg: '#393a40',
    activeNodeText: '#ececef',
    activeBranchText: '#e8e8ea',
    accentColor: '#8ab4f8',
    radius: 10,
};

export const LINEAGE_CUSTOM_THEME_FIELDS: CustomThemeField[] = [
    { key: 'containerBg', label: 'Фон холста', type: 'color' },
    { key: 'activeNodeBg', label: 'Фон активной цепочки', type: 'color' },
    { key: 'activeBranchBg', label: 'Фон соседних карточек', type: 'color' },
    { key: 'activeNodeText', label: 'Текст активной цепочки', type: 'color' },
    { key: 'activeBranchText', label: 'Текст соседних карточек', type: 'color' },
    { key: 'accentColor', label: 'Акцент', type: 'color' },
    {
        key: 'radius',
        label: 'Скругление карточек',
        type: 'range',
        min: 0,
        max: 24,
        step: 1,
    },
];

export const normalizeCustomThemeColor = (
    value: unknown,
    fallback: string,
): string => {
    if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
        return value.trim().toLowerCase();
    }
    return fallback;
};

export const normalizeCustomThemeRadius = (
    value: unknown,
    fallback: number,
): number => {
    const num = typeof value === 'number' ? value : parseInt(String(value), 10);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(0, Math.min(24, Math.round(num)));
};

export const normalizeCustomThemeConfig = (
    raw: Partial<Record<keyof CustomThemeConfig, unknown>> | undefined,
): CustomThemeConfig => {
    const d = LINEAGE_CUSTOM_THEME_DEFAULTS;
    const value = raw ?? {};
    return {
        containerBg: normalizeCustomThemeColor(value.containerBg, d.containerBg),
        activeNodeBg: normalizeCustomThemeColor(value.activeNodeBg, d.activeNodeBg),
        activeBranchBg: normalizeCustomThemeColor(
            value.activeBranchBg,
            d.activeBranchBg,
        ),
        activeNodeText: normalizeCustomThemeColor(
            value.activeNodeText,
            d.activeNodeText,
        ),
        activeBranchText: normalizeCustomThemeColor(
            value.activeBranchText,
            d.activeBranchText,
        ),
        accentColor: normalizeCustomThemeColor(value.accentColor, d.accentColor),
        radius: normalizeCustomThemeRadius(value.radius, d.radius),
    };
};

export const buildCustomThemeCss = (config: CustomThemeConfig) => `body .lineage-theme-custom .lineage-view {
  --background-container: ${config.containerBg};
  --background-active-node: ${config.activeNodeBg};
  --background-active-parent: ${config.activeBranchBg};
  --color-active-parent: ${config.activeBranchText};
  --text-normal: ${config.activeNodeText};
  --background-primary: ${config.activeNodeBg};
  --background-secondary: ${config.containerBg};
  --background-modifier-border: color-mix(in srgb, ${config.activeBranchText} 28%, transparent);
  --text-muted: color-mix(in srgb, ${config.activeBranchText} 72%, transparent);
  --text-faint: color-mix(in srgb, ${config.activeBranchText} 50%, transparent);
  --lineage-accent: ${config.accentColor};
  --lineage-accent-faint: color-mix(in srgb, ${config.accentColor} 65%, transparent);
  --lineage-color-selection: ${config.accentColor};
  --lineage-color-selection-faint: color-mix(in srgb, ${config.accentColor} 65%, transparent);
  --link-color: ${config.accentColor};
  --link-color-hover: color-mix(in srgb, ${config.accentColor} 80%, white);
  --lineage-theme-radius: ${config.radius}px;
  --lineage-theme-shadow: 0 8px 24px rgba(0, 0, 0, 0.24);
  background-image: none;
}
`;

export type ThemePreset = {
    id: string;
    name: string;
    description: string;
    swatches: string[];
};

export const LINEAGE_THEMES: ThemePreset[] = [
    {
        id: 'default',
        name: 'По умолчанию',
        description:
            'Стандартное оформление Lineage с вашими текущими настройками.',
        swatches: ['#292929', '#545454', '#55b1ae'],
    },
    {
        id: 'gingko',
        name: 'Gingko',
        description:
            'Синий холст, белая активная карточка и голубая ветка — визуальный стиль Gingko Writer.',
        swatches: ['#2f8cc0', '#5aa7d6', '#f7f7f5', '#8bc34a'],
    },
    {
        id: 'graphite',
        name: 'Графит',
        description:
            'Спокойная тёмно-серая тема с мягкими карточками и синим акцентом.',
        swatches: ['#1c1c1e', '#2a2b2f', '#8ab4f8'],
    },
    {
        id: 'nord',
        name: 'Nord',
        description: 'Холодная сине-серая палитра для длинных сессий.',
        swatches: ['#242933', '#3b4252', '#88c0d0'],
    },
    {
        id: 'paper',
        name: 'Бумага',
        description:
            'Тёплая светлая тема с шрифтом с засечками — как листы бумаги.',
        swatches: ['#d9cdbb', '#fbf5e8', '#9c5a2e'],
    },
    {
        id: 'sage',
        name: 'Шалфей',
        description:
            'Мягкая тёмно-зелёная тема с более скруглёнными карточками.',
        swatches: ['#1c2620', '#283a30', '#86c9a5'],
    },
    {
        id: 'contrast',
        name: 'Контраст',
        description:
            'Максимально контрастная тёмная тема с ярким жёлтым акцентом.',
        swatches: ['#0d0d0d', '#1f1f1f', '#ffd166'],
    },
    {
        id: 'custom',
        name: 'Своя тема',
        description:
            'Настраиваемые цвета холста, активной цепочки, соседних карточек и акцента.',
        swatches: ['#1b1b1d', '#2a2b2f', '#393a40', '#8ab4f8'],
    },
];

export const normalizeThemePreset = (value: unknown): string => {
    return typeof value === 'string' &&
        LINEAGE_THEMES.some((theme) => theme.id === value)
        ? value
        : 'default';
};

export const getCustomThemeConfigFromRaw = (
    raw: Partial<Record<keyof CustomThemeConfig, unknown>> | undefined,
): CustomThemeConfig => normalizeCustomThemeConfig(raw);
