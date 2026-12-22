<script lang="ts">
    import { FilePen } from 'lucide-svelte';
    import { getView } from '../../context';
    import Button from '../../shared/button.svelte';
    import { lang } from 'src/lang/lang';
    import { openCardEditorModal } from 'src/lineagex/editor/card-page-view';

    const view = getView();
</script>

<div class="buttons-group">
    <Button
        label={lang.controls_edit_in_large_editor}
        tooltipPosition="bottom"
        on:click={() => openCardEditorModal(view)}
    >
        <FilePen class="svg-icon" size="16" />
    </Button>
</div>
