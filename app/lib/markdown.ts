/** Turns markdown into readable plain text, leaving code exactly as written. */
export function stripMarkdown(md: string): string {
  const code: string[] = []
  const stash = (text: string) => `\u0000${code.push(text) - 1}\u0000`

  return md
    .replace(/^[ \t]*(`{3,})[^\n]*\n([\s\S]*?)(?:\n?^[ \t]*\1`*[ \t]*$|$(?![\s\S]))/gm, (_m, _fence, body: string) =>
      stash(body.replace(/\n$/, ''))
    )
    .replace(/`([^`\n]+)`/g, (_m, body: string) => stash(body))
    .replace(/^#{1,6}[ \t]+(.+)$/gm, '$1')
    .replace(/^([ \t]*)[-*+][ \t]+/gm, '$1• ')
    .replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, '$1')
    .replace(/\*(?=\S)(.+?)(?<=\S)\*/g, '$1')
    .replace(/~~(.+?)~~/g, '$1')
    .replace(/\[(.+?)\]\(.+?\)/g, '$1')
    .replace(/^[ \t]*>[ \t]?/gm, '')
    // Table divider rows and horizontal rules
    .replace(/^[ \t]*\|?[ \t]*:?-{2,}[-|: \t]*(?:\n|$)/gm, '')
    .replace(/^[ \t]*\|(.+)\|[ \t]*$/gm, (_m, row: string) =>
      row
        .split('|')
        .map((cell) => cell.trim())
        .join(' | ')
    )
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .replace(/\u0000(\d+)\u0000/g, (_m, i: string) => code[Number(i)])
}
