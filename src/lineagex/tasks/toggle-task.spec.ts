import { describe, expect, it } from 'vitest';
import { toggleTaskInContent } from 'src/lineagex/tasks/toggle-task';

describe('toggleTaskInContent', () => {
    it('toggles the first unchecked task to checked', () => {
        expect(toggleTaskInContent('- [ ] write draft')).toBe(
            '- [x] write draft',
        );
    });

    it('toggles checked tasks back to unchecked, preserving indentation and marker', () => {
        expect(toggleTaskInContent('  * [X] second task')).toBe(
            '  * [ ] second task',
        );
    });

    it('handles plain checkboxes without list markers', () => {
        expect(toggleTaskInContent('[ ] plain task')).toBe('[x] plain task');
    });

    it('only toggles the first task line', () => {
        expect(toggleTaskInContent('- [ ] first\n- [ ] second')).toBe(
            '- [x] first\n- [ ] second',
        );
    });

    it('returns null when no task exists', () => {
        expect(toggleTaskInContent('just text\nmore text')).toBeNull();
    });
});
