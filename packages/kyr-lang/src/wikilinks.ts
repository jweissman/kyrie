// A wikilink in told words (the owner, 2 December: `SONYA. So you want to visit [[the big city|Dun Rierdan, City of
// Seven Gates]]`): an encyclopedia link from within a scene's lines, narration or the book's own text. Written
// `[[label|Entry]]` (or `[[Entry]]`, its label its name), it is resolved when the text is compiled against the names of
// the encyclopedia's entries, and lowered to `[[label|id]]`, the entry's id; a target the encyclopedia does not hold
// fails the text at its line. A client draws the label as a link into the entry, or says the label alone.
// The encyclopedia's entries by name, lower-cased, each to its id.
export type WikiIndex = ReadonlyMap<string, string>;
export interface WikiSpan { text: string; link?: string }
export class Wikilinks {
  static readonly pattern = /\[\[([^\][|]+?)(?:\|([^\][]+?))?\]\]/g;
  static has(text: string): boolean { return text.includes('[['); }
  // The text with each link resolved to its entry's id, or an error naming the line and the target.
  static resolve(text: string, index: WikiIndex, where: string): string {
    return text.replace(this.pattern, (_m, label: string, target: string | undefined) => {
      const name = (target ?? label).trim(), id = index.get(name.toLowerCase());
      if (!id) {
        throw new Error(`${where}: [[${label}${target ? `|${target}` : ''}]]: the encyclopedia has no entry "${name}"`);
      }
      return `[[${label.trim()}|${id}]]`;
    });
  }
  // Every line of a text resolved, each error at its own line (a scene script's, file:line).
  static lines(text: string, index: WikiIndex | undefined, file: string): string {
    if (!this.has(text)) { return text; }
    return text.split('\n').map((line, i) => {
      if (!this.has(line)) { return line; }
      if (!index) { throw new Error(`${file}:${i + 1}: a wikilink, and no encyclopedia to resolve it against`); }
      return this.resolve(line, index, `${file}:${i + 1}`);
    }).join('\n');
  }
  // Its words and links, in order: each link its label and the id it leads to.
  static spans(text: string): WikiSpan[] {
    const out: WikiSpan[] = [];
    let at = 0;
    for (const m of text.matchAll(this.pattern)) {
      if (m.index > at) { out.push({ text: text.slice(at, m.index) }); }
      out.push({ text: m[1]!.trim(), link: (m[2] ?? m[1]!).trim() });
      at = m.index + m[0].length;
    }
    if (at < text.length || !out.length) { out.push({ text: text.slice(at) }); }
    return out;
  }
  // The words alone, each link its label: for a client that draws no links, and for whatever reads the prose.
  static plain(text: string): string {
    return this.has(text) ? text.replace(this.pattern, (_m, label: string) => label.trim()) : text;
  }
}
