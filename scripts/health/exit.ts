import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PlanningViews } from '../planning-views';
import { RegisterTickets, type Row } from '../register-tickets';
import { ColdPlay, type ColdRound } from './cold-play';
import { PerformanceSynthesis, type PerformanceRow } from './performance';
import { RegisterKinds } from '../register-kinds';
import { AtomicFile } from '../../src/cli/atomic-file';

// M22-beta's exit conditions (doc/architecture/mission-22/beta/BRIEF.md §11), each read from the instruments that
// already measure it, never kept by hand: the slice's gate (1); the parity and separation censuses, the Atlas census
// and the kept traces (2); the experience gate's budgets against BRIEF.md §4's targets (3); the cold rounds and the
// owner's reports still open (4, 7); the language's measures (5); the layers' wrong-way edges and the non-Westernesse
// scenario's spec (6). Each condition says what is implemented, structurally proved and cold-agent verified; an unmet
// target is said unmet. Humans are never the gate (the owner, 7 December): a person's play of a condition, where one
// is written in doc/architecture/mission-22/beta/human-acceptance.json ({ "<n>": "who, when, what" }), is evidence.
//   bun scripts/planning-instruments.ts exit [--write]   the view (--write: doc/architecture/mission-22/beta/exit.md)
export interface Condition {
  n: number; name: string; implemented: boolean; proved: boolean; cold: boolean | null; human: string | null;
  evidence: string[];
  // The condition's criteria as the health page reads a gate (scripts/health/gates.ts): each its reading against its
  // target, met or not, and the rows that block it. Human acceptance is never one (BRIEF.md §11.7).
  criteria: Criterion[];
}
// One criterion of a gate: its name, its reading now, its target, met (null where no target is set) and its blockers.
export interface Criterion { name: string; reading: string; target: string; met: boolean | null; blockers: string[] }
type Json = Record<string, unknown>;

export class MissionExit {
  static readonly page = 'doc/architecture/mission-22/beta/exit.md';
  static readonly human = 'doc/architecture/mission-22/beta/human-acceptance.json';
  static readonly beta = 'doc/architecture/mission-22/beta';
  static root = RegisterTickets.root;
  static json(path: string): Json | null {
    const p = join(this.root, path);
    return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) as Json : null;
  }
  static has(path: string): boolean { return existsSync(join(this.root, path)); }
  // A census kept as a count or as the list of what it found.
  static count(path: string, field: string): number {
    const v = this.json(path)?.[field];
    return Array.isArray(v) ? v.length : typeof v === 'number' ? v : NaN;
  }
  // The cold rounds that count tonight (the health meter's three, each within three weeks), and whether each is
  // judged above 60 of 100.
  static rounds(today: string): { all: ColdRound[]; counting: ColdRound[]; above: boolean } {
    const all = ColdPlay.read(this.root), counting = ColdPlay.qualifying(all, today);
    return { all, counting, above: ColdPlay.ready(counting) && counting.every(r => r.total > 60) };
  }
  static cold(today: string): string {
    const { all, counting, above } = this.rounds(today);
    return `cold rounds: ${all.length} kept, ${counting.length} counting (${counting.map(r => `${r.kind} ${r.total}`)
      .join(', ') || 'none'}); ${above ? 'each above 60' : 'not three above 60'}`;
  }
  static owners(rows: Row[]): Row[] {
    return rows.filter(r => PlanningViews.live(r) && /the owner'?s (play|playtest|evening play|reading)/i
      .test(`${r.what} ${r.status}`));
  }
  static criterion(name: string, reading: string | number, target: string, met: boolean | null): Criterion {
    return { name, reading: String(reading), target, met, blockers: [] };
  }
  static blocked(c: Criterion, blockers: string[]): Criterion { return { ...c, blockers }; }
  static gate(): Condition {
    const p = PlanningViews.planning(), rows = PlanningViews.rows();
    const members = p.slice.members.map(id => rows.get(id)).filter((r): r is Row => !!r && !r.wanted);
    const open = members.filter(r => PlanningViews.live(r) && PlanningViews.gate.includes(r.pri));
    const p0 = open.filter(r => r.pri === 'P0');
    return { n: 1, name: 'Defect gate', implemented: true, proved: open.length === 0, cold: null, human: null,
      evidence: [`the slice's gate (bun scripts/planning-views.ts): ${open.length} P0/P1 live of ${members.length} `
        + `declared, ${p0.length} P0${open.length ? `: ${open.map(r => r.id).join(', ')}` : ''}`],
      criteria: [this.blocked(this.criterion('P0 and P1 defects live in the supported slice', `${open.length} `
        + `(${p0.length} P0) of ${members.length} declared`, '0', open.length === 0), open.map(r => r.id))] };
  }
  static trust(): Condition {
    const focus = this.count(`${this.beta}/focus-parity-baseline.json`, 'apart');
    const kinds = (this.json(`${this.beta}/client-decisions.json`)?.kinds ?? {}) as Record<string, Record<string, number>>;
    const decisions = Object.values(kinds).reduce((n, k) => n + Object.values(k).reduce((a, b) => a + b, 0), 0);
    const atlas = process.env.ATLAS_READINGS && existsSync(process.env.ATLAS_READINGS)
      ? JSON.parse(readFileSync(process.env.ATLAS_READINGS, 'utf8')) as { passed: boolean } : null;
    const traces = readdirSync(join(this.root, 'test/fixtures/traces'))
      .filter(f => f.endsWith('.json') && !f.endsWith('.transcript.json')).length;
    return { n: 2, name: 'Trust and integrity', implemented: true, cold: null, human: null,
      proved: focus === 0 && decisions === 0 && atlas?.passed === true && traces > 0,
      evidence: [`focus parity: ${focus} apart (${this.beta}/focus-parity-baseline.json; the target 0)`,
        `client decisions: ${decisions} (${this.beta}/client-decisions.json; the target 0)`,
        `the Atlas census (scripts/atlas-census.ts --strict): ${atlas ? atlas.passed ? 'passed' : 'failed'
          : 'not read tonight (ATLAS_READINGS, the nightly\'s health job)'}`,
        `kept traces replayed: ${traces} (test/traces, CI's suite)`],
      criteria: [this.criterion('focus parity, the clients apart', focus, '0', focus === 0),
        this.criterion('decisions a client makes for itself', decisions, '0', decisions === 0),
        this.criterion('the Atlas census\'s strict pass', atlas ? atlas.passed ? 'passes' : 'fails' : 'not read here',
          'passes', atlas?.passed === true),
        this.criterion('kept traces replayed', traces, 'at least 1', traces > 0)] };
  }
  static budgets(): Condition {
    const ids = ['start', 'first', 'decision', 'still', 'leg', 'fresh-start', 'settled', 'play-first-act'];
    const rows = PerformanceSynthesis.rows(this.root).filter(r => ids.includes(r.id) && r.target !== null);
    // BRIEF §4's numbers are a guiding direction and a forcing function, not the exit's bar (the owner, 18 December:
    // asks/2026-12-18-performance-direction.md): each budget measured and said met or unmet, as §11.3 asks, and the
    // start shown to fall by deferral under compactification (OR-7850 closed on its measured fall).
    const measured = rows.length > 0 && rows.every(r => r.reading !== null);
    const deferral = PlanningViews.rows().get(this.deferral), deferred = !!deferral && !PlanningViews.live(deferral);
    return { n: 3, name: 'Responsive play', implemented: rows.length > 0, proved: measured && deferred,
      cold: null, human: null, evidence: [...rows.map(r => `${r.label}: ${PerformanceSynthesis.said(r)} against `
        + `${PerformanceSynthesis.target(r)}, ${this.met(r) ? 'met' : `unmet (${r.status})`} (${r.source})`),
      `the start's fall by deferral (${this.deferral}): ${deferred ? 'closed' : 'open'}; the numbers a direction, `
        + 'not the bar (the owner, 18 December)'],
      criteria: [...rows.map(r => this.criterion(r.label, PerformanceSynthesis.said(r), PerformanceSynthesis.target(r),
        this.met(r))), this.blocked(this.criterion('the start falls by deferral, measured on an equivalent workload',
        deferred ? `${this.deferral} closed` : `${this.deferral} open`, `${this.deferral} closed`, deferred),
      deferred ? [] : [this.deferral])] };
  }
  // The lazy hold: what the one hex does not yet need, deferred (the forcing function the owner named).
  static readonly deferral = 'OR-7850';
  static met(r: PerformanceRow): boolean { return r.status === 'met'; }
  // The departure comparison (the external review of the reference loop, 4 December; OR-2053): each return names a
  // causally linked change in the next departure's preparation, route, company, capability, danger or interpretation.
  static readonly departure = 'OR-2053';
  static played(today: string, rows: Row[]): Condition {
    const loop = 'test/features/world/the-reference-loop.pin.test.ts', owners = this.owners(rows);
    // A direction the owner's play asked for (a design to make, not a failure seen) is told apart, never counted
    // against the condition, and never hidden (the hand-over of 17 December; register-kinds.ts's three kinds).
    const high = owners.filter(r => r.pri === 'P0' || r.pri === 'P1'), { counting, above } = this.rounds(today);
    const directed = high.filter(r => (r.kind ?? RegisterKinds.kind(r.id)) === 'direction');
    const pri = high.filter(r => !directed.includes(r));
    const departure = rows.find(r => r.id === this.departure), compared = !!departure && !PlanningViews.live(departure);
    return { n: 4, name: 'Played quality', implemented: this.has(loop),
      proved: this.has(loop) && pri.length === 0 && compared,
      criteria: [this.criterion('the reference loop walked', this.has(loop) ? loop : 'no spec', 'its spec kept',
        this.has(loop)),
      this.blocked(this.criterion('the owner\'s reports open at P0 or P1', pri.length, '0', pri.length === 0),
        pri.map(r => r.id)),
      this.blocked(this.criterion('each return names a causally linked change in the next departure', compared
        ? `${this.departure} closed` : `${this.departure} open`, `${this.departure} closed`, compared),
      compared ? [] : [this.departure]),
      this.criterion('cold rounds counting, each above 60 of 100', counting.map(r => Math.round(r.total)).join(', ')
        || 'none', 'three, each above 60', above)],
      cold: above, human: null,
      evidence: [`the reference loop walked (${loop}: trades, finds the way down, descends, retreats, recovers, `
        + 'sells and descends again)', this.cold(today),
      `the owner's reports still open: ${owners.length}, ${pri.length} of them P0/P1 defects or requirements${pri.length
        ? `: ${pri.map(r => r.id).join(', ')}` : ''}`, ...directed.length ? [`directions among them, told apart and `
        + `not counted: ${directed.map(r => r.id).join(', ')}`] : [], `the departure comparison (${this.departure}): `
        + `${compared ? 'closed' : 'open'}`] };
  }
  static language(): Condition {
    const ledger = this.json('ratchets.json') ?? {};
    const writers: Record<string, number> = Object.fromEntries(Object.entries(ledger)
      .filter(([key]) => key.startsWith('kyr-writers.files.'))
      .map(([key, entry]) => [key.slice('kyr-writers.files.'.length), (entry as { value: number }).value] as const)
      .filter(([, value]) => value > 0));
    const written = Object.values(writers).reduce((a, b) => a + b, 0);
    const forms = this.files('data', '.mercy'), uses = this.files('data', '.kyr')
      .reduce((n, f) => n + (readFileSync(join(this.root, f), 'utf8').match(/^\s*Use [a-z]/gm)?.length ?? 0), 0);
    return { n: 5, name: 'Authorial leverage', implemented: forms.length > 0, proved: forms.length > 0 && uses > 0,
      cold: null, human: null, evidence: [`Mercy's forms: ${forms.length} (${forms.join(', ')})`,
        `macro uses in World Kyr: ${uses} (test/small/mercy-macros)`,
        `the engine's Kyr writers left: ${Object.keys(writers).length} files, ${written} declarations at most `
        + '(ratchets.json; the direction: none)'],
      criteria: [this.criterion('Mercy\'s forms', forms.length, 'at least 1', forms.length > 0),
        this.criterion('macro uses in World Kyr', uses, 'at least 1', uses > 0),
        this.criterion('declarations the engine still writes as Kyr', written, 'none (a direction, not this gate\'s)',
          null)] };
  }
  static files(dir: string, ext: string): string[] {
    return (readdirSync(join(this.root, dir), { recursive: true }) as string[]).filter(f => f.endsWith(ext))
      .map(f => `${dir}/${f}`).sort();
  }
  static platform(): Condition {
    const ledger = this.json('ratchets.json');
    const entries = Object.entries(ledger ?? {}).filter(([key]) => key.startsWith('layers.'));
    const edges = entries.length
      ? entries.reduce((sum, [, entry]) => sum + (entry as { value: number }).value, 0) : NaN;
    const tethys = 'test/small/boundary-tethys.test.ts', allot = 'test/small/boundary-allotment.test.ts';
    return { n: 6, name: 'Portable platform', implemented: this.has(tethys), proved: this.has(tethys) && edges >= 0,
      cold: null, human: null, evidence: [`a non-Westernesse scenario: ${[tethys, allot].filter(f => this.has(f))
        .join(', ')} (the Tethys expedition without Imbar; the allotment society on the platform alone)`,
      `the debt enumerated: ${edges} wrong-way layer edges (ratchets.json; the `
        + 'target 0, unmet while any is left)'],
      criteria: [this.criterion('a non-Westernesse scenario through the public lifecycle', this.has(tethys)
        ? tethys : 'no spec', 'its spec kept', this.has(tethys)),
      this.criterion('the remaining debt enumerated (wrong-way layer edges)', edges, 'counted', edges >= 0)] };
  }
  static acceptance(today: string): Condition {
    const { all, above } = this.rounds(today);
    return { n: 7, name: 'Independent acceptance', implemented: all.length > 0, proved: all.length >= 3, cold: above,
      human: null, evidence: [this.cold(today)],
      criteria: [this.criterion('blind cold rounds kept', all.length, 'at least 3', all.length >= 3),
        this.criterion('the counting rounds each above 60 of 100', above ? 'yes' : 'no', 'three above 60', above)] };
  }
  static conditions(today = new Date().toISOString().slice(0, 10)): Condition[] {
    const human = (this.json(this.human) ?? {}) as Record<string, string>, rows = [...PlanningViews.rows().values()];
    return [this.gate(), this.trust(), this.budgets(), this.played(today, rows), this.language(), this.platform(),
      this.acceptance(today)].map(c => ({ ...c, human: human[String(c.n)] ?? null }));
  }
  static level(c: Condition): string {
    return [c.implemented ? 'implemented' : 'not implemented', c.proved ? 'structurally proved'
      : 'not structurally proved', c.cold === null ? 'cold agents: not this condition\'s' : c.cold
      ? 'cold-agent verified' : 'not cold-agent verified', ...c.human ? [`played by a person (${c.human})`] : []]
      .join(' · ');
  }
  static said(cs: Condition[] = this.conditions()): string[] {
    const proved = cs.filter(c => c.proved).length;
    return [`M22-beta's exit conditions (BRIEF.md §11): ${proved} of ${cs.length} structurally proved`,
    ...cs.flatMap(c => [`${c.n}. ${c.name}: ${this.level(c)}`, ...c.evidence.map(e => `   ${e}`)])];
  }
  // The revision and time a page was written at, so that it is never read as another revision's (the review of
  // 2 December: the status, the exit report and the health view had each counted a different tree).
  static stamp(): string {
    let sha = 'an unknown revision';
    try {
      sha = execFileSync('git', ['rev-parse', '--short=9', 'HEAD'], { cwd: this.root, encoding: 'utf8' }).trim();
    } catch { /* not a checkout */ }
    return `Written ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC at ${sha}.`;
  }
  static markdown(cs: Condition[] = this.conditions()): string {
    return ['# M22-beta: the exit conditions', '', this.stamp(), '',
      'Generated by `bun scripts/planning-instruments.ts exit --write` (scripts/health/exit.ts) from the instruments '
      + 'that measure each of BRIEF.md §11\'s seven conditions; edit nothing here. Each says what is implemented, '
      + 'structurally proved and cold-agent verified; an unmet target is said unmet. A person\'s play, where one is '
      + 'recorded in human-acceptance.json, is evidence, never a requirement (the owner, 7 December).', '', ...this.said(cs).map((l, i) => i === 0 ? `**${l}**` : l.startsWith('   ') ? `   - ${l.trim()}`
        : `\n${l.replace(/^(\d+)\. ([^:]+):/, '$1. **$2:**')}`), ''].join('\n');
  }
  static run(write: boolean): number {
    const cs = this.conditions();
    console.log(this.said(cs).join('\n'));
    if (write) { AtomicFile.writeSync(join(this.root, this.page), this.markdown(cs)); }
    return 0;
  }
}
