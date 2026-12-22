import { describe, expect, it } from 'vitest';
import {
    hasNLineParagraphs,
    lineParagraphsToHtmlComment,
    splitByLineParagraphs,
} from 'src/lineagex/split/line-paragraphs';

describe('line paragraphs split mode', () => {
    it('splits content by lines and drops empty lines', () => {
        expect(splitByLineParagraphs('first\n\nsecond\n third ')).toEqual([
            'first',
            'second',
            'third',
        ]);
    });

    it('keeps fenced code blocks intact as a single paragraph', () => {
        const input = 'before\n```ts\nconst a = 1;\nconst b = 2;\n```\nafter';
        expect(splitByLineParagraphs(input)).toEqual([
            'before',
            '```ts\nconst a = 1;\nconst b = 2;\n```',
            'after',
        ]);
    });

    it('returns original input when there is nothing to split', () => {
        expect(lineParagraphsToHtmlComment('single line')).toBe('single line');
    });

    it('detects at least two line paragraphs', () => {
        expect(hasNLineParagraphs('one\ntwo')).toBe(true);
        expect(hasNLineParagraphs('one')).toBe(false);
    });
});
