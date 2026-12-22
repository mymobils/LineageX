export const toggleTaskInContent = (content: string): string | null => {
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];
        if (/^\s*(?:[-*+]\s*)?\[[ xX]\]/.test(line)) {
            lines[i] = line.replace(
                /^(\s*(?:[-*+]\s*)?\[)([ xX])(\])/,
                (_, before: string, mark: string, after: string) =>
                    before + (mark.toLowerCase() === 'x' ? ' ' : 'x') + after,
            );
            return lines.join('\n');
        }
    }
    return null;
};
