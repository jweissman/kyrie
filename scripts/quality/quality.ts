#!/usr/bin/env bun
// The experience gate (the owner, 23 November): its numbers read every night, each held by a ratchet so that a week of
// work can be judged by whether it moved one. None of them is the experience; each is the cheapest honest reading of a
// part of it, and human acceptance stays apart (BRIEF.md §2).
//   slice:     the supported slice's live P0/P1 defects (scripts/planning-instruments.ts)
//   the walk's times, headless, in ms, from one replay of the warrior's golden walk (scripts/quality/walk-timings.ts):
//     start      a new life begun and its first frame told; first, its first act answered besides (the browser's
//                Play-to-act is the page's to measure; this is the engine's share of it). Read with the parses the
//                page ships (ParsePack, made as the page's build makes it: scripts/quality/shipped-parses.ts), since
//                19 December: read without them, on CI from nothing parsed, it had counted parsing that no player's
//                start pays (a sixth of it), which nothing the start does could move
//     atOnce     the start and its first act together, the act pressed at once: what the world held through the
//                first frame taken up before it, as a press that goes where it stands waits for it (OR-9361; one that
//                stays on the road in goes before it, OR-9363); held from its first CI baseline
//     packless   the start with no pack and nothing parsed kept, and packlessFirst its first act, in a process of
//                its own: reported beside the start, never a gate and never in the baseline (QualityBands.reported)
//     turn       the median turn; still and still95, a turn that sets out on no journey, median and p95 (budget 30)
//     decision   the engine's act and the legal actions after it, median, and decision95 its p95 (budget 15)
//     leg        one leg of a journey whole, median, and leg95 its p95 (budget 5: BRIEF.md §4)
//     turnSteady, stillSteady, still95Steady, decisionSteady, decision95Steady, legSteady, leg95Steady
//                each of those over the fixed reckoning, read between the walk's turns and set beside each (OR-12855;
//                scripts/quality/reckoned-beside.ts): these are held, since 27 December, and the milliseconds are
//                reported with the budget they are owed and whether it is met (QualityBands.owed). In milliseconds the
//                gate had judged the runner: one branch read 116 ms a turn on one night and 97 on the next
//   case:      one corpus case of the play-driven specs, its six steps, in ms, and case80 the eighty watches waited
//              after (scripts/quality/case-timings.ts: a page built every hour waited, which is what the suite pays)
//   s0FirstAtOnce … a1NextRead: a new life's first four presses as the page sends them, on three worlds, at once and
//              after a reader's pause: the first, and the slowest of the three after it, over the fixed reckoning, each
//              the least of its rounds; and pressedUnlike, a count of the lives whose pages or record were another's
//              (scripts/quality/first-presses.ts, OR-14009). first and atOnce take up all that is held before their
//              act, which no press does since OR-13897, and stay as they were beside these
//   readings:  a count from the same walk: the kept readings a still turn asks of the world, held or worked out, on
//              the mean (scripts/quality/readings-asked.ts; the owner, 14 December: "can we please do less than 600
//              things a turn", OR-8587), which may only fall
//   heap:      what a turn of that walk keeps, in KB: the heap after its last turn less the heap after its first, each
//              after a full collection, over the turns between (25 November: a walk had kept 1.5 MB a step, readings
//              kept with the worlds they were made in; test/small/kept-holds-no-world), less the code compiled as the
//              walk first reached it (code, in MB, reported beside it: scripts/quality/compiled-code.ts)
//   wide:      a count from the same walk: the rows its questions ask whose intent is wider than one of the four on a
//              phone (scripts/row-depths.ts, OR-2223)
//   begun:     the heap after the walk's start and its first act, in MB, each collected: what a world holds; and
//   plateau:   the heap after its last turn, one life's plateau (retention-2026-11-28.md), held as the times are
//              (OR-2287: a world's memory had been held by no gate, and 49 MB of an s0 start's 166 were caches beside
//              the disk's and notes kept many times over)
//   words:     the words a first hour reads, and answer, the sentences a talk's answer tells on the mean: a
//              warrior's first hour on the reference seed, followed by the page's leads (scripts/quality/words-read.ts;
//              the owner, 29 November: "we are way too wordy"), each a count that may only fall
//   screens:   what each screen of four first hours says at once (scripts/quality/screen-census.ts; the owner, 29
//              November: "a screen shouldn't give you that much at once"): crowded, the screens past four lines or ten
//              clauses; lines and clauses, the most on one; doubled, an aim narrated that the menu offers; updates, an
//              engine update in the flow; unsensed and mixed, sentences of no sense and of more than one. Counts.
//   verbs, surfaces, resources: how much four first hours ask a player to hold (scripts/quality/simplicity-census.ts;
//              the owner, 13 December, OR-8559: "a broader simplification"): the distinct verbs the rows offer over
//              all their pages, the kinds of page asked from, the kinds counted in the purse. Counts, the verbs only
//              said (DR-481): held are pageVerbs, the most on one page, and pageVerbsMid, the middle page's
//   fight:     a rehearsed fight whole, a company of three against three gnolls, and duel, a warrior against a rat, in
//              ms a fight (scripts/quality/fight-timings.ts: what the yard's ladder and every reckoning pay a fight)
//   legMove, legRules, legSchedule, legWorld, legDerived: a journey leg's five parts apart, in ms a leg (the middle
//              half of the golden walk's legs, each method's own time); headless, a leg by the campaign alone (no
//              session, frame or telling), in ms; move, the company departed and arrived pure of the warm world, and
//              commitment, a thousand parties each advanced a leg in one transaction, in µs
//              (scripts/quality/journey-timings.ts, OR-8443: the simulation's economy apart from the player's leg)
//   breaches:  the continuity census's opportunity and undertaking breaches over its three walks
//   told:      the telling's contract's breaches (test/support/told-contract.ts, OR-10066): a change of note untold, a
//              false state drawn, a row's promise its act broke, over the census's three walks and three lives the gold
//              follows (ContinuityCensus.lives), each counted as it begins; a count, which may only fall
//   ci:        main's last successful CI run on a push, its longest job in minutes (from GitHub; skipped without gh)
//   text:      the generated declarations a world's start on s0 hands the bundle as Kyr text, not values
//              (scripts/quality/generated-text.ts; the owner's gate for separation, OR-7970), a count to none but the
//              two kinds that are text by design, a riddle and a situation
//   staged:    the library situations a country stages at a new life's start, the most of iscoed and s0, under a cap
//              (scripts/quality/staged-installs.ts; QualityBands.capped)
// Each is compared with scripts/quality/baseline.json, kept apart for CI and for a local machine (times differ): a
// count may not rise; a time (or the heap kept) may not pass its baseline by more than its slack (Quality.slack: half
// again for a median, more for a p95, which one slow turn moves; runners vary).
// --update writes what was measured as the new baseline; lower it when a number falls, so the ratchet holds the gain.
// --from=<run id> with --update takes the readings a CI run printed (its quality job's log) into the ci baseline, so
// that a night on the runner lowers the runner's ratchet as a local run lowers the local one.
//   bun scripts/quality/quality.ts [--update [--from=<run id>]] [--only=slice,turn,…]
import '../../src/boot/preload';
import { execSync } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ContinuityCensus } from '../continuity-census';
import { PlanningInstruments } from '../planning-instruments';
import { RegisterTickets } from '../register-tickets';
import { ColdPlay } from '../health/cold-play';
import { LastReading } from '../last-reading';
import { QualityBands } from './bands';
import { type Reading, type Walked, WalkTimings } from './walk-timings';
import { type Cased, CaseTimings } from './case-timings';
import { type Same, SameActs } from './same-acts';
import { FirstPresses } from './first-presses';
import { type PressedMeasure, PressedMeasures } from './pressed-measures';
import { WordsRead } from './words-read';
import { ScreenCensus } from './screen-census';
import { SimplicityCensus } from './simplicity-census';
import { GeneratedText } from './generated-text';
import { StagedInstalls } from './staged-installs';
import { type Fought, FightTimings } from './fight-timings';
import { SteadyReckoning } from './steady-reckoning';
import { type Journeyed, JourneyTimings } from './journey-timings';
import { QualityBaseline } from './baseline';
import { HeadsMade } from '../../src/cli/heads-made';
import { Ratchets } from '../ratchet-ledger';

type Measure = 'slice' | Walked | Cased | Same | PressedMeasure | Fought | Journeyed | Worded | Screened | Held | 'breaches' | 'tabled' | 'told' | 'ci' | 'text' | 'staged'
  | 'startSteady' | 'aheadSteady' | 'wordsOnly';
type Worded = 'words' | 'answer';
type Screened = typeof ScreenCensus.measures[number];
type Held = typeof SimplicityCensus.measures[number];
type Baseline = Record<'ci' | 'local', Partial<Record<Measure, number>>>;

export class Quality {
  static readonly file = join(import.meta.dir, 'baseline.json');
  // The gate's slack and its rule are QualityBands' (scripts/quality/bands.ts), which the health meter reads too.
  static readonly slack = QualityBands.slack;
  static readonly walked: Walked[] = [...QualityBands.walked];
  static readonly cased: Cased[] = ['case', 'case80'];
  static readonly same: Same[] = [...QualityBands.same];
  static readonly pressed: PressedMeasure[] = [...PressedMeasures.names];
  static readonly worded: Worded[] = ['words', 'answer'];
  static readonly fought: Fought[] = ['fight', 'duel'];
  static readonly journeyed: Journeyed[] = [...QualityBands.journeyed];
  static readonly screened: Screened[] = [...ScreenCensus.measures];
  static readonly held: Held[] = [...SimplicityCensus.measures];
  // What a run prints its readings after, for --from to find in its log.
  static readonly said = QualityBands.said;
  static readonly labels: Record<Measure, string> = QualityBands.labels;

  static slice(): Reading {
    const rows = PlanningInstruments.placed().filter(r => r.instrument === 'defects' && r.slice
      && PlanningInstruments.high(r));
    return { value: rows.length, note: `of ${PlanningInstruments.placed().filter(r => r.slice).length} live in the slice` };
  }
  // The changes the census's walks covered by the kernel's table alone, no line of the telling witnessing them
  // (OR-8131: "every covered change carrying evidence of what told it", the external review of 14 December): read
  // after breaches, from the same walks.
  static tabled(): Reading {
    const total = [...ContinuityCensus.tabled.values()].reduce((n, k) => n + k, 0);
    return { value: total, note: [...ContinuityCensus.tabled].map(([k, n]) => `${k} ${n}`).join(', ') || 'none' };
  }
  // The telling's contract over the census's walks (read with breaches) and its lives (walked here).
  static async told(): Promise<Reading> {
    for (const life of ContinuityCensus.lives) { await ContinuityCensus.lived(life); }
    const all = ContinuityCensus.contracted, kinds = ['untold', 'false', 'lie', 'inert', 'retold', 'named'];
    for (const b of all) { console.log(`telling's contract, ${b.walk} t${b.turn}: ${b.what}`); }
    return { value: all.length, note: kinds.map(k => `${k} ${all.filter(b => b.invariant === k).length}`).join(', ') };
  }
  static async breaches(): Promise<{ breaches: Reading; wordsOnly: Reading }> {
    const counts: string[] = [], acts: string[] = [];
    let total = 0, words = 0;
    for (const w of ContinuityCensus.walks) {
      const { breaches, audited, wordsOnly } = await ContinuityCensus.walk(w);
      if (!audited) { throw new Error(`No committed acts identified on the ${w.name} walk`); }
      words += wordsOnly;
      acts.push(`${w.name} ${wordsOnly} words only, ${audited} identified acts`);
      total += breaches.length;
      counts.push(`${w.name} ${breaches.length}`);
    }
    // And what every change the walks committed was classed as, and witnessed by (OR-8131's closure): the log's.
    for (const l of ContinuityCensus.coverage()) { console.log(`consequence coverage, ${l}`); }
    return { breaches: { value: total, note: counts.join(', ') }, wordsOnly: { value: words, note: acts.join(', ') } };
  }
  // A push's CI by its longest job: none of its jobs waits on another, so with runners free that is how long a push
  // takes. The run's start to its end had counted the wait for a runner behind other branches' runs (24 December: 11.2
  // minutes, the longest job three), and so had the union of the jobs' spans where they came to run one after another
  // (28 December: run 51283625217 read 8.7, its longest job 3.1).
  static ci(): Reading {
    try {
      const out = execSync('gh run list --workflow CI --branch main --event push --status success --limit 1 '
        + '--json databaseId', { stdio: ['ignore', 'pipe', 'ignore'] }).toString();
      const [run] = JSON.parse(out) as { databaseId: number }[];
      if (!run) { return { value: null, note: 'no run found' }; }
      const jobs = JSON.parse(execSync(`gh run view ${run.databaseId} --json jobs`, { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString()) as { jobs: { startedAt: string; completedAt: string }[] };
      return { value: Math.round(this.longest(jobs.jobs) * 10) / 10, note: `run ${run.databaseId}, by its longest job` };
    } catch { return { value: null, note: 'gh unavailable' }; }
  }
  // The longest of some jobs, in minutes.
  static longest(jobs: { startedAt: string; completedAt: string }[]): number {
    return Math.max(...jobs.map(j => Date.parse(j.completedAt) - Date.parse(j.startedAt))) / 60000;
  }
  // Whether a reading holds against its baseline: a count may not rise; a time may not pass it by its slack.
  static holds(m: Measure, value: number | null, base: number | undefined): boolean {
    return QualityBands.holds(m, value, base);
  }
  static want(only: string[] | undefined, m: Measure): boolean { return !only || only.includes(m); }
  static async read(only: string[] | undefined): Promise<Partial<Record<Measure, Reading>>> {
    // As every player's engine is built with them: no start timed here makes them.
    await HeadsMade.sure();
    const read: Partial<Record<Measure, Reading>> = {};
    if (this.want(only, 'slice')) { read.slice = this.slice(); }
    if (this.walked.some(m => this.want(only, m))) {
      const walked = await WalkTimings.played();
      for (const [m, r] of Object.entries(walked)) { if (this.want(only, m as Walked)) { read[m as Walked] = r; } }
    }
    if (this.cased.some(m => this.want(only, m))) {
      const cased = await CaseTimings.played();
      for (const m of this.cased.filter(c => this.want(only, c))) { read[m] = cased[m]; }
    }
    if (this.same.some(m => this.want(only, m))) {
      const same = SameActs.spawned();
      for (const m of this.same.filter(c => this.want(only, c))) { read[m] = same[m]; }
    }
    if (this.pressed.some(m => this.want(only, m))) {
      const pressed = FirstPresses.spawned();
      for (const m of this.pressed.filter(c => this.want(only, c))) { read[m] = pressed[m]; }
    }
    if (this.fought.some(m => this.want(only, m))) {
      const fought = await FightTimings.played();
      for (const m of this.fought.filter(f => this.want(only, f))) { read[m] = fought[m]; }
    }
    if (this.journeyed.some(m => this.want(only, m))) {
      const journeyed = await JourneyTimings.played();
      for (const m of this.journeyed.filter(j => this.want(only, j))) { read[m] = journeyed[m]; }
    }
    Object.assign(read, this.apart(only));
    if (read.start) { read.startSteady = this.ratio(read.start, SteadyReckoning.read()); }
    if (read.ahead) { read.aheadSteady = this.ratio(read.ahead, SteadyReckoning.read()); }
    if (this.want(only, 'ci')) { read.ci = this.ci(); }
    if (this.want(only, 'text')) { read.text = await GeneratedText.read(); }
    if (this.want(only, 'staged')) { read.staged = await StagedInstalls.read(); }
    // Last of all: no time is read after the snapshot these take (CompiledCode).
    if (this.want(only, 'heap')) { Object.assign(read, WalkTimings.sized()); }
    return read;
  }
  // What is counted and not timed, of many first hours and long walks: read in a process of its own (counted, below).
  static readonly censused: Measure[] = [...this.worded, ...this.screened, ...this.held, 'breaches', 'wordsOnly',
    'tabled', 'told'];
  // Those asked for, as that process read them; what it says of them said here. In this one, their lives had stood
  // with the walk's to the last, some eight GB of them, and two runs in three the snapshot of the heap brought the
  // engine under us down before a reading was printed: a night with no readings is a night nobody is told of (28 and
  // 29 December, runs 52390427492 and 52653106393; OR-13624).
  private static apart(only: string[] | undefined): Partial<Record<Measure, Reading>> {
    const asked = this.censused.filter(m => this.want(only, m));
    if (!asked.length) { return {}; }
    const r = Bun.spawnSync(['bun', import.meta.path, `--counted=${asked.join(',')}`], { stderr: 'inherit' });
    if (r.exitCode) { throw new Error(`the censuses failed (${r.exitCode}): ${asked.join(', ')}`); }
    const lines = r.stdout.toString().trimEnd().split('\n'), read = lines.pop()!;
    if (lines.length) { console.log(lines.join('\n')); }
    return JSON.parse(read) as Partial<Record<Measure, Reading>>;
  }
  static async counted(only: string[]): Promise<Partial<Record<Measure, Reading>>> {
    await HeadsMade.sure();
    const read: Partial<Record<Measure, Reading>> = {};
    if (this.worded.some(m => this.want(only, m))) {
      const worded = await WordsRead.played();
      for (const m of this.worded.filter(w => this.want(only, w))) { read[m] = worded[m]; }
    }
    if (this.screened.some(m => this.want(only, m))) {
      const screened = await ScreenCensus.played();
      for (const m of this.screened.filter(w => this.want(only, w))) { read[m] = screened[m]; }
    }
    if (this.held.some(m => this.want(only, m))) {
      const held = await SimplicityCensus.played();
      for (const m of this.held.filter(w => this.want(only, w))) { read[m] = held[m]; }
    }
    if (this.want(only, 'breaches') || this.want(only, 'tabled') || this.want(only, 'told') || this.want(only, 'wordsOnly')) {
      Object.assign(read, await this.breaches());
      read.tabled = this.tabled();
      read.told = await this.told();
    }
    return read;
  }
  // The start against a reckoning no change to the game touches, read in the same job (OR-8672): a runner slower one
  // night moves both, and the start's own reading was taken for a slower start (4,698 to 7,667 ms over four nights).
  // The start's own band stands beside it. SteadyReckoning says why the reckoning is no longer a rehearsed fight.
  static ratio(start: Reading, steady: number): Reading {
    const value = start.value ? Math.round(start.value / steady) : null;
    return { value, note: `the start ${start.value ?? '—'} ms over a fixed reckoning's ${steady} ms, read in the same job` };
  }
  // The readings a CI run printed (see said), from its quality job's log.
  static ran(run: string): Partial<Record<Measure, Reading>> {
    const log = execSync(`gh run view ${Number(run)} --log`, { stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 1 << 28 }).toString();
    const line = log.split('\n').find(l => l.includes(this.said));
    if (!line) { throw new Error(`run ${run} printed no quality readings`); }
    const values = JSON.parse(line.slice(line.indexOf(this.said) + this.said.length)) as
      Partial<Record<Measure, number>>;
    return Object.fromEntries(Object.entries(values).map(([m, v]) => [m, { value: v, note: `run ${run}` }]));
  }
  static table(read: Partial<Record<Measure, Reading>>, base: Partial<Record<Measure, number>>): { rows: string[];
    failed: number } {
    const rows = ['| Measure | Now | Baseline | Holds | Note |', '|---|---|---|---|---|'];
    let failed = 0;
    for (const [m, r] of Object.entries(read) as [Measure, Reading][]) {
      const ok = this.holds(m, r.value, base[m]), cap = QualityBands.capped[m], owing = QualityBands.owing(m, r.value);
      if (!ok) { failed++; }
      const held = !ok ? '**no**' : QualityBands.reported.has(m) && cap === undefined ? 'reported' : 'yes';
      rows.push(`| ${this.labels[m]} | ${r.value ?? '—'} | ${base[m] ?? cap ?? '—'} | ${held} | `
        + `${owing ? `${owing}; ` : ''}${r.note} |`);
    }
    return { rows, failed };
  }
  // The readings kept beside the gate (LastReading: quality.last.json), each measure with its day and where it was
  // read, over what an earlier run kept (an --only run reads a few): the stats page's last reading, never a baseline.
  static keep(read: Partial<Record<Measure, Reading>>, env: string): void {
    type Kept = Record<string, { value: number; at: string; env: string }>;
    const kept: Kept = LastReading.read<Kept>(import.meta.path)?.reading ?? {};
    const at = new Date().toISOString().slice(0, 10);
    for (const [m, r] of Object.entries(read) as [Measure, Reading][]) {
      if (r.value !== null) { kept[m] = { value: r.value, at, env }; }
    }
    LastReading.keep(import.meta.path, 'The experience gate\'s last readings, each with its day and where it was read '
      + '(ci or local): bun scripts/quality/quality.ts', kept);
  }
  static async run(args: string[]): Promise<number> {
    const only = args.find(a => a.startsWith('--only='))?.slice(7).split(',');
    const from = args.find(a => a.startsWith('--from='))?.slice(7), update = args.includes('--update');
    const cold = !from && (!only || only.includes('cold-play'))
      ? ColdPlay.latest(ColdPlay.judged(RegisterTickets.root), new Date().toISOString().slice(0, 10)) : undefined;
    if (cold) {
      console.log(`Cold-play rounds counting within 21 days: ${cold.length} (minimum 3)${!ColdPlay.ready(cold) ? ' — run a cold-play round' : ''}`);
    }
    const env = process.env.CI || from ? 'ci' : 'local';
    const read = from ? this.ran(from) : await this.read(only);
    const baseline: Baseline = QualityBaseline.read();
    const { rows, failed } = this.table(read, baseline[env]);
    console.log(rows.join('\n'));
    console.log(`${this.said}${JSON.stringify(Object.fromEntries(Object.entries(read).map(([m, r]) => [m, r.value])))}`);
    if (process.env.GITHUB_STEP_SUMMARY) {
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Quality (${env})\n\n${rows.join('\n')}\n`);
    }
    this.keep(read, env);
    // The readings, for the health score's world-start penalty to read as measured (scripts/health/read.ts).
    if (process.env.QUALITY_READINGS) {
      writeFileSync(process.env.QUALITY_READINGS, JSON.stringify(Object.fromEntries(Object.entries(read)
        .map(([m, r]) => [m, r.value]))));
    }
    if (update) {
      Ratchets.update(QualityBaseline.improvements(env, baseline[env],
        Object.fromEntries(Object.entries(read).map(([m, r]) => [m, r.value])), only));
      await QualityBaseline.write();
    }
    // Cold play is the health scorecard's (scripts/health): reported here, never failing the gate (the owner).
    return failed && !update ? 1 : 0;
  }
}

if (import.meta.main) {
  const counted = process.argv.find(a => a.startsWith('--counted='))?.slice(10).split(',');
  if (counted) { console.log(JSON.stringify(await Quality.counted(counted))); process.exit(0); }
  process.exit(await Quality.run(process.argv.slice(2)));
}
