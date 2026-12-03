#!/usr/bin/env bun
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { HealthPage, type HealthDoc, type Reading } from './page';
import { StatusBlock } from './status-block';
import { SoakReading } from '../soak/reading';

// The health page's writer (scripts/health/page.ts reads it): each reading the evidence gives, merged into
// doc/architecture/health.json, and health.md written from it. What the tree itself holds is read every time (the
// owner's last verdict, the cold-play rounds, the register's defects, the feature files, the parity and the ratchets'
// kept counts, the exit conditions); the gates' readings only where they are given: QUALITY_READINGS (the experience
// gate's), QUANTITY_READINGS (the world gate's verdicts, comma-separated files), ATLAS_READINGS (the Atlas census's
// strict pass), SOAK_HISTORY (the long-horizon runs kept, scripts/soak). A reading not given tonight keeps its last
// line and its date, and so ages into "not measured since".
//   bun scripts/health/page-write.ts [--by "nightly run 123"] [--at <ISO time the readings were made>]
interface Row { id: string; label: string; kind?: string; value: number | null; ok: boolean }
interface Kept { at?: string; rows?: Row[] }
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
  // The world gate's held measures (its reports aside), and the three it reports of a life's days.
  static world(files: string[], by: string): Record<string, Reading> {
    const kept = files.map(f => this.json(f) as Kept | null).filter((k): k is Kept => !!k?.rows);
    if (!kept.length) { return {}; }
    const at = kept.map(k => k.at ?? new Date().toISOString()).sort()[0]!, from = `world gate, ${by}`;
    const rows = new Map<string, Row>();
    for (const r of kept.flatMap(k => k.rows!)) { if (r.value !== null || !rows.has(r.id)) { rows.set(r.id, r); } }
    const all = [...rows.values()], held = all.filter(r => r.kind !== 'report' && r.value !== null);
    const out = held.filter(r => !r.ok).map(r => `${this.label(r.label)} at ${r.value}`);
    const readings: Record<string, Reading> = { world: { said: `${held.length - out.length} of ${held.length} world-gate `
      + `measures hold${out.length ? `; out: ${this.list(out)}` : ''}`, at, from, fresh: this.nightly } };
    for (const id of ['daily', 'exposure', 'novelty']) {
      const r = rows.get(id);
      if (r && r.value !== null) {
        readings[id] = { said: this.said(id, r), at, from, fresh: this.nightly };
      }
    }
    return readings;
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
      ...perf.length ? { score: this.nearness(perf) } : {} },
    };
  }
  static atlas(path: string | undefined, by: string): Record<string, Reading> {
    const a = this.json(path) as { passed: boolean; strict: boolean; bare: number; unjustified: number;
      error?: string } | null;
    if (!a?.strict) { return {}; }
    const said = a.error ? `the strict pass failed to run: ${a.error.slice(0, 80)}`
      : `${a.passed ? 'the strict pass holds' : 'the strict pass fails'}: ${a.bare} coloured claims of the first act `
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
    const { ColdPlay } = await import('./cold-play'), { HealthRead } = await import('./read');
    const { PlanningInstruments } = await import('../planning-instruments'), { Features } = await import('../features');
    const { MissionExit } = await import('./exit');
    const out: Record<string, Reading> = {};
    const verdict = HealthRead.verdict();
    if (verdict) {
      out.verdict = { said: `the owner's last verdict of play is ${verdict.fun} of 10, `
        + `${verdict.fifth ? 'with' : 'and no'} fifth expedition made willingly`, at: verdict.date,
      from: 'doc/architecture/owner-verdicts.jsonl', fresh: 14 };
    }
    const rounds = ColdPlay.read(root).sort((a, b) => b.date.localeCompare(a.date)), last = rounds[0];
    if (last) {
      out.cold = { said: `the latest round, ${last.kind}'s, scored ${Math.round(last.total)} of 100 on the `
        + `${last.rubric.id} rubric v${last.rubric.version}`, at: last.date, from: ColdPlay.directory, fresh: 21 };
    }
    const rows = PlanningInstruments.placed().filter(r => r.kind === 'defect' && r.slice);
    out.defects = { said: `${rows.filter(r => r.pri === 'P0').length} P0 and ${rows.filter(r => r.pri === 'P1').length} `
      + 'P1 open in the supported slice', at, from, fresh: this.nightly };
    const covered = Features.covered(), represented = covered.filter(c => c.represented).length;
    out.features = { said: `${represented} of ${covered.length} capabilities have a met scenario whose proof holds, `
      + 'which says they can be tested, not that they are good', at, from, fresh: this.nightly };
    const targets = JSON.parse(readFileSync(join(root, HealthRead.targets), 'utf8')) as Parameters<
      typeof HealthRead.ratchets>[0];
    const ratchets = HealthRead.ratchets(targets);
    const [offer, focus] = ['offer-parity', 'focus-parity'].map(id => ratchets.find(r => r.id === id)?.count ?? 0);
    out.parity = { said: `the clients diverge ${offer} times on what they offer and ${focus} on focus and questions, `
      + 'of zero allowed', at, from, fresh: this.nightly };
    const debt = ratchets.filter(r => r.count > 0 && !/parity|slice/.test(r.id));
    out.debt = { said: debt.length ? debt.map(r => `${r.name.toLowerCase()} ${r.count}`).join(', ')
      : 'every ratchet held toward zero is at zero', at, from, fresh: this.nightly };
    const cs = MissionExit.conditions();
    out.exit = { said: `${cs.filter(c => c.proved).length} of M22-beta's ${cs.length} exit conditions structurally `
      + `proved, ${cs.filter(c => c.human).length} accepted by a human`, at, from, fresh: this.nightly };
    return out;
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
  static async write(root: string, by: string, env: Env = process.env, at = new Date().toISOString()):
    Promise<HealthDoc> {
    this.stamp = at;
    const was = HealthPage.read(root), files = (env.QUANTITY_READINGS ?? '').split(',').filter(Boolean);
    const doc: HealthDoc = { written: new Date().toISOString(), by, readings: { ...was?.readings ?? {},
      ...await this.tree(root), ...await this.quality(env.QUALITY_READINGS, root, by, env),
      ...this.world(files, by), ...this.atlas(env.ATLAS_READINGS, by), ...this.soak(env.SOAK_HISTORY) } };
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
