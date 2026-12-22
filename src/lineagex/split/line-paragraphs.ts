import { TreeNode } from 'src/lib/data-conversion/x-to-json/columns-to-json';
import { jsonToHtmlComment } from 'src/lib/data-conversion/json-to-x/json-to-html-comment';

export const splitByLineParagraphs = (text: string): string[] => {
    const codeBlockRegex = /```[\s\S]*?```/g;
    const codeBlocks: string[] = [];
    const textWithPlaceholders = text.replace(codeBlockRegex, (match) => {
        codeBlocks.push(match);
        return `__CODE_BLOCK_${codeBlocks.length - 1}__`;
    });
    return textWithPlaceholders
        .split(/\n+/)
        .map((paragraph) => {
            return paragraph
                .trim()
                .replace(
                    /__CODE_BLOCK_(\d+)__/g,
                    (_, index) => codeBlocks[+index],
                );
        })
        .filter((paragraph) => paragraph.length > 0);
};

export const lineParagraphsToHtmlComment = (input: string) => {
    const paragraphs = splitByLineParagraphs(input);
    if (paragraphs.length <= 1) return input;
    const tree = paragraphs.map((p) => ({
        content: p,
        children: [],
    })) satisfies TreeNode[];
    return jsonToHtmlComment(tree);
};

export const hasNLineParagraphs = (text: string, n = 2) =>
    splitByLineParagraphs(text).length >= n;
