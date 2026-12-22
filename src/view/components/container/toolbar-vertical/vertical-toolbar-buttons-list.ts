import { LineageView } from 'src/view/view';
import { HiddenVerticalToolbarButtons } from 'src/stores/settings/derived/view-settings-store';
import { derived } from 'svelte/store';
import { ToolbarButton } from 'src/view/modals/vertical-toolbar-buttons/vertical-toolbar-buttons';
import { lang } from 'src/lang/lang';
import {
    FilePen,
    Focus,
    Keyboard,
    Palette,
    PanelRightInactive as PanelRight,
    Settings,
} from 'lucide-svelte';
import { CustomIcon, customIcons } from 'src/helpers/load-custom-icons';
import { VerticalToolbarActions } from 'src/view/components/container/toolbar-vertical/vertical-toolbar-actions';

export type ToolbarButtonsGroup = {
    id: string;
    buttons: {
        label: string;
        onClick: (e: MouseEvent) => void;
        icon: typeof PanelRight | CustomIcon;
        id: ToolbarButton;
    }[];
};

export const VerticalToolbarButtonsList = (view: LineageView) => {
    const hiddenControlsBarButtons = HiddenVerticalToolbarButtons(view.plugin);
    const h = new VerticalToolbarActions(view);

    return derived([hiddenControlsBarButtons], ([hiddenControlsBarButtons]) => {
        const set = new Set(hiddenControlsBarButtons);
        const buttons: ToolbarButtonsGroup[] = [
            {
                id: 'minimap',
                buttons: [
                    {
                        label: lang.controls_toggle_minimap,
                        onClick: h.toggleMinimap,
                        icon: PanelRight,
                        id: 'minimap',
                    },
                ],
            },
            {
                id: 'settings',
                buttons: [
                    {
                        label: lang.controls_settings,
                        onClick: h.toggleSettings,
                        icon: Settings,
                        id: 'settings',
                    },
                    {
                        label: lang.cmd_choose_theme,
                        onClick: h.toggleTheme,
                        icon: Palette,
                        id: 'theme-picker',
                    },
                    {
                        label: lang.controls_edit_in_large_editor,
                        onClick: h.toggleLargeEditor,
                        icon: FilePen,
                        id: 'large-editor',
                    },
                    {
                        label: lang.controls_hotkeys,
                        onClick: h.toggleHelp,
                        icon: Keyboard,
                        id: 'hotkeys',
                    },
                    {
                        label: lang.controls_rules,
                        onClick: h.toggleStyleRules,
                        icon: Palette,
                        id: 'style-rules',
                    },
                ],
            },
            {
                id: 'scroll',
                buttons: [
                    {
                        label: lang.controls_toggle_scrolling_mode_horizontal,
                        onClick: h.toggleScrollModeH,
                        icon: customIcons.alignH,
                        id: 'center-active-node-h',
                    },
                    {
                        label: lang.controls_toggle_scrolling_mode_vertical,
                        onClick: h.toggleScrollModeV,
                        icon: customIcons.alignV,
                        id: 'center-active-node-v',
                    },
                    {
                        label: lang.controls_single_column,
                        onClick: h.toggleOutlineMode,
                        icon: customIcons.outline,
                        id: 'outline-mode',
                    },
                    {
                        label: lang.controls_toggle_focus_mode,
                        onClick: h.toggleFocusMode,
                        icon: Focus,
                        id: 'focus-mode',
                    },
                ],
            },
        ];

        return buttons
            .map((group) => {
                return {
                    id: group.id,
                    buttons: group.buttons.filter((b) => !set.has(b.id)),
                };
            })
            .filter((g) => g.buttons.length > 0);
    });
};
