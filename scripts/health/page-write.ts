#!/usr/bin/env bun
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { HealthPage, type HealthDoc, type Reading } from './page';
import { ChangeCost } from './change-cost';
import { Played } from './played';
import { StatusBlock } from './status-block';
import { SoakReading } from '../soak/reading';
import { RegisterTickets } from '../register-tickets';

// The health page's writer (scripts/health/page.ts reads it): each reading the evidence gives, merged into
// doc/architecture/health.json, and health.md written from it. What the tree itself holds is read every time (the
// owner's last verdict, the cold-play rounds, the register's defects, the feature files, the parity and the ratchets'
// kept counts, the exit conditions); the gates' readings only where they are given: QUALITY_READINGS (the experience
// gate's), QUANTITY_READINGS (the world gate's verdicts, comma-separated files), ATLAS_READINGS (the Atlas census's
// strict pass), OPENING_READINGS (the first quarter hour's walks, scripts/health/opening.ts), SOAK_HISTORY (the
// long-horizon runs kept, scripts/soak). A reading not given tonight keeps its last line and its date, and so ages
// into "not measured since".
//   bun scripts/health/page-write.ts [--by "nightly run 123"] [--at <ISO time the readings were made>]
interface Row { id: string; label: string; kind?: string; value: number | null; ok: boolean }
interface Kept { at?: string; rows?: Row[] }
interface Goal { goal: number; zero: number; source: string }
type Env = Record<string, string | undefined>;

export class HealthPageWriter {
  // A nightly reading is fresh for two days (a missed night is still said); a round of cold play for three weeks, as
  // the old meter counted it; the owner's verdict for two.
  static readonly nightly = 2;
  // When the gates' readings given were read: now, or what --at says (a night's readings written after it).
  static stamp = '';
  static json(path: string | undefined): unknown {
    return path && existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) as unknown : null;
  }
  static list(xs: string[], most = 3): string {
    const shown = xs.slice(0, most), rest = xs.length - shown.length;
    return shown.join('; ') + (rest > 0 ? `; and ${rest} more` : '');
  }
  // The world gate's held measures (its reports aside), split (OR-7493): its targets (scripts/quantity/targets.json),
  // each with a real goal, scored together by how near their goals they are (World); and its guards, every other
  // band or ratchet, the status quo held pass or fail (Guards, under Trust). And the three it reports of a life's days.
  static readonly targets = 'scripts/quantity/targets.json';
  static world(files: string[], by: string, root = join(import.meta.dir, '../..')): Record<string, Reading> {
    const kept = files.map(f => this.json(f) as Kept | null).filter((k): k is Kept => !!k?.rows);
    if (!kept.length) { return {}; }
    const at = kept.map(k => k.at ?? new Date().toISOString()).sort()[0]!, from = `world gate, ${by}`;
    const rows = new Map<string, Row>();
    for (const r of kept.flatMap(k => k.rows!)) { if (r.value !== null || !rows.has(r.id)) { rows.set(r.id, r); } }
    const goals = (this.json(join(root, this.targets)) as { targets: Record<string, Goal> } | null)?.targets ?? {};
    const all = [...rows.values()], held = all.filter(r => r.kind !== 'report' && r.value !== null);
    const guards = held.filter(r => !goals[r.id]), aimed = held.filter(r => goals[r.id]);
    const out = guards.filter(r => !r.ok).map(r => `${this.label(r.label)} at ${r.value}`);
    const near = aimed.map(r => ({ r, n: this.toward(r.value!, goals[r.id]!) }));
    const readings: Record<string, Reading> = {
      guards: { said: `${guards.length - out.length} of ${guards.length} world-gate guards hold`
        + `${out.length ? `; out: ${this.list(out)}` : ''}`, at, from, fresh: this.nightly },
      ...near.length ? { world: { said: `${near.length} world-gate targets at ${this.mean(near.map(x => x.n))} of 100 `
        + `toward their goals; ${this.list([...near].sort((a, b) => a.n - b.n).map(({ r, n }) =>
          `${this.label(r.label)} ${r.value}, its goal ${goals[r.id]!.goal} (${n})`))}`, at, from, fresh: this.nightly,
      score: this.mean(near.map(x => x.n)) } } : {} };
    for (const id of ['daily', 'exposure', 'novelty']) {
      const r = rows.get(id);
      if (r && r.value !== null) {
        readings[id] = { said: this.said(id, r), at, from, fresh: this.nightly };
      }
    }
    return readings;
  }
  // A target's nearness to its goal out of 100: linear from the reading that scores nothing to the goal, at most whole.
  static toward(value: number, g: Goal): number {
    const span = g.goal - g.zero;
    return span ? Math.round(100 * Math.min(1, Math.max(0, (value - g.zero) / span))) : value === g.goal ? 100 : 0;
  }
  static mean(xs: number[]): number { return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0; }
  // No gamebreaker in the first quarter hour (scripts/health/opening.ts): its walks' count of P0/P1-class failures.
  static opening(path: string | undefined, by: string): Record<string, Reading> {
    const o = this.json(path) as { at: string; presses: number; walks: string[];
      broken: { walk: string; press: number; kind: string }[] } | null;
    if (!o?.walks) { return {}; }
    const kinds = [...new Set(o.broken.map(b => b.kind))], bad = new Set(o.broken.map(b => b.walk));
    return { opening: { said: `${o.walks.length - bad.size} of ${o.walks.length} walks free of gamebreakers in their `
      + `first ${o.presses} presses; ${o.broken.length} found${kinds.length ? ` (${kinds.join(', ')}: `
        + `${this.list(o.broken.map(b => `${b.walk} at ${b.press}`))})` : ''}`, at: o.at,
    from: `the opening walks, ${by}`, fresh: this.nightly } };
  }
  static said(id: string, r: Row): string {
    const held = r.kind === 'report' ? 'reported, not held' : r.ok ? 'within its band' : 'out of its band';
    return id === 'daily' ? `${r.value} a game day off the core loop, the census walks pooled (${held})`
      : id === 'exposure' ? `${r.value} of the five Atlas colours both offered and taken, the median walk `
        + `(${held})` : `${r.value} words not seen before in the second hour of play, the median walk `
          + `(${held})`;
  }
  static async quality(path: string | undefined, root: string, by: string, env: Env):
    Promise<Record<string, Reading>> {
    const readings = this.json(path) as Record<string, number | null> | null;
    if (!readings) { return {}; }
    const { Acceptance } = await import('./acceptance'), { PerformanceSynthesis } = await import('./performance');
    const where = env.CI ? 'ci' : 'local', at = this.stamp, from = `experience gate, ${by}`;
    const base = (this.json(join(root, Acceptance.quality)) as Record<string, Record<string, number>> | null)?.[where];
    const q = Acceptance.ofQuality(readings, base ?? {}, where), out = q.measures.filter(m => !m.holds);
    const perf = PerformanceSynthesis.rows(root, { ...env, QUALITY_READINGS: path })
      .filter(r => r.target !== null && r.source === 'the experience gate tonight');
    const unmet = perf.filter(r => r.status !== 'met').map(r => `${this.label(r.label)} `
      + `${PerformanceSynthesis.said(r)} against ${PerformanceSynthesis.amount(r.target!, r.unit)}`);
    return {
      quality: { said: `${q.measures.length - out.length} of ${q.measures.length} measures within their bands`
        + (out.length ? `; out: ${this.list(out.map(m => `${this.label(m.label)} ${m.said
          .replace(/ \(baseline [^)]*\)$/, '')}`))}` : ''),
      at, from, fresh: this.nightly },
      performance: { said: `${perf.length - unmet.length} of ${perf.length} of BRIEF.md §4's targets met`
        + (unmet.length ? `; ${this.list(unmet)}` : ''), at, from, fresh: this.nightly,
      ...perf.length ? { score: this.nearness(perf) } : {}, numbers: this.numbers(readings) },
    };
  }
  // The gate's numbers as read tonight, each finite one, kept on the health page for a local reading (OR-9223).
  static numbers(readings: Record<string, number | null>): Record<string, number> {
    return Object.fromEntries(Object.entries(readings).filter((e): e is [string, number] => typeof e[1] === 'number'
      && Number.isFinite(e[1])));
  }
  // How the Atlas census's reading begins where its strict pass holds (read again by the exit conditions).
  static readonly holds = 'the strict pass holds';
  static atlas(path: string | undefined, by: string): Record<string, Reading> {
    const a = this.json(path) as { passed: boolean; strict: boolean; bare: number; unjustified: number;
      error?: string } | null;
    if (!a?.strict) { return {}; }
    const said = a.error ? `the strict pass failed to run: ${a.error.slice(0, 80)}`
      : `${a.passed ? this.holds : 'the strict pass fails'}: ${a.bare} coloured claims of the first act `
        + `without a ground, ${a.unjustified} unjustified`;
    return { atlas: { said, at: this.stamp, from: `Atlas census, ${by}`, fresh: this.nightly } };
  }
  // The long-horizon runs kept (SOAK_HISTORY, the soak workflow's history: scripts/soak), the longest life of each
  // calling read over them, dated by the last run: a reading, never scored.
  static soak(path: string | undefined): Record<string, Reading> {
    const runs = path ? SoakReading.read(path) : [], said = SoakReading.said(runs), last = runs.at(-1);
    return said && last ? { soak: { said, at: last.at, from: `the soak's runs to run ${last.run}`, fresh: this.nightly } }
      : {};
  }
  // What the tree holds, read now.
  static async tree(root: string): Promise<Record<string, Reading>> {
    const at = new Date().toISOString(), sha = this.git(root), from = `the tree at ${sha}`;
    const { HealthRead } = await import('./read');
    const { PlanningInstruments } = await import('../planning-instruments'), { Features } = await import('../features');
    const { MissionExit } = await import('./exit');
    const out: Record<string, Reading> = {};
    const verdict = HealthRead.verdict();
    if (verdict) {
      out.verdict = { said: `the owner's last verdict of play is ${verdict.fun} of 10, `
        + `${verdict.fifth ? 'with' : 'and no'} fifth expedition made willingly`, at: verdict.date,
      from: 'doc/architecture/owner-verdicts.jsonl', fresh: 14 };
    }
    const today = at.slice(0, 10);
    out.cold = { said: MissionExit.cold(today), at, from, fresh: this.nightly };
    const cost = ChangeCost.said(ChangeCost.read(root));
    if (cost) { out.change = { said: cost, at, from: 'first-parent git history, ' + from, fresh: this.nightly }; }
    const played = Played.read(root);
    if (played.length) {
      out.played = { said: played.join('. '), at, from: 'rendered v3 logs, ' + from, fresh: this.nightly };
    }
    const rows = PlanningInstruments.placed().filter(r => r.kind === 'defect' && r.slice);
    out.defects = { said: `${rows.filter(r => r.pri === 'P0').length} P0 and ${rows.filter(r => r.pri === 'P1').length} `
      + 'P1 open in the supported slice', at, from, fresh: this.nightly };
    // Breadth (OR-7493): the map's capabilities with a representative and no P0 or P1 open against them, of all.
    const covered = Features.covered(), grave = this.grave();
    const clear = covered.filter(c => c.represented && !grave.has(c.id));
    out.features = { said: `${clear.length} of ${covered.length} capabilities have a met scenario whose proof holds `
      + `and no P0 or P1 open against them (${covered.filter(c => c.represented).length} represented, `
      + `${covered.filter(c => grave.has(c.id)).length} with one open)`, at, from, fresh: this.nightly };
    const targets = JSON.parse(readFileSync(join(root, HealthRead.targets), 'utf8')) as Parameters<
      typeof HealthRead.ratchets>[0];
    const ratchets = HealthRead.ratchets(targets);
    const [offer, focus] = ['offer-parity', 'focus-parity'].map(id => ratchets.find(r => r.id === id)?.count ?? 0);
    out.parity = { said: `the clients diverge ${offer} times on what they offer and ${focus} on focus and questions, `
      + 'of zero allowed', at, from, fresh: this.nightly };
    const debt = ratchets.filter(r => r.count > 0 && !/parity|slice/.test(r.id));
    out.debt = { said: debt.length ? debt.map(r => `${r.name.toLowerCase()} ${r.count}`).join(', ')
      : 'every ratchet held toward zero is at zero', at, from, fresh: this.nightly };
    const cs = MissionExit.conditions(today);
    out.exit = { said: `${cs.filter(c => c.proved).length} of M22-beta's ${cs.length} exit conditions structurally `
      + `proved, ${cs.filter(c => c.human).length} accepted by a human`, at, from, fresh: this.nightly };
    return out;
  }
  // The capabilities a P0 or P1 is open against.
  static grave(): Set<string> {
    return new Set(RegisterTickets.rows(RegisterTickets.text()).filter(r => r.capability
      && RegisterTickets.live.includes(r.state) && /^P[01]$/.test(r.pri)).map(r => r.capability!));
  }
  // How near its targets the speed is, out of 100: each target's share met (the target over the reading, at most
  // one), averaged; a reading at twice its target scores half, so that progress toward one shows before it is met.
  static nearness(rows: { target: number | null; reading: number | null }[]): number {
    const shares = rows.filter(r => r.target && r.reading).map(r => Math.min(1, r.target! / r.reading!));
    return shares.length ? Math.round(100 * shares.reduce((a, b) => a + b, 0) / shares.length) : 0;
  }
  // A measure's label as a sentence carries it: lower case, its unit's aside dropped.
  static label(label: string): string {
    return label.replace(/\s*\((headless )?ms\)/, '').replace(/^\d+\.\s*/, '').replace(/^./, c => c.toLowerCase());
  }
  static git(root: string): string {
    try {
      return execFileSync('git', ['rev-parse', '--short=9', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
    } catch { return 'an unknown revision'; }
  }
  // Only a full night supplies a verdict. Targeted reruns cannot clear an earlier red.
  static funnel(verdict: string | undefined, by: string, at: string): Record<string, Reading> {
    if (!verdict) { return {}; }
    const said = verdict === 'green' ? 'all stages passed' : verdict === 'unavailable'
      ? 'stage results unavailable' : `failed stages include ${verdict}`;
    return { funnel: { said, at, from: by, fresh: this.nightly } };
  }
  static async write(root: string, by: string, env: Env = process.env, at = new Date().toISOString()):
    Promise<HealthDoc> {
    this.stamp = at;
    const was = HealthPage.read(root), files = (env.QUANTITY_READINGS ?? '').split(',').filter(Boolean);
    const doc: HealthDoc = { written: new Date().toISOString(), by, readings: { ...was?.readings ?? {},
      ...this.funnel(env.NIGHTLY_FUNNEL, by, at),
      ...await this.tree(root), ...await this.quality(env.QUALITY_READINGS, root, by, env),
      ...this.world(files, by, root), ...this.atlas(env.ATLAS_READINGS, by),
      ...this.opening(env.OPENING_READINGS, by), ...this.soak(env.SOAK_HISTORY) } };
    const { MissionGates } = await import('./gates');
    doc.gates = MissionGates.all();
    doc.gatesAt = doc.written;
    const { Tracks } = await import('./tracks');
    doc.tracks = Tracks.all(doc.written, was?.tracks);
    writeFileSync(join(root, HealthPage.json), `${JSON.stringify(doc, null, 1)}\n`);
    writeFileSync(join(root, HealthPage.md), HealthPage.markdown(doc));
    StatusBlock.write(root, doc);
    return doc;
  }
  static option(args: string[], name: string): string | undefined {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  }
  static async main(args: string[]): Promise<number> {
    const root = join(import.meta.dir, '../..');
    const doc = await this.write(root, this.option(args, '--by') ?? 'a local run', process.env, this.option(args, '--at'));
    console.log(HealthPage.render(doc).join('\n'));
    if (process.env.GITHUB_STEP_SUMMARY) {
      writeFileSync(process.env.GITHUB_STEP_SUMMARY, `${HealthPage.markdown(doc)}\n`, { flag: 'a' });
    }
    return 0;
  }
}

if (import.meta.main) { process.exit(await HealthPageWriter.main(process.argv.slice(2))); }
