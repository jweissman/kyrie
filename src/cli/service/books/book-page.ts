// The setting of a narrator's book: plain Markdown, short, each part under its heading and none without a word in it.
export class BookPage {
  static set(title: string, about: string, parts: readonly (readonly [string, readonly string[]])[]): string {
    return [`# ${title}`, about, ...parts.filter(([, lines]) => lines.length)
      .map(([head, lines]) => `## ${head}\n${lines.join('\n')}`)].join('\n\n');
  }
  static list(words: readonly string[], and = 'and'): string {
    return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} ${and} ${words.at(-1)}`;
  }
  static a(word: string): string { return `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`; }
  static upper(text: string): string { return text.charAt(0).toUpperCase() + text.slice(1); }
}
