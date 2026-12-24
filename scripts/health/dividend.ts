import { execSync } from 'node:child_process';

// The creative dividend (OR-9516; the owner, 21 December, asks/2026-12-16-expressivity-authorability.md, principle 3
// and section 9): of the commits that change creative material, the share that touch no native code, trended by week
// and read by the kind of material. Developing Westernesse should come to mean authoring it, so the share should rise
// as the platform matures. Reported, never a gate.
// - creative: a file under data/ (its rules, catalogs, scenes, templates, adventures and their .kyr specs), not a
//   README or NOTES; a .kyr, .kyrt or .scene outside data/ is a test's fixture or the language's example, not material;
// - native: a file of src/, packages/*/src/ or web/ (the engine and the page);
// - data alone: a creative commit that is not native. A commit that adds a scene and the machinery it needs is native;
//   one that only fills a table, or a table and its spec, is data alone.
//   bun scripts/planning-instruments.ts dividend [--weeks=N]
export interface Touched { creative: boolean; native: boolean; kinds: string[] }
export interface Commit extends Touched { sha: string; day: string }
export interface Week { week: string; creative: number; alone: number }
export class CreativeDividend {
  // The kind of a creative file, by the first pattern it meets.
  static readonly kinds: readonly [string, RegExp][] = [
    ['scene', /\.scene$/],
    ['spell', /(^|\/)abilities\.json$|spells/],
    ['creature', /monsters|animals|bestiary|creature/],
    ['item', /^data\/catalog\/items\/|item-variations|materials|plants|devices/],
    ['situation', /^data\/(situations|goings-on)\//],
    ['generation', /^data\/generation\/|\.kyrt$/],
    ['rules', /^data\/rules\//],
    ['adventure', /^data\/(adventures|openings|scenarios)\//],
    ['catalog', /^data\/catalog\//],
    ['world', /^data\//]];
  static creative(file: string): boolean {
    return file.startsWith('data/') && !/(^|\/)(README|NOTES|friction)\.md$/.test(file);
  }
  static native(file: string): boolean { return /^(src|web)\/|^packages\/[^/]+\/src\//.test(file); }
  static kind(file: string): string { return this.kinds.find(([, p]) => p.test(file))![0]; }
  static touched(files: readonly string[]): Touched {
    const made = files.filter(f => this.creative(f));
    return { creative: made.length > 0, native: files.some(f => this.native(f)),
      kinds: [...new Set(made.map(f => this.kind(f)))].sort() };
  }
  // The commits of `git log --format=@@%h%x09%cd --date=short --name-only`, each with what it touched.
  static parse(log: string): Commit[] {
    return log.split('@@').filter(b => b.trim()).map(block => {
      const [head, ...files] = block.split('\n').map(l => l.trim()).filter(Boolean);
      const [sha, day] = head!.split('\t');
      return { sha: sha!, day: day!, ...this.touched(files) };
    });
  }
  // The Monday of a day's week.
  static week(day: string): string {
    const d = new Date(`${day}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
    return d.toISOString().slice(0, 10);
  }
  // Each week's creative commits and those of them data alone, oldest first.
  static weeks(commits: readonly Commit[]): Week[] {
    const by = new Map<string, Week>();
    for (const c of commits.filter(x => x.creative)) {
      const w = this.week(c.day), at = by.get(w) ?? { week: w, creative: 0, alone: 0 };
      at.creative++; if (!c.native) { at.alone++; }
      by.set(w, at);
    }
    return [...by.values()].sort((a, b) => a.week.localeCompare(b.week));
  }
  // Each kind's creative commits and those data alone (a commit counted under every kind it touched).
  static byKind(commits: readonly Commit[]): [string, { creative: number; alone: number }][] {
    const by = new Map<string, { creative: number; alone: number }>();
    for (const c of commits.filter(x => x.creative)) {
      for (const k of c.kinds) {
        const at = by.get(k) ?? { creative: 0, alone: 0 };
        at.creative++; if (!c.native) { at.alone++; }
        by.set(k, at);
      }
    }
    return [...by].sort((a, b) => b[1].creative - a[1].creative);
  }
  static share(n: number, of: number): string { return of ? `${Math.round(100 * n / of)}%` : '-'; }
  static lines(commits: readonly Commit[], weeks = 4): string[] {
    const all = this.weeks(commits), shown = all.slice(-weeks), since = shown[0]?.week ?? '';
    const recent = commits.filter(c => this.week(c.day) >= since);
    const sum = shown.reduce((a, w) => ({ creative: a.creative + w.creative, alone: a.alone + w.alone }),
      { creative: 0, alone: 0 });
    return ['creative dividend (OR-9516): commits changing creative material (data/) that touch no native code '
      + '(src/, packages/*/src/, web/); reported, never a gate',
    '  week of     creative  data alone  share',
    ...shown.map(w => `  ${w.week} ${String(w.creative).padStart(8)} ${String(w.alone).padStart(11)}  `
      + this.share(w.alone, w.creative).padStart(5)),
    `  ${weeks} weeks   ${String(sum.creative).padStart(8)} ${String(sum.alone).padStart(11)}  `
      + this.share(sum.alone, sum.creative).padStart(5),
    `  by kind, since ${since} (a commit under each kind it touched):`,
    ...this.byKind(recent).map(([k, v]) => `    ${k.padEnd(11)} ${String(v.creative).padStart(5)} `
      + `${String(v.alone).padStart(5)}  ${this.share(v.alone, v.creative).padStart(5)}`)];
  }
  static read(cwd: string, ref = 'HEAD'): Commit[] {
    const log = execSync(`git log ${ref} --no-merges --since=1.year --format=@@%h%x09%cd --date=short --name-only`,
      { cwd, maxBuffer: 1 << 28 }).toString();
    return this.parse(log);
  }
  static run(cwd: string, args: readonly string[]): number {
    const weeks = Number(args.find(a => a.startsWith('--weeks='))?.slice(8) ?? 4);
    console.log(this.lines(this.read(cwd), weeks).join('\n'));
    return 0;
  }
}
