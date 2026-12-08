// A module's Kyr cut into its declarations, as written (scripts/scene-raise.ts): each begins on a line indented once
// with its keyword, and runs to the next; the comments before one are its own. Each is read, where its shape is one a
// scene page writes, into its parts; any other is kept whole, as Kyr.
export interface Declaration { keyword: string; text: string; comments: string[]; done?: boolean }
const S = String.raw`"(?:[^"\\]|\\.)*"`;
export class KyrDeclarations {
  static readonly string = S;
  static split(text: string): { title: string; id: string; declarations: Declaration[] } {
    const lines = text.split('\n'), head = /^Module (\w+) ("(?:[^"\\]|\\.)*") \{/.exec(lines[0] ?? '');
    if (!head) { throw new Error(`not one module: ${lines[0]}`); }
    const out: Declaration[] = [];
    let comments: string[] = [];
    for (const line of lines.slice(1)) {
      const open = out.length > 0 && !out.at(-1)!.done;
      if (/^ {2}\/\//.test(line) || !line.trim() || /^\}\s*$/.test(line)) {
        if (out.length) { out.at(-1)!.done = true; }
        if (line.trim().startsWith('//')) { comments.push(line.trim().replace(/^\/\/\s?/, '')); }
        continue;
      }
      // A declaration begins indented once; or deeper, where the one before it closed its last brace (a Person
      // written under a Rule it follows: gosses-company act2).
      if (/^ {2}[A-Z]/.test(line) || !open || (/^\s+[A-Z]/.test(line) && this.closed(out.at(-1)!.text))) {
        if (out.length) { out.at(-1)!.done = true; }
        out.push({ keyword: /^\s*(\w+)/.exec(line)![1]!, text: line, comments }); comments = [];
        continue;
      }
      out.at(-1)!.text += `\n${line}`;
    }
    return { id: head[1]!, title: JSON.parse(head[2]!) as string, declarations: out };
  }
  // Whether a text opened a brace and closed every one it opened, its strings aside.
  static closed(text: string): boolean {
    let depth = 0, opened = false;
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '"') { i = this.closing(text, i); } else if (text[i] === '{') { depth++; opened = true; }
      else if (text[i] === '}') { depth--; }
    }
    return opened && depth === 0;
  }
  // A declaration's text on one line, its strings untouched.
  static flat(text: string): string {
    let out = '';
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '"') { const end = this.closing(text, i); out += text.slice(i, end + 1); i = end; continue; }
      out += /\s/.test(text[i]!) ? (out.endsWith(' ') ? '' : ' ') : text[i];
    }
    return out.trim();
  }
  static closing(text: string, i: number): number {
    for (i++; i < text.length && text[i] !== '"'; i++) { if (text[i] === '\\') { i++; } }
    return i;
  }
  // A body cut into its sentences: each ends at a full stop outside strings, parentheses and braces, or at a brace
  // closing a block.
  static sentences(text: string): string[] {
    const out: string[] = [];
    let depth = 0, from = 0;
    for (let i = 0; i < text.length; i++) {
      const c = text[i]!;
      if (c === '"') { i = this.closing(text, i); continue; }
      if (c === '(' || c === '{') { depth++; } else if (c === ')' || c === '}') { depth--; }
      if ((c === '.' && depth === 0 && !/\d/.test(text[i + 1] ?? '')) || (c === '}' && depth === 0)) {
        out.push(text.slice(from, i + 1).trim()); from = i + 1;
      }
    }
    if (text.slice(from).trim()) { out.push(text.slice(from).trim()); }
    return out.filter(Boolean);
  }
  // A condition cut at its top-level `and`s.
  static conjuncts(text: string): string[] {
    const out: string[] = [];
    let depth = 0, from = 0;
    for (let i = 0; i < text.length; i++) {
      const c = text[i]!;
      if (c === '(') { depth++; } else if (c === ')') { depth--; }
      if (depth === 0 && text.startsWith(' and ', i)) { out.push(text.slice(from, i).trim()); from = i + 5; i += 4; }
    }
    out.push(text.slice(from).trim());
    return out;
  }
  // A declaration's head: its text to the first brace outside its strings (`says "… {?i} …" teaches x {`).
  static head(text: string): string {
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '"') { i = this.closing(text, i); } else if (text[i] === '{') { return text.slice(0, i); }
    }
    return text;
  }
  static unquote(s: string): string { return JSON.parse(s) as string; }
  static readonly topic = new RegExp(String.raw`^Topic (\w+) with (\w+) (${S}) when ([^{]+?)( once(?: only)?)? \{ ?Says (${S})\. ?(?:On discuss \{(.*?)\})? ?\}$`);
  static readonly action = new RegExp(String.raw`^Action (\w+)\(actor: group(?:, site: place)?\) (${S}) \{(.*)\}$`);
  static readonly rule = new RegExp(String.raw`^Rule (\w+)( heard (?:within|at) \w+)? when ((?:${S}|[^{"])+?)( once)?(?: says (${S}))? \{(.*)\}$`);
  static readonly observe = new RegExp(String.raw`^Observe (\w+) at (\w+)( as \w+)?( by \w+)? when (.+?) (${S})\.$`);
  static readonly thing = new RegExp(String.raw`^Thing (\w+) (${S}) ([^{"]+?) \{(.*)\}$`);
  static readonly person = new RegExp(String.raw`^Person (\w+) (${S}) (at \w+|nowhere) \{(.*)\}$`);
  static readonly ending = new RegExp(String.raw`^(Ending|Chapter) (\w+) (${S}) when (.+?) (${S})\.$`);
}
