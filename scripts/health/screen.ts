import type { Gate, GateCriterion } from './page';

// The state of things on one screen (OR-14102; the owner, 31 December: "I really could use some clear signalling"):
// five parts, whether anything is broken, how near beta is, what the week did, what is being built, and what waits on
// the owner. A line's state is a word, said once where lines share it, and coloured in a terminal. No
// gate is named by its number, no row by its id alone; a reading that is old says how old, one that is missing says so.
// This is the words only; what they are said of is gathered by scripts/health/now.ts.
export type Mark = 'OK' | 'RED' | 'NOT YET' | 'BETTER' | 'WORSE' | '';
export interface Line { mark: Mark; said: string }
export interface Part { name: string; lines: Line[] }
// Last night, and its lanes as they stand now (lanes.ts): nobody, those with a failure that no one has; mended, those
// whose failures were mended since and not run again; rows, the words of the rows that have some; unread, the lanes
// whose failures have not been read.
export interface NightState { ok: boolean; at: string; jobs: number; red: number; behind: number;
  again?: { at: string; jobs: number; red: number }; nobody: string[]; mended: string[];
  rows: string[]; unread: string[] }
export interface State {
  now: Date;
  // asked: when GitHub last answered, where it does not now.
  asked?: string;
  main?: { ok: boolean; at: string };
  night?: NightState;
  play?: { up: boolean; said: string };
  beta?: { at: string; gates: Gate[] };
  // The blind runs on the rubric of today: how many, and what those with no basic fault scored (cold-runs.ts).
  plays?: { runs: number; scored: number[] };
  week?: { better: string[]; worse: string[] };
  defects?: { before: number; opened: number; closed: number; left: number };
  work: string[]; urgent: { defects: number; wanted: number };
  yours: string[];
}

export class HealthScreen {
  static readonly wide = 120;
  static parts(s: State): Part[] {
    return [{ name: 'NOW', lines: this.nowadays(s) }, { name: 'BETA', lines: this.beta(s) },
      { name: 'WEEK', lines: this.week(s) }, { name: 'WORK', lines: this.marked('', [...s.work,
        `Open at the first priority: ${s.urgent.defects} of the defects, ${s.urgent.wanted} of the things wanted`]) },
      { name: 'YOURS', lines: this.marked('', s.yours.length ? s.yours : ['nothing']) }];
  }
  private static marked(mark: Mark, said: readonly string[]): Line[] { return said.map(x => ({ mark, said: x })); }
  private static missing(what: string): Line { return { mark: 'NOT YET', said: `${what} could not be read` }; }
  // The state said once for the lines that share it, in their part.
  static lines(s: State, colour = false): string[] {
    const hue = { 'OK': 32, 'RED': 31, 'NOT YET': 33, 'BETTER': 32, 'WORSE': 31, '': 0 };
    return [...this.parts(s).flatMap(p => p.lines.map((l, i) => {
      const mark = (i && p.lines[i - 1]!.mark === l.mark ? '' : l.mark).padEnd(9);
      const painted = colour && mark.trim() ? `\x1b[${hue[l.mark]}m${mark}\x1b[0m` : mark;
      return `${painted}${(i ? '' : p.name).padEnd(7)}${this.cut(l.said, this.wide - 16)}`;
    })), 'Further: scripts/support health speed | night | plays | --all'];
  }
  private static sentence(parts: readonly string[]): string {
    return parts.map((p, i) => i ? p[0]!.toLowerCase() + p.slice(1) : p).join('; ');
  }
  static cut(said: string, to: number): string {
    return said.length <= to ? said : `${said.slice(0, said.lastIndexOf(' ', to - 1)).replace(/[,;:]$/, '')}…`;
  }
  static ago(at: string, now: Date): string {
    const m = Math.max(0, Math.round((now.getTime() - Date.parse(at)) / 60_000));
    const [n, of] = m < 90 ? [m, 'minute'] : m < 2880 ? [Math.round(m / 60), 'hour'] : [Math.round(m / 1440), 'day'];
    return `${n} ${of}${n === 1 ? '' : 's'} ago`;
  }
  private static nowadays({ now, asked, main, night, play }: State): Line[] {
    return [...asked ? this.marked('NOT YET', [`GitHub does not answer; this is as it stood ${this.ago(asked, now)}`]) : [],
   !main ? this.missing('Main\'s last check') : { mark: main.ok ? 'OK' : 'RED',
      said: `Main's last check ${main.ok ? 'passed' : 'failed'}, ${this.ago(main.at, now)}` },
    ...night ? this.night(night, now) : [this.missing('Last night')],
    !play ? this.missing('The play server') : { mark: play.up ? 'OK' : 'RED', said: `The play server ${play.said}` }];
  }
  private static night(n: NightState, now: Date): Line[] {
    const stood = n.behind ? `on what stood ${n.behind} commits ago` : 'on what stands now', { again, rows } = n;
    return [...this.marked(n.ok ? 'OK' : 'RED', [n.ok ? `Last night passed whole, ${stood}`
      : `Last night failed: ${n.red} of ${n.jobs} jobs, ${stood}`]),
    ...again ? this.marked(again.red ? 'RED' : 'OK', [`Run again since, the last ${this.ago(again.at, now)}: ${
      again.red || 'none'} red of ${again.jobs}`]) : [],
    ...this.marked('RED', [...this.listed('Nobody has these yet', n.nobody), ...this.listed('Not looked into yet', n.unread),
      ...rows.length ? [`Has a row: ${rows[0]}${rows.length > 1 ? `, and ${rows.length - 1} more` : ''}`] : []]),
    ...this.marked('NOT YET', this.listed('Mended since, not yet run again', n.mended))];
  }
  // A list in two lines at the most, each of whole names, and how many more there are (health night has them all).
  private static listed(what: string, names: readonly string[]): string[] {
    const out: string[] = [];
    for (const [i, name] of names.entries()) {
      const last = out.at(-1);
      if (last && last.length + name.length + 2 <= this.wide - 30) { out[out.length - 1] = `${last}, ${name}`; }
      else if (out.length < 2) { out.push(last ? `  ${name}` : `${what}: ${name}`); }
      else { out[1] += `, and ${names.length - i} more`; break; }
    }
    return out;
  }
  // What each of beta's conditions asks, in plain words, by the gate's id; and the number that tells how it stands.
  static readonly conditions: Readonly<Record<string, string>> = { 'exit-1': 'No urgent defect in the first hour',
    'exit-2': 'Nothing lost or untrue', 'exit-3': 'Fast enough', 'exit-4': 'Worth playing', 'exit-5': 'Easy to write for',
    'exit-6': 'Runs a world not ours', 'exit-7': 'Accepted by others' };
  private static told(g: Gate, plays: State['plays']): string {
    switch (g.id) {
      case 'exit-1': return `${/^\d+/.exec(g.criteria[0]!.reading)?.[0]} open`;
      case 'exit-3': return `${this.count(g, 'targets')}; ${this.furthest(g)}`;
      case 'exit-4': return !plays ? 'the blind runs could not be read' : `${plays.scored.length} of ${plays.runs} blind runs `
        + `had no basic fault${plays.scored.length ? `, and scored ${plays.scored.join(', ')}` : ''}; three in a row must, above 60`;
      case 'exit-7': return 'waits on the same three runs in a row';
      default: return this.count(g, 'checks');
    }
  }
  static count(g: Gate, of: string): string {
    const all = g.criteria.filter(c => c.met !== null);
    return `${all.filter(c => c.met).length} of ${all.length} ${of}`;
  }
  // The speed furthest from its target, by how many times it is over it.
  static furthest(g: Gate): string {
    const over = g.criteria.filter(c => c.met === false).flatMap(c => {
      const [now, target] = [c.reading, c.target].map(x => this.ms(x));
      return now && target ? [{ c, by: now / target }] : [];
    }).sort((a, b) => b.by - a.by)[0];
    return over ? `${this.plain(over.c)} takes ${over.c.reading.split(' to ').at(-1)} for ${over.c.target.replace(/^< /, '')}`
      : 'not read';
  }
  private static ms(said: string): number | undefined {
    const at = [...said.matchAll(/([\d.]+) (ms|s)\b/g)].at(-1);
    return at && Number(at[1]) * (at[2] === 's' ? 1000 : 1);
  }
  private static readonly acts: readonly [RegExp, string][] = [
    [/first frame \(/, 'a new life to its first picture'], [/first act answered/, 'a new life to its first act'],
    [/pressed at once/, 'a first act pressed at once'], [/^Median decision/, 'a decision'],
    [/^Median turn/, 'a turn in one place'], [/^Median journey leg/, 'a leg of a journey'],
    [/^A fresh world/, 'a new world\'s first picture'], [/returning to the local file/, 'opening the game again from a file'],
    [/served drawn world/, 'opening it on a world drawn in the browser']];
  static plain(c: GateCriterion): string { return this.acts.find(([re]) => re.test(c.name))?.[1] ?? c.name; }
  private static beta({ beta, now, plays }: State): Line[] {
    const all = beta?.gates.filter(g => this.conditions[g.id]) ?? [], met = all.filter(g => g.met);
    if (!beta || !all.length) { return [{ mark: 'NOT YET', said: 'How near beta is has not been read' }]; }
    const old = now.getTime() - Date.parse(beta.at) > 864e5 ? `, as read ${this.ago(beta.at, now)}` : '';
    return [...all.filter(g => !g.met).map((g, i) => ({ mark: 'NOT YET' as const, said: `${i ? '' : `${met.length} of ${
      all.length} met${old}. `}${this.conditions[g.id]}: ${this.told(g, plays)}` })),
    ...met.length ? [{ mark: 'OK' as const, said: this.sentence(met.map(g => this.conditions[g.id]!)) }] : []];
  }
  private static week({ week, defects: d }: State): Line[] {
    return [...!week ? [{ mark: 'NOT YET' as const, said: 'No week\'s nights to set beside the last could be read' }] : [
      ...this.marked('BETTER', week.better), ...this.marked('WORSE', week.worse)],
    !d ? { mark: 'NOT YET', said: 'The week\'s defects could not be counted' } : { mark: d.left > d.before ? 'WORSE' : 'BETTER',
      said: `${d.left} defects are open, from ${d.before} on Monday: ${d.opened} opened, ${d.closed} closed` }];
  }
}
