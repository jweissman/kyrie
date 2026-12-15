import { MissionExit } from './exit';
import { HealthPace } from './pace';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FeatureCoverage } from '../features/coverage';
import { ColdPlay } from './cold-play';
import { Hypotheses, type Judged } from './hypotheses';
import { PerformanceSynthesis, type PerformanceRow } from './performance';
import { RepositoryReading, type HealthReading } from './reading';
import { HealthTrees } from './trees';
import { HealthRead, type Snapshot } from './read';
import { HealthScoreModel, type HealthScore, type Move } from './score';

export class HealthReport {
  static history(): Snapshot[] {
    const path = join(HealthRead.root, HealthRead.history);
    if (!existsSync(path)) { return []; }
    return readFileSync(path, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line) as Snapshot)
      .sort((a, b) => a.date.localeCompare(b.date));
  }
  // Each aspect's reading and its coverage in one line: represented of all, met, wanted, failing, bugs (an aspect
  // with no capabilities at all reads nothing asked; a snapshot from before the feature files, its reading alone).
  static features(snapshot: Snapshot): string[] {
    return snapshot.components.feature.aspects.map(a => {
      const k = snapshot.features?.find(f => f.n === a.id);
      return `  ${a.id} ${a.name}: ${a.value === null ? 'nothing asked' : this.number(a.value)}`
        + (k ? ` (${FeatureCoverage.said(k)})` : a.value === null ? '' : ` (${a.met}/${a.eligible})`);
    });
  }
  static number(n: number): string { return n.toFixed(2).replace(/\.?0+$/, ''); }
  static sources(snapshot: Snapshot, paths: string[]): string {
    return paths.map(path => {
      const sha = snapshot.sources[path];
      if (!sha) { throw new Error(`Missing health source hash: ${path}`); }
      return `${path}@${sha}`;
    }).join(', ');
  }
  static headline(snapshot: Snapshot): string {
    const s = snapshot.components;
    return s.verified ? this.number(s.headline) : `unverified (provisional ${this.number(s.headline)})`;
  }
  // The headline's parts, as its weights say them.
  static weighed(): string[] {
    const e = HealthTrees.weights(HealthTrees.all.find(t => t.cold)!), g = HealthTrees.weights(HealthTrees.all[1]!);
    const w = HealthTrees.weights(HealthTrees.all[2]!);
    return ['the headline: the sum of the three trees\' thirds, each tree less what it pays',
      `Experience ${e.owner} × the owner's verdict of play (ten a point of fun) + ${e.cold} × cold play + `
        + `${e.acceptance} × acceptance, no better than the verdict; Game ${g.performance} × performance against `
        + `its targets + ${g.acceptance} × the experience gate; World ${w.acceptance} × the world gate; coverage is `
        + 'no part of any tree (the Features section)',
      `cold play counts above ${HealthTrees.floor}: each round's (total − ${HealthTrees.floor}) / `
        + `${100 - HealthTrees.floor}, so 75 reads 37.5`];
  }
  // Each tree's parts and what it pays, as the headline is summed from them.
  static trees(s: HealthScore): string[] {
    if (!s.trees) { return ['Trees: none (a snapshot from before them)']; }
    return ['Trees (each 0 to 100; the headline the sum of their thirds):', ...s.trees.map(t => `  ${t.name} `
      + `${this.number(t.value)}: ${t.cold === null ? '' : `cold play ${this.number(t.cold)}, `}`
      + `${t.performance === null ? '' : `performance ${this.number(t.performance)}, `}acceptance ${t.acceptance.value === null
        ? 'not read' : this.number(t.acceptance.value)}; −${t.p1} P1s, −${t.debt} ratchets`
      + `${t.cold === null ? '' : `, −${this.number(t.start)} start`}${t.engine ? `; the engine's ratchets `
        + `−${t.engine.cost}` : ''}`)];
  }
  // Each acceptance instrument's share held, and each measure that does not hold.
  static acceptance(s: HealthScore): string[] {
    const a = s.acceptance;
    if (!a) { return ['Acceptance: not read (a snapshot from before the component)']; }
    return [`Acceptance: ${a.value === null ? 'no reading, no instrument read' : this.number(a.value)}`,
      '  Each instrument\'s share of its measures that hold, as the instrument itself judges them; the instruments read',
      '  are weighted alike, one not read is said and left out.',
      ...a.instruments.flatMap(i => [`  ${i.name}: ${i.value === null ? 'not read' : `${this.number(i.value)} `
        + `(${i.held}/${i.measures.length})`}; ${i.source}`,
      ...i.measures.filter(m => !m.holds).map(m => `    does not hold: ${m.label}: ${m.said}`)])];
  }
  // Every performance measure the project holds, against its target (scripts/health/performance.ts).
  static performance(rows: PerformanceRow[]): string[] {
    return ['Performance (outside the score but for the start\'s penalty: a point a second past one):',
      ...rows.map(r => `  ${r.label}: ${PerformanceSynthesis.said(r)} against ${PerformanceSynthesis.target(r)}, `
        + `${r.status}; ${r.source}`)];
  }
  // The hypotheses ledger (doc/architecture/hypotheses.json): each bet where it stands, and the running hit rate.
  static hypotheses(judged: Judged[]): string[] {
    return [`Hypotheses: ${Hypotheses.rate(judged)} (${Hypotheses.file})`, ...judged.map(j => `  ${Hypotheses.said(j)}`)];
  }
  static moves(moves: Move[]): string[] {
    return ['Quickest gains (gain for effort; effort counts the work each names: unmet pins, open rows, a count):',
      ...moves.map(m => `  ${m.text}: +${this.number(m.points)} raw points, +${this.number(m.net)} after clamp; `
        + `effort ${m.effort} (${m.basis}); ${m.why}`),
      ...moves.length ? [] : ['  none currently identified']];
  }
  static reasons(previous: Snapshot, current: Snapshot): string[] {
    const old = previous.components, now = current.components, reasons: string[] = [];
    for (const r of old.cold.rounds) {
      if (now.cold.value < old.cold.value && !now.cold.rounds.some(n => n.session === r.session)
        && (ColdPlay.date(current.date) - ColdPlay.date(r.date)) / ColdPlay.day >= 21) {
        reasons.push(`cold-play round ${r.date} ${r.kind} expired`);
      }
    }
    if (now.cold.value < old.cold.value && !reasons.length) { reasons.push('the cold-play mean fell'); }
    for (const d of now.p1.defects) {
      const before = old.p1.defects.find(x => x.id === d.id);
      if (before && d.cost > before.cost) {
        reasons.push(`${d.id} ${before.cost === 0 ? 'passed its grace' : 'aged'} (${before.cost} → ${d.cost})`);
      } else if (!before && d.cost) { reasons.push(`${d.id} added ${d.cost} P1 age cost`); }
    }
    for (const r of now.debt.ratchets) {
      const before = old.debt.ratchets.find(x => x.id === r.id);
      if (r.count > 0 && (before?.count ?? 0) === 0) {
        reasons.push(`${r.name} rose (${before?.count ?? 0} → ${r.count})`);
      }
    }
    for (const i of now.acceptance?.instruments ?? []) {
      const before = old.acceptance?.instruments.find(x => x.id === i.id);
      if (before && i.value !== null && before.value !== null && i.value < before.value) {
        reasons.push(`${i.name} fell (${this.number(before.value)} → ${this.number(i.value)})`);
      }
    }
    for (const a of now.feature.aspects) {
      const before = old.feature.aspects.find(x => x.id === a.id);
      if (before && a.value !== null && before.value !== null && a.value < before.value) {
        reasons.push(`aspect ${a.id} feature health fell`);
      }
    }
    return reasons.length ? reasons : ['the component mix changed'];
  }
  static trend(previous: Snapshot[], current: Snapshot): string[] {
    const last = previous.at(-1), out = ['Trend (most recent snapshots):',
      ...previous.slice(-5).map(s => `  ${s.date} ${s.sha.slice(0, 12)} ${this.headline(s)}`),
      `  ${current.date} ${current.sha.slice(0, 12)} ${this.headline(current)}`];
    if (last && current.components.headline < last.components.headline) {
      out.push(`  fell: ${this.reasons(last, current).join('; ')}`);
    }
    return out;
  }
  // read: what it reads of the repository beyond the snapshot (HealthReading), the repository's own unless given.
  static render(snapshot: Snapshot, previous: Snapshot[],
    read: HealthReading = new RepositoryReading(HealthRead.root)): string[] {
    const s = snapshot.components, out = [...MissionExit.said().slice(0, 1),
      `P0 release blockers: ${s.p0.length ? s.p0.join(', ') : 'none'}`,
      `Project health: ${this.headline(snapshot)}`,
      ...this.weighed().map(l => `  ${l}`),
      ...this.trees(s),
      `Cold play: ${this.number(s.cold.value)}${s.cold.rounds.length ? `, the rounds' mean ${this.number(s.cold.mean)} `
        + `judged above ${HealthTrees.floor}` : ' (no rounds; provisional zero)'}`,
      ...s.cold.rounds.map(r => `  ${r.date} ${r.kind}, ${r.rubric.id} v${r.rubric.version}, ${r.sha}, ${r.total}`),
      `  source: ${this.sources(snapshot, ['scripts/health/cold-play.ts',
        ...s.cold.rounds.map(r => `${ColdPlay.directory}/${r.date}-${r.kind}.json`)])}`,
      `Feature health: ${s.feature.value === null ? 'no reading, nothing asked of any aspect'
        : this.number(s.feature.value)}`,
      `  source: ${this.sources(snapshot, ['doc/architecture/feature-map.json', 'doc/architecture/feature-census.json'])}`,
      '  Each aspect is the share of its capabilities with a representative: a met scenario of its feature file',
      '  (doc/features) whose proof holds (its spec and test declared, in no quarantine, not failing on its last',
      '  run here). Every capability is due; the aspects are weighed alike.',
      ...this.features(snapshot),
      ...this.acceptance(s),
      `P1 age cost: −${s.p1.cost}`,
      `  source: ${this.sources(snapshot, ['doc/architecture/open-register.md',
        'doc/architecture/register-kinds.json', 'doc/architecture/mission-22/planning.json'])}`,
      `  filing-day history: ${snapshot.historyReferences.yesterday}`,
      '  Dates come from the first date in the status; a row first filed today costs nothing, even if undated.',
      ...s.p1.defects.filter(d => d.cost || !d.date).map(d => `  ${d.id}: ${d.days === null ? 'undated' : `${d.days} days`}`
        + `, −${d.cost}${d.newToday ? ' (filed today)' : ''}`),
      `Zero-target ratchets: −${s.debt.cost} (recorded CI ratchets, except the live eligible slice P1 count)`,
      `  sources: ${this.sources(snapshot, Object.keys(snapshot.sources).filter(path =>
        path.endsWith('-baseline.json') || path === 'scripts/health/zero-targets.json'
        || path === 'scripts/quality/baseline.json' || path === 'scripts/quantity/baseline.json'))}`,
      ...s.debt.ratchets.filter(r => r.count > 0).map(r => `  ${r.name}: ${r.count}`
        + (r.recorded === undefined ? '' : ` (CI P0/P1 baseline ${r.recorded}; excludes P0 and today's filings)`)),
      ...this.moves(s.moves), ...this.trend(previous, snapshot), 'Source blob SHAs:',
      ...Object.entries(snapshot.sources).map(([path, sha]) => `  ${path}: ${sha}`),
      `  measured checkout: ${snapshot.sha}`,
      `World start (charged, the rest of performance aside): ${HealthScoreModel.said(s.start)}, from ${s.start.source}`,
      ...this.performance(read.performance()), ...HealthPace.said(read.pace(snapshot.date)),
      ...this.hypotheses(read.hypotheses()),
    ];
    return out;
  }
  // The evidence (sources: every hash and each row's age) or the summary a person reads; CI's step summary is always
  // given the evidence.
  // full: the trees in full, every ratchet, the gains and the trend (HealthSummary); else the compact default
  // (HealthCompact: the overall numbers, performance against its targets, the largest drivers each way).
  static async run(record = true, sources = true, coloured = false, full = false): Promise<string[]> {
    const previous = this.history(), date = new Date().toISOString().slice(0, 10), snapshot = HealthRead.snapshot(date);
    const lines = this.render(snapshot, previous);
    const { HealthSummary } = await import('./summary'), { HealthCompact } = await import('./compact');
    const shown = sources ? lines : full ? HealthSummary.render(snapshot, previous, coloured)
      : HealthCompact.render(snapshot, previous, coloured);
    if (record) { appendFileSync(join(HealthRead.root, HealthRead.history), `${JSON.stringify(snapshot)}\n`); }
    if (process.env.GITHUB_STEP_SUMMARY) {
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Project health\n\n\`\`\`\n${lines.join('\n')}\n\`\`\`\n`);
    }
    return shown;
  }
}
