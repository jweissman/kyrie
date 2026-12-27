import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PlanningViews } from '../planning-views';
import { RegisterTickets, type Row } from '../register-tickets';
import { ColdPlay, type Judged } from './cold-play';
import { PerformanceSynthesis, type PerformanceRow } from './performance';
import { QualityBands } from '../quality/bands';
import { AtomicFile } from '../../src/cli/atomic-file';
import { HealthPageWriter } from './page-write';
import { LastNight } from './last-night';
import type { Reading } from './page';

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
  // The cold rounds that count tonight (ColdPlay.latest: every round of the last three weeks on the latest rubric, the
  // rounds judge.sh judged among them), and whether each is judged above 60 of 100. Until 21 December this read only
  // doc/cold-play/rounds, whose newest was of 5 December on version 1, and so called conditions 4 and 7 cold-agent
  // verified while 27 rounds judged on version 2 (19 December) read 29 to 48.
  static rounds(today: string): { all: Judged[]; counting: Judged[]; above: boolean } {
    const all = ColdPlay.judged(this.root), counting = ColdPlay.latest(all, today);
    return { all, counting, above: ColdPlay.ready(counting) && counting.every(r => r.total > 60) };
  }
  static cold(today: string): string {
    const { all, counting, above } = this.rounds(today), totals = counting.map(r => r.total).sort((a, b) => a - b);
    const failed = ColdPlay.failed(this.root, today);
    const median = (totals[Math.floor((totals.length - 1) / 2)]! + totals[Math.floor(totals.length / 2)]!) / 2;
    const clients = [...new Set(counting.map(r => r.client))].join(', ');
    return `cold rounds: ${all.length} kept, ${counting.length} counting${counting.length ? ` (${counting[0]!.rubric}`
      + `, ${clients}: ${totals[0]} to ${totals.at(-1)}, the median ${median})` : ''}; `
      + `${above ? 'each above 60' : `${counting.filter(r => r.total > 60).length} above 60 of 100`}`
      + (failed ? `. Another ${failed} failed without a score in the same period` : '');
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
  // The Atlas census's strict pass: tonight's where the nightly gives it (ATLAS_READINGS), else the health page's last
  // reading of it (doc/architecture/health.json, written by the nightly), while it is fresh. Until 21 December a local
  // reading never saw the nightly's, and so said condition 2 unproved where the night had read it proved.
  static atlas(now = Date.now()): { passed: boolean | null; said: string } {
    if (process.env.ATLAS_READINGS && existsSync(process.env.ATLAS_READINGS)) {
      const a = JSON.parse(readFileSync(process.env.ATLAS_READINGS, 'utf8')) as { passed: boolean };
      return { passed: a.passed, said: a.passed ? 'passed tonight' : 'failed tonight' };
    }
    const kept = (this.json(this.health)?.readings as Record<string, Reading> | undefined)?.atlas;
    if (!kept) { return { passed: null, said: 'not read (ATLAS_READINGS, the nightly\'s health job)' }; }
    const fresh = (now - Date.parse(kept.at)) / 86_400_000 <= kept.fresh, day = kept.at.slice(0, 10);
    const passed = kept.said.startsWith(HealthPageWriter.holds);
    return fresh ? { passed, said: `${passed ? 'passed' : 'failed'} on ${day} (${kept.from})` }
      : { passed: null, said: `not read since ${day} (${kept.from})` };
  }
  static readonly health = 'doc/architecture/health.json';
  // The specs the conditions rest on, each a proof only where main's last run of it passed (LastNight): its file there
  // is no proof, and until 26 December was taken for one (OR-12192).
  static get proofs(): string[] { return [this.walks, this.transaction, this.traces, this.walked, this.lifecycle]; }
  static proof(path: string): { met: boolean; said: string } {
    const p = LastNight.read(this.root).proofs[path];
    if (!this.has(path)) { return { met: false, said: 'no spec' }; }
    return p ? { met: p.passed, said: `${path} ${p.passed ? 'passed' : 'failed'} on main, ${p.day} (run ${p.run})` }
      : { met: false, said: `${path}: no run of main's read (bun scripts/health/last-night.ts <run>)` };
  }
  static readonly traces = 'test/traces.test.ts';
  static readonly walked = 'test/features/world/the-reference-loop.pin.test.ts';
  // The walks a condition rests on beside its censuses: the adversary among the cheap players, every turn within the
  // invariants (BRIEF.md §11.2: "across representative and adversarial walks"), and the one transaction a command is.
  static readonly walks = 'test/escape-walks.test.ts';
  static readonly transaction = 'test/small/one-transaction.test.ts';
  static trust(): Condition {
    const focus = this.count(`${this.beta}/focus-parity-baseline.json`, 'apart');
    const kinds = (this.json(`${this.beta}/client-decisions.json`)?.kinds ?? {}) as Record<string, Record<string, number>>;
    const decisions = Object.values(kinds).reduce((n, k) => n + Object.values(k).reduce((a, b) => a + b, 0), 0);
    const atlas = this.atlas(), walks = this.proof(this.walks), atomic = this.proof(this.transaction);
    const replayed = this.proof(this.traces), traces = readdirSync(join(this.root, 'test/fixtures/traces'))
      .filter(f => f.endsWith('.json') && !f.endsWith('.transcript.json')).length;
    return { n: 2, name: 'Trust and integrity', implemented: true, cold: null, human: null,
      proved: focus === 0 && decisions === 0 && atlas.passed === true && traces > 0
        && [replayed, walks, atomic].every(p => p.met),
      evidence: [`focus parity: ${focus} apart (${this.beta}/focus-parity-baseline.json; the target 0)`,
        `client decisions: ${decisions} (${this.beta}/client-decisions.json; the target 0)`,
        `the Atlas census (scripts/atlas-census.ts --strict): ${atlas.said}`,
        `kept traces replayed: ${traces}; ${replayed.said}`,
        `the gold-follower, the wanderer and the adversary walked on from every escape's condition: ${walks.said}`,
        `one transaction a command: ${atomic.said}`],
      criteria: [this.criterion('focus parity, the clients apart', focus, '0', focus === 0),
        this.criterion('decisions a client makes for itself', decisions, '0', decisions === 0),
        this.criterion('the Atlas census\'s strict pass', atlas.passed === null ? atlas.said : atlas.passed ? 'passes'
          : 'fails', 'passes', atlas.passed === true),
        this.criterion('kept traces replayed', `${traces}; ${replayed.said}`, 'at least 1, passing',
          traces > 0 && replayed.met),
        this.criterion('adversarial walks within the invariants', walks.said, 'passing on main', walks.met),
        this.criterion('a command one atomic transaction', atomic.said, 'passing on main', atomic.met)] };
  }
  // A kept reading older than this is stale: said, and not counted as measured (§11.3 asks the budgets measured, not
  // remembered: until 21 December a fresh start of 28 November and a browser's first act of 24 November stood as now).
  static readonly stale = 14;
  static aged(r: PerformanceRow, today: string): boolean {
    return !!r.date && (Date.parse(today) - Date.parse(r.date)) / 86_400_000 > this.stale;
  }
  static budget(r: PerformanceRow, stale: boolean): string {
    return `${r.label}: ${PerformanceSynthesis.said(r)} against ${PerformanceSynthesis.target(r)}, ${this.met(r) ? 'met'
      : `unmet (${r.status})`} (${r.band ? `no reading of main's: ${r.source}` : r.source})${stale ? `; stale, measured more than ${this.stale} days ago` : ''}`;
  }
  static budgets(today: string): Condition {
    // The first act pressed at once read beside the first act (the owner's review of 21 December, item 5.7: "a faster
    // frame followed by a slower first act is not a gain"), against the first act's target; said unread, and so the
    // condition unmeasured, until the gate keeps a reading of it.
    const ids = ['start', 'first', 'atOnce', 'decision', 'still', 'leg', 'fresh-start',
      'settled', 'play-ahead', 'play-drawn', 'play-first-act'];
    const all = this.unread(PerformanceSynthesis.rows(this.root), ['atOnce']);
    const rows = all.filter(r => ids.includes(r.id) && r.target !== null);
    // §11.3's p95 beside each median: held by their ratchets, BRIEF.md §4 naming no target of their own.
    const tails = all.filter(r => ['decision95', 'still95', 'leg95'].includes(r.id));
    // BRIEF §4's numbers are a guiding direction and a forcing function, not the exit's bar (the owner, 18 December:
    // asks/2026-12-18-performance-direction.md (archived: docs-decisions-2026-12-28)): each budget measured and said
    // met or unmet, as §11.3 asks, and the start shown to fall by deferral under compactification (OR-7850 closed on
    // its measured fall).
    const old = rows.filter(r => this.aged(r, today)).map(r => r.id);
    // A band stands in for a reading, and is none: said so, and the budget not measured.
    const unread = rows.filter(r => r.band || r.reading === null).map(r => r.id);
    const measured = rows.length > 0 && !unread.length && !old.length;
    const deferral = PlanningViews.rows().get(this.deferral), deferred = !!deferral && !PlanningViews.live(deferral);
    return { n: 3, name: 'Responsive play', implemented: rows.length > 0, proved: measured && deferred,
      cold: null, human: null, evidence: [...rows.map(r => this.budget(r, old.includes(r.id))), ...tails.map(r => `${r.label}: `
        + `${PerformanceSynthesis.said(r)}, ${r.status} (${r.source})`),
      `the start's fall by deferral (${this.deferral}): ${deferred ? 'closed' : 'open'}; the numbers a direction, `
        + 'not the bar (the owner, 18 December)'],
      criteria: [...rows.map(r => this.criterion(r.label, `${PerformanceSynthesis.said(r)}${old.includes(r.id)
        ? ` (stale: ${r.date})` : ''}`, PerformanceSynthesis.target(r), this.met(r))),
      ...tails.map(r => this.criterion(r.label, PerformanceSynthesis.said(r), 'its ratchet', null)),
      this.criterion('every budget measured within two weeks', [...old.length ? [`${old.length} stale: ${old.join(', ')}`]
        : [], ...unread.length ? [`${unread.length} unread: ${unread.join(', ')}`] : []].join('; ') || 'all', 'all', measured),
      this.blocked(this.criterion('the start falls by deferral, measured on an equivalent workload',
        deferred ? `${this.deferral} closed` : `${this.deferral} open`, `${this.deferral} closed`, deferred),
      deferred ? [] : [this.deferral])] };
  }
  // The gate's measures with a target that no reading holds yet, each a row said unread beside those that are read.
  static unread(rows: PerformanceRow[], ids: readonly string[]): PerformanceRow[] {
    const order = PerformanceSynthesis.measures.map(m => m.id), out = [...rows];
    for (const m of PerformanceSynthesis.measures.filter(x => ids.includes(x.id) && x.target !== undefined)) {
      if (out.some(r => r.id === m.id)) { continue; }
      const before = order.slice(0, order.indexOf(m.id)), at = out.findLastIndex(r => before.includes(r.id)) + 1;
      out.splice(at, 0, { id: m.id, label: (QualityBands.labels as Record<string, string>)[m.id] ?? m.id,
        target: m.target!, unit: m.unit, reading: null, status: 'no reading',
        source: `not yet read (${PerformanceSynthesis.quality}, ci.${m.id})` });
    }
    return out;
  }
  // The lazy hold: what the one hex does not yet need, deferred (the forcing function the owner named).
  static readonly deferral = 'OR-7850';
  static met(r: PerformanceRow): boolean { return r.status === 'met'; }
  // The departure comparison (the external review of the reference loop, 4 December; OR-2053): each return names a
  // causally linked change in the next departure's preparation, route, company, capability, danger or interpretation.
  static readonly departure = 'OR-2053';
  // §11.4's criteria by id (the lead's ruling, 21 December): the played loop's own requirements, as §11.4 names them,
  // and the owner's reports that are defects of it. A complete character engages a person, gathers and uses supplies
  // and explores a significant dungeon (the reference loop walked: it trades, finds the way down, descends, retreats,
  // recovers, sells and descends again); confronts real danger (OR-8129: the first fights consequential); and returns
  // to a settlement that responds (OR-2053: a return changes the next departure). The owner's reports among them are
  // the defects a played row shows (OR-8558, OR-8485). Every other report of the owner's is a direction for the
  // product, told and never hidden, not this condition's criterion: until 21 December all of them counted, 22 at P0 or
  // P1, and the condition read as the whole wanted register.
  static readonly loop: readonly { id: string; why: string }[] = [
    { id: 'OR-8129', why: 'confront real danger: the first fights consequential' },
    { id: this.departure, why: 'return to a settlement that responds: a return changes the next departure' },
    { id: 'OR-8558', why: 'the owner\'s report, a defect of the played row: a row\'s title one line, on every client' },
    { id: 'OR-8485', why: 'the owner\'s report, a defect of the played row: every row one height' }];
  static played(today: string, rows: Row[]): Condition {
    const loop = this.proof(this.walked), walked = loop.met, { counting, above } = this.rounds(today);
    const held = this.loop.map(c => ({ ...c, row: rows.find(r => r.id === c.id) }));
    // A criterion's row met once it is closed on its spec; a row not in the register is never met.
    const open = held.filter(c => !c.row || PlanningViews.live(c.row));
    const ids = new Set(this.loop.map(c => c.id));
    const others = this.owners(rows).filter(r => !ids.has(r.id) && (r.pri === 'P0' || r.pri === 'P1'));
    return { n: 4, name: 'Played quality', implemented: this.has(this.walked), proved: walked && open.length === 0,
      criteria: [this.criterion('engage a person, gather and use supplies, explore a significant dungeon: the '
        + 'reference loop walked', loop.said, 'passing on main', walked),
      ...held.map(c => this.blocked(this.criterion(`${c.why} (${c.id})`, !c.row ? 'not in the register'
        : PlanningViews.live(c.row) ? `${c.id} open` : `${c.id} closed`, `${c.id} closed`,
      !!c.row && !PlanningViews.live(c.row)), !c.row || PlanningViews.live(c.row) ? [c.id] : [])),
      this.criterion('cold rounds counting, each above 60 of 100', counting.length ? `${counting.length}, `
        + `${counting.filter(r => r.total > 60).length} above 60` : 'none', 'at least three, each above 60', above)],
      cold: above, human: null,
      evidence: ['the reference loop walked (trades, finds the way down, descends, retreats, recovers, sells and '
        + `descends again): ${loop.said}`, this.cold(today),
      `§11.4's criteria by id (the lead's ruling, 21 December): ${held.length - open.length} of ${held.length} closed`
        + `${open.length ? `, open: ${open.map(c => c.id).join(', ')}` : ''}`,
      ...others.length ? [`the owner's other reports open at P0 or P1, directions and not this condition's criteria: `
        + `${others.length} (${others.map(r => r.id).join(', ')})`] : []] };
  }
  // §11.5 is three claims (BRIEF.md §6, §7): one retained high-level process demonstrably simplifies real authored work
  // (§6's proof: a hand-built riddle, conversation or undertaking replaced by a clearer authored form, its history and
  // results kept; "a new grammar production alone is not acceptance"): the oubliette made its script alone, read aloud
  // (OR-8097); sampling, inspecting and critiquing Deem's output practical (the workbench, its settlements study
  // judged); and the corpus reviewed for what to prune and enrich. Until 21 December this read only that Mercy's forms
  // and macros were used, a form's existence, and called the condition proved on it.
  static readonly script = 'OR-8097';
  static readonly workbench = ['test/small/deem-workbench.test.ts',
    'doc/architecture/mission-22/beta/workbench/settlements/critique.md'];
  static readonly review = 'doc/reviews/corpus-review-2026-11.md';
  static language(rows: Row[]): Condition {
    const ledger = this.json('ratchets.json') ?? {};
    const writers: Record<string, number> = Object.fromEntries(Object.entries(ledger)
      .filter(([key]) => key.startsWith('kyr-writers.files.'))
      .map(([key, entry]) => [key.slice('kyr-writers.files.'.length), (entry as { value: number }).value] as const)
      .filter(([, value]) => value > 0));
    const written = Object.values(writers).reduce((a, b) => a + b, 0);
    const forms = this.files('data', '.mercy'), scenes = this.files('data', '.scene').length, uses = this.files('data', '.kyr')
      .reduce((n, f) => n + (readFileSync(join(this.root, f), 'utf8').match(/^\s*Use [a-z]/gm)?.length ?? 0), 0);
    const script = rows.find(r => r.id === this.script), simplified = !!script && !PlanningViews.live(script);
    const bench = this.workbench.every(f => this.has(f)), reviewed = this.has(this.review);
    return { n: 5, name: 'Authorial leverage', implemented: forms.length > 0 && scenes > 0,
      proved: forms.length > 0 && uses > 0 && simplified && bench && reviewed, cold: null, human: null,
      evidence: [`Mercy's forms: ${forms.length} (${forms.join(', ')})`,
        `macro uses in World Kyr: ${uses} (test/small/mercy-macros); scene scripts: ${scenes}`,
        `a retained form simplifying real authored work, the oubliette its script alone (${this.script}): `
          + `${simplified ? 'closed' : 'open'}`,
        `Deem's output sampled, inspected and judged: ${bench ? this.workbench.join(', ') : 'not kept'}`,
        `the corpus reviewed for what to prune and enrich: ${reviewed ? this.review : 'not kept'}`,
        `the engine's Kyr writers left: ${Object.keys(writers).length} files, ${written} declarations at most `
        + '(ratchets.json; the direction: none)'],
      criteria: [this.criterion('Mercy\'s forms', forms.length, 'at least 1', forms.length > 0),
        this.criterion('macro uses in World Kyr', uses, 'at least 1', uses > 0),
        this.blocked(this.criterion('a retained form demonstrably simplifies real authored work', simplified
          ? `${this.script} closed` : `${this.script} open`, `${this.script} closed`, simplified),
        simplified ? [] : [this.script]),
        this.criterion('Deem\'s output sampled, inspected and critiqued', bench ? 'the workbench and its study'
          : 'not kept', 'kept', bench),
        this.criterion('the corpus reviewed for pruning and enrichment', reviewed ? this.review : 'not kept', 'kept',
          reviewed),
        this.criterion('declarations the engine still writes as Kyr', written, 'none (a direction, not this gate\'s)',
          null)] };
  }
  static files(dir: string, ext: string): string[] {
    return (readdirSync(join(this.root, dir), { recursive: true }) as string[]).filter(f => f.endsWith(ext))
      .map(f => `${dir}/${f}`).sort();
  }
  // §11.6: the shipped non-Westernesse scenario through the shared public lifecycle (the engine host's own requests,
  // begun, played, kept and taken up again), with no canon in it; the fixtures beside it on the fragment harness. Until
  // 21 December this read the fixture's expedition (boundary-tethys, on the fragment harness, not the lifecycle) and
  // counted the wrong-way edges as enumerated whatever their number.
  static readonly lifecycle = 'test/boundary-coexist.test.ts';
  static platform(): Condition {
    const ledger = this.json('ratchets.json');
    const entries = Object.entries(ledger ?? {}).filter(([key]) => key.startsWith('layers.'));
    const edges = ledger
      ? entries.reduce((sum, [, entry]) => sum + (entry as { value: number }).value, 0) : NaN;
    const tethys = 'test/small/boundary-tethys.test.ts', allot = 'test/small/boundary-allotment.test.ts';
    const leaks = 'test/small/boundary-leaks.test.ts', life = this.proof(this.lifecycle);
    const pinned = this.has(leaks) ? readFileSync(join(this.root, leaks), 'utf8').match(/\bit\.failing\(/g)?.length ?? 0
      : NaN;
    return { n: 6, name: 'Portable platform', implemented: this.has(tethys) || this.has(this.lifecycle),
      proved: life.met && Number.isFinite(edges) && Number.isFinite(pinned), cold: null, human: null,
      evidence: ['the shipped Tethys through the public lifecycle (begun, played, kept and taken up again by the '
        + `engine host, no canon, no night, its own currency): ${life.said}`,
      `on the fragment harness: ${[tethys, allot].filter(f => this.has(f)).join(', ')} (the Tethys expedition `
        + 'without Imbar; the allotment society on the platform alone)',
      `the debt enumerated: ${edges} wrong-way layer edges (ratchets.json; the target 0, unmet while any is left); `
        + `${pinned} leaks pinned failing (${leaks})`],
      criteria: [this.criterion('a non-Westernesse scenario through the public lifecycle', life.said,
        'passing on main', life.met),
      this.criterion('the remaining debt enumerated (wrong-way layer edges)', edges, 'counted', Number.isFinite(edges)),
      this.criterion('the leaks still pinned failing', pinned, 'counted', Number.isFinite(pinned))] };
  }
  // What cold play found, filed (BRIEF.md §11.7: "objective discoveries turn into cheap tests"): the register's rows
  // whose source is a cold round, closed (each on its proving spec) or live, and those live at P0 or P1.
  static readonly coldly = ColdPlay.coldly;
  static found(rows: Row[]): { filed: number; closed: number; high: string[] } {
    const filed = rows.filter(r => !r.wanted && this.coldly.test(r.what));
    const live = filed.filter(r => PlanningViews.live(r));
    return { filed: filed.length, closed: filed.length - live.length,
      high: live.filter(r => PlanningViews.gate.includes(r.pri)).map(r => r.id) };
  }
  static acceptance(today: string, rows: Row[]): Condition {
    const { all, above } = this.rounds(today), found = this.found(rows);
    return { n: 7, name: 'Independent acceptance', implemented: all.length > 0, proved: all.length >= 3, cold: above,
      human: null, evidence: [this.cold(today), `what cold play found, filed: ${found.filed} rows, ${found.closed} `
        + `closed on their specs, ${found.high.length} live at P0 or P1${found.high.length ? `: ${found.high.join(', ')}`
        : ''}`],
      criteria: [this.criterion('blind cold rounds kept', all.length, 'at least 3', all.length >= 3),
        this.criterion('the counting rounds each above 60 of 100', above ? 'yes' : 'no', 'at least three, each above 60',
          above),
        this.blocked(this.criterion('what cold play found at P0 or P1, still live', found.high.length,
          '0 (a direction, not this gate\'s)', null), found.high)] };
  }
  static conditions(today = new Date().toISOString().slice(0, 10)): Condition[] {
    const human = (this.json(this.human) ?? {}) as Record<string, string>, rows = [...PlanningViews.rows().values()];
    return [this.gate(), this.trust(), this.budgets(today), this.played(today, rows), this.language(rows),
      this.platform(), this.acceptance(today, rows)].map(c => ({ ...c, human: human[String(c.n)] ?? null }));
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
