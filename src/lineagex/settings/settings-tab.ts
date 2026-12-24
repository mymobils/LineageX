import { App, PluginSettingTab, Setting } from 'obsidian';
import type Lineage from 'src/main';
import { lang } from 'src/lang/lang';
import type {
    LineageDocumentFormat,
    LinkPaneType,
} from 'src/stores/settings/settings-type';
import {
    getCardEditTrigger,
    isSingleClickEditTrigger,
    type CardEditTrigger,
} from 'src/lineagex/settings/edit-mode';

export class LineageSettingsTab extends PluginSettingTab {
    private readonly plugin: Lineage;

    constructor(app: App, plugin: Lineage) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const { containerEl } = this;
        const settingsStore = this.plugin.settings;
        containerEl.empty();
        containerEl.createEl('h2', { text: lang.settings_tab_title });

        new Setting(containerEl)
            .setName(lang.settings_section_editing)
            .setHeading();

        new Setting(containerEl)
            .setName(lang.settings_general_edit_card_on)
            .setDesc(lang.settings_general_edit_card_on_desc)
            .addDropdown((dropdown) => {
                dropdown
                    .addOptions({
                        single: lang.settings_general_edit_card_single_click,
                        double: lang.settings_general_edit_card_double_click,
                    })
                    .setValue(
                        getCardEditTrigger(
                            settingsStore.getValue().view.singleClickToEdit,
                        ),
                    )
                    .onChange((value) => {
                        settingsStore.dispatch({
                            type: 'settings/view/set-single-click-to-edit',
                            payload: {
                                enabled: isSingleClickEditTrigger(
                                    value as CardEditTrigger,
                                ),
                            },
                        });
                    });
            });

        new Setting(containerEl)
            .setName(lang.settings_general_maintain_edit_mode)
            .setDesc(lang.settings_general_maintain_edit_mode_desc)
            .addToggle((toggle) => {
                toggle
                    .setValue(
                        settingsStore.getValue().view.maintainEditMode,
                    )
                    .onChange((maintain) => {
                        settingsStore.dispatch({
                            type: 'settings/view/set-maintain-edit-mode',
                            payload: { maintain },
                        });
                    });
            });

        new Setting(containerEl)
            .setName(lang.settings_always_show_card_buttons)
            .setDesc(lang.settings_always_show_card_buttons_desc)
            .addToggle((toggle) => {
                toggle
                    .setValue(
                        settingsStore.getValue().view.alwaysShowCardButtons,
                    )
                    .onChange((show) => {
                        settingsStore.dispatch({
                            type: 'settings/view/set-always-show-card-buttons',
                            payload: { show },
                        });
                    });
            });

        new Setting(containerEl)
            .setName(lang.settings_section_documents)
            .setHeading();

        new Setting(containerEl)
            .setName(lang.settings_general_default_format)
            .addDropdown((dropdown) => {
                dropdown
                    .addOptions({
                        outline: lang.settings_format_outline,
                        'html-element': lang.settings_format_html_elements,
                        sections: lang.settings_format_html_comments,
                    } satisfies Record<LineageDocumentFormat, string>)
                    .setValue(
                        settingsStore.getValue().general.defaultDocumentFormat,
                    )
                    .onChange((value) => {
                        settingsStore.dispatch({
                            type: 'settings/general/set-default-document-format',
                            payload: {
                                format: value as LineageDocumentFormat,
                            },
                        });
                    });
            });

        new Setting(containerEl)
            .setName(lang.settings_general_link_behavior)
            .addDropdown((dropdown) => {
                dropdown
                    .addOptions({
                        tab: lang.settings_general_link_tab,
                        split: lang.settings_general_link_split,
                    } satisfies Record<LinkPaneType, string>)
                    .setValue(
                        settingsStore.getValue().general.linkPaneType,
                    )
                    .onChange((value) => {
                        settingsStore.dispatch({
                            type: 'settings/general/set-link-pane-type',
                            payload: {
                                position: value as LinkPaneType,
                            },
                        });
                    });
            });

        new Setting(containerEl)
            .setName(lang.settings_section_view)
            .setHeading();

        new Setting(containerEl)
            .setName(lang.settings_view_outline_mode)
            .addToggle((toggle) => {
                toggle
                    .setValue(settingsStore.getValue().view.outlineMode)
                    .onChange(() => {
                        settingsStore.dispatch({
                            type: 'settings/view/modes/toggle-outline-mode',
                        });
                    });
            });

        new Setting(containerEl)
            .setName(lang.settings_view_focus_mode)
            .addToggle((toggle) => {
                toggle
                    .setValue(settingsStore.getValue().view.focusMode)
                    .onChange(() => {
                        settingsStore.dispatch({
                            type: 'settings/view/toggle-focus-mode',
                        });
                    });
            });
    }
}
