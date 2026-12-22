import { LineageView } from 'src/view/view';

export const applyObsidianEditorDefaults = (view: LineageView) => {
    const bodyStyle = getComputedStyle(document.body);
    const containerStyle = getComputedStyle(view.containerEl);
    const map: Record<string, string> = {
        '--lineage-editor-font-size': '--font-text-size',
        '--lineage-editor-font': '--font-text',
        '--lineage-editor-line-height': '--line-height-normal',
        '--lineage-editor-h1-size': '--h1-size',
        '--lineage-editor-h2-size': '--h2-size',
        '--lineage-editor-h3-size': '--h3-size',
        '--lineage-editor-h4-size': '--h4-size',
        '--lineage-editor-h5-size': '--h5-size',
        '--lineage-editor-h6-size': '--h6-size',
    };
    for (const [target, source] of Object.entries(map)) {
        const value = (
            containerStyle.getPropertyValue(source) ||
            bodyStyle.getPropertyValue(source)
        ).trim();
        if (value) view.containerEl.style.setProperty(target, value);
        else view.containerEl.style.removeProperty(target);
    }
};
