import { readFileSync } from 'node:fs';
import { CodeOutline, type Named } from './code-outline';

// The code read by name and not by the page (OR-14087): what a file holds, a line each, and one of them whole.
//   scripts/support outline <file>              each class, method and exported thing, a spec's cases, a module's Kyr
//   scripts/support show [<file>] <name>        one of them whole, with the comment over it: RoomUses.place, place, a
//                                               case by some words of its title. With no file, wherever it is
// More than a screen or two is cut, and says how to have the rest: --from <line>, or --all.

export class Code {
  private static readonly lines = 160;
  private static readonly letters = 12000;
  private static readonly roots = ['src', 'web', 'packages', 'scripts', 'test', 'data'];
  static outline(file: string, text = readFileSync(file, 'utf8')): Named[] {
    return /\.kyrt?$/.test(file) ? this.kyr(text) : CodeOutline.of(file, text);
  }
  // A module's declarations by their first words, and what each holds in braces.
  private static kyr(text: string): Named[] {
    const all = text.split('\n'), out: Named[] = [];
    all.forEach((line, i) => {
      const [, indent, kind, name] = /^( {0,2})([A-Z]\w+) ("[^"]+"|[\w{}]+)/.exec(line) ?? [];
      if (!kind || !name) { return; }
      let end = i, open = 0;
      for (; end < all.length; end++) {
        const bare = all[end]!.replace(/"(?:[^"\\]|\\.)*"/g, '').replace(/\/\/.*/, '');
        open += (bare.match(/\{/g)?.length ?? 0) - (bare.match(/\}/g)?.length ?? 0);
        if (open <= 0 && /[.}]\s*$/.test(bare)) { break; }
      }
      let over = i;
      while (over > 0 && /^\s*(?:\/\/|#)/.test(all[over - 1]!)) { over--; }
      out.push({ name: name.replace(/"/g, ''), said: line.trim().slice(0, 110), line: i + 1, over: over + 1,
        end: Math.min(end, all.length - 1) + 1, depth: indent!.length / 2 });
    });
    return out;
  }
  // Those a name asks for: by the whole of it, or a member's own; else by some words of it (a case by its title).
  static named(all: readonly Named[], asked: string): Named[] {
    const own = all.filter(n => this.whole(n, asked)), low = asked.toLowerCase();
    return own.length ? own : all.filter(n => n.name.toLowerCase().includes(low));
  }
  private static whole(n: Named, asked: string): boolean { return n.name === asked || n.name.endsWith(`.${asked}`); }
  static listed(all: readonly Named[]): string[] {
    return all.map(n => `${String(n.line).padStart(5)}${n.end > n.line ? `-${n.end}` : ''}`.padEnd(12)
      + `${'  '.repeat(n.depth)}${n.said}`);
  }
  // No more than a screen or two of it, and how to have the rest.
  static cut(lines: readonly string[], how: { from?: number; all?: boolean; first?: number } = {}): string[] {
    const first = how.first ?? 1, begin = Math.max(0, (how.from ?? first) - first), rest = lines.slice(begin);
    let n = 0, letters = 0;
    while (n < rest.length && (how.all || (n < this.lines && letters < this.letters))) {
      letters += rest[n++]!.length + 1;
    }
    return n === rest.length ? rest
      : [...rest.slice(0, n), `… ${rest.length - n} lines more: --from ${first + begin + n}, or --all`];
  }
  // The files that may declare a name, by a search of the lines that declare it: a type or a top name, a member, a
  // module's Kyr; where none does, those with a case that says it. Each is read after, and one that only looked so is
  // passed over.
  static files(asked: string): string[] {
    const [first, last] = [asked.split('.')[0]!, asked.slice(asked.lastIndexOf('.') + 1)].map(n => `\\Q${n}\\E`);
    const top = String.raw`\b(?:class|interface|function|type|enum|const) ${first}\b`;
    const own = this.lined(asked.includes('.') ? [top] : [top, String.raw`^ {0,2}[A-Z]\w+ "?${last}\b`,
      String.raw`^ +(?:(?:static|private|protected|readonly|async|override|get|set) )+${last}\b|^ +${last}[(<]`]);
    return own.length ? own : this.lined([String.raw`\b(?:it|test|describe)\b.*['"\x60].*${last}`]);
  }
  private static lined(patterns: string[]): string[] {
    const files = this.roots.flatMap(r => [`${r}/*.ts`, `${r}/*.tsx`, `${r}/*.kyr`]);
    const run = Bun.spawnSync(['git', 'grep', '-l', '-P', '--untracked', ...patterns.flatMap(p => ['-e', p]),
      '--', ...files]);
    return run.stdout.toString().split('\n').filter(Boolean);
  }
  static main(args: string[]): number {
    const at = args.indexOf('--from'), from = at < 0 ? undefined : Number(args.splice(at, 2)[1]);
    const all = args.includes('--all'), [word, ...rest] = args.filter(a => a !== '--all');
    const file = rest[0] && /\.(?:tsx?|kyrt?)$/.test(rest[0]) ? rest.shift() : undefined, asked = rest.join(' ');
    if ((word === 'outline' ? !file : word !== 'show' || !asked)) {
      console.error('scripts/support outline <file>, or scripts/support show [<file>] <name>'); return 2;
    }
    if (word === 'outline') {
      console.log(this.cut(this.listed(this.outline(file!)), { from, all }).join('\n')); return 0;
    }
    const found = (file ? [file] : this.files(asked))
      .flatMap(f => this.named(this.outline(f), asked).map(n => ({ f, n })));
    const whole = found.filter(({ n }) => this.whole(n, asked)), those = whole.length ? whole : found;
    if (!those.length) { console.error(`${asked}: not declared in ${file ?? this.roots.join(', ')}`); return 1; }
    if (those.length > 1) {
      console.log(this.cut(those.map(({ f, n }) => `${f}:${n.line}  ${n.said}`), { from, all }).join('\n')); return 0;
    }
    const { f, n } = those[0]!, lines = readFileSync(f, 'utf8').split('\n').slice(n.over - 1, n.end);
    console.log([`${f}:${n.line}-${n.end}`, ...this.cut(lines, { from, all, first: n.over })].join('\n'));
    return 0;
  }
}
if (import.meta.main) { process.exit(Code.main(process.argv.slice(2))); }
