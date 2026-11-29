// Kyr written in its one layout (`kyr fmt`; the product's tools: doc/design/direction-2026-11-28-kyr-product.md): what
// a module says is never touched, only where its lines stand. Each line is indented two spaces for each brace it
// stands within, and two more where it goes on with a declaration: the line before left it unfinished (a condition
// carried over), or its author set it in and it begins with no capital, as a declaration and a change do (a
// Promise's broken after its kept); a line that begins by closing a brace stands with what it closes. Comments keep
// their words and take the indent of the line they stand before. Space at a line's end goes; two or more blank lines
// are one, none stands before a closing brace, and none begins or ends the text, which ends in one line's end.
// Strings hold no line's end in Kyr, so a line's braces are counted outside its strings and its comment. The
// formatted text reads as the same module (test/small/kyr-format; scripts/kyr-format.ts over the whole corpus) and
// is its own format.
export class KyrFormat {
  static readonly indent = '  ';
  static text(text: string): string {
    const out: string[] = [];
    let depth = 0, open = false;
    for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
      const line = raw.trim();
      if (!line) { if (out.length && out.at(-1) !== '') { out.push(''); } continue; }
      const { opens, closes, leading, code, ends } = this.read(line);
      const base = Math.max(0, depth - leading), deeper = raw.length - raw.trimStart().length > base * 2;
      const at = base + (!leading && (open || deeper && !/^[A-Z]/.test(line)) ? 1 : 0);
      if (leading && out.at(-1) === '') { out.pop(); }
      out.push(`${this.indent.repeat(at)}${line}`);
      depth = Math.max(0, depth + opens - closes);
      if (code) { open = !ends; }
    }
    while (out.at(-1) === '') { out.pop(); }
    return out.length ? `${out.join('\n')}\n` : '';
  }
  // A line's braces outside its strings and comment: how many it opens and closes, how many it begins by closing,
  // whether it has code, and whether that code ends a statement (a stop, or a brace).
  private static read(line: string): { opens: number; closes: number; leading: number; code: boolean; ends: boolean } {
    let opens = 0, closes = 0, leading = 0, quoted = false, last = '', lead = true;
    for (let i = 0; i < line.length; i++) {
      const c = line[i]!;
      if (quoted) { if (c === '\\') { i++; } else if (c === '"') { quoted = false; } last = '"'; continue; }
      if (c === '/' && line[i + 1] === '/') { break; }
      if (c === '"') { quoted = true; lead = false; continue; }
      if (/\s/.test(c)) { continue; }
      if (c === '{') { opens++; } else if (c === '}') { if (lead) { leading++; } closes++; }
      if (c !== '}') { lead = false; }
      last = c;
    }
    return { opens, closes, leading, code: last !== '', ends: last === '.' || last === '{' || last === '}' };
  }
}
