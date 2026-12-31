import { ModuleParser } from 'kyr-lang';

export interface Line { at: number; text: string }
interface Hole { from: number; to: number; name: string; joined: boolean }
interface Read { to: number; said?: string }
export interface Wrong extends Line { unread?: true }

// One declaration of a template, its holes in it, read whatever they may stand for (see TemplateLint).
export class HoledDeclaration {
  static readonly head = 'Module t "t" {\n';
  // What a hole may stand for, the commonest first.
  private static readonly stands = ['zq', '7', '', '"zq"', 'zq(zq)', 'at zq', 'true', '1, 1', 'true and ', ' and true',
    'when true', 'zq zq', '7 minutes', ' Peaceable.', ' for zq', 'path', '{ }'];
  private readonly text: string;
  private readonly holes: Hole[];
  // The reading that went furthest, and how many more are tried before it is left unread.
  private best: Read;
  private left = 800;
  constructor(private readonly lines: readonly Line[]) {
    this.text = lines.map(l => l.text).join('\n');
    this.holes = HoledDeclaration.holes(this.text);
    this.best = this.read(new Map());
  }
  // Where it reads with nothing its holes may stand for: the line the best reading stops on, and why.
  wrong(): Wrong | undefined {
    const names = [...new Set(this.holes.filter(h => !h.joined).map(h => h.name))];
    if (!this.best.said || this.search(new Map(), names)) { return undefined; }
    if (this.left <= 0) {
      return { at: this.lines[0]!.at, text: 'not read: too much could stand for its holes', unread: true };
    }
    const at = this.text.slice(0, this.best.to).split('\n').length - 1;
    return { at: this.lines[at]!.at, text: HoledDeclaration.plain(this.best.said, this.text.slice(this.best.to)) };
  }
  // Each hole in turn, the commonest first: what does not read as far as the next one is no reading, whatever stands
  // for the rest.
  private search(chosen: ReadonlyMap<string, string>, rest: readonly string[]): boolean {
    const [hole, ...others] = rest;
    if (hole === undefined) { return false; }
    const next = others.reduce((at, n) => Math.min(at, this.holes.find(h => h.name === n && !h.joined)!.from),
      this.text.length);
    const tried = HoledDeclaration.stands.map(v => new Map(chosen).set(hole, v)).map(c => ({ c, ...this.read(c) }));
    this.left -= tried.length;
    for (const t of tried) { if (t.to > this.best.to) { this.best = t; } }
    return tried.some(t => !t.said) || tried.some(t => t.to >= next && this.left > 0 && this.search(t.c, others));
  }
  // One reading, a hole not chosen yet a name: how far into the declaration as written the grammar goes, and why no
  // further.
  private read(chosen: ReadonlyMap<string, string>): Read {
    const { text } = this, stood = this.holes.map(h => ({ ...h, as: h.joined ? 'zq' : chosen.get(h.name) ?? 'zq' }));
    const match = ModuleParser.grammar.match(`${HoledDeclaration.head}${HoledDeclaration.put(text, stood, h => h.as)}\n}`);
    if (!match.failed()) { return { to: text.length }; }
    let to = match.getRightmostFailurePosition() - HoledDeclaration.head.length;
    for (const h of stood) {
      if (h.from > to || (h.from === to && h.as)) { break; }
      to = Math.max(h.from, to + (h.to - h.from) - h.as.length);
    }
    return { to: Math.min(to, text.length),
      said: match.shortMessage?.replace(/^Line \d+, col \d+: /, '') ?? 'it does not read' };
  }
  // Why the grammar stops there, in fewer words where a whole list of declarations or clauses could have come.
  private static plain(said: string, rest: string): string {
    const next = /^\s*(\w+)/.exec(rest)?.[1];
    return (said.match(/"[A-Z]\w+"/g) ?? []).length < 8 ? said : next ? `nothing of Kyr's begins with "${next}" here`
      : 'a declaration ends before this';
  }
  // The holes outside a string, where they are.
  static holes(text: string): Hole[] {
    const holes: Hole[] = [];
    let quoted = false;
    for (const m of text.matchAll(/\\.|"|\/\/[^\n]*|\{!?[a-z]+\}/g)) {
      if (m[0] === '"') { quoted = !quoted; }
      if (quoted || m[0][0] !== '{') { continue; }
      const from = m.index, to = from + m[0].length;
      // One put in as it is ({!seen}) is a piece of Kyr, never part of the name beside it.
      holes.push({ from, to, name: m[0], joined: m[0][1] !== '!' && /\w/.test(`${text[from - 1] ?? ''}${text[to] ?? ''}`) });
    }
    return holes;
  }
  static put<T extends Hole>(text: string, holes: readonly T[], stand: (h: T) => string): string {
    let out = '', last = 0;
    for (const h of holes) { out += text.slice(last, h.from) + stand(h); last = h.to; }
    return out + text.slice(last);
  }
}
