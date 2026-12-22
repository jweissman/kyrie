import { PerformanceSynthesis } from './performance';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Glob } from 'bun';
import { FeatureMap } from '../feature-map';
import { Features } from '../features';
import { FeatureCoverage, type AspectCoverage, type Covered } from '../features/coverage';
import { PlanningInstruments } from '../planning-instruments';
import { RegisterKinds } from '../register-kinds';
import { RegisterTickets, type Row } from '../register-tickets';
import { Acceptance } from './acceptance';
import type { Verdict } from './trees';
import { ColdPlay } from './cold-play';
import type { TreeId } from './trees';
import { HealthScoreModel, type AspectInput, type HealthInput, type HealthScore, type Ratchet,
  type StartReading } from './score';

interface Target { id: string; name: string; path: string; field: string; why: string; tree?: TreeId; engine?: boolean;
  sumPrefix?: boolean }
interface Reference { sha: string; ids: Set<string>; rows: Row[]; kinds: ReturnType<typeof RegisterKinds.read>;
  sources: Record<string, string> }
export interface Snapshot {
  date: string;
  sha: string;
  sources: Record<string, string>;
  historyReferences: { grace: string; yesterday: string };
  components: HealthScore;
  // The map's coverage by aspect, from the feature files (none in a snapshot recorded before 29 November).
  features?: AspectCoverage[];
}

export class HealthRead {
  static readonly root = RegisterTickets.root;
  static readonly targets = 'scripts/health/zero-targets.json';
  static readonly history = 'doc/architecture/health-history.jsonl';
  static readonly verdicts = 'doc/architecture/owner-verdicts.jsonl';
  // The owner's last verdict of play, the file's last line (none, none read).
  static verdict(): Verdict | null {
    const path = join(this.root, this.verdicts);
    if (!existsSync(path)) { return null; }
    const last = readFileSync(path, 'utf8').trim().split('\n').filter(Boolean).at(-1);
    return last ? JSON.parse(last) as Verdict : null;
  }
  static readonly quality = 'scripts/quality/baseline.json';
  // A new world's start as the experience gate measured it, never timed here: the readings this run's gate wrote
  // (QUALITY_READINGS, set by the nightly's quality job), else the CI baseline kept from a night's reading.
  static start(root = this.root): StartReading | null {
    const night = process.env.QUALITY_READINGS;
    if (night && existsSync(night)) {
      const ms = (JSON.parse(readFileSync(night, 'utf8')) as Record<string, unknown>).start;
      if (typeof ms === 'number' && Number.isFinite(ms)) { return { ms, source: 'the experience gate\'s reading tonight' }; }
    }
    const path = join(root, this.quality);
    const ms = existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as { ci?: { start?: unknown } }).ci?.start
      : undefined;
    return typeof ms === 'number' && Number.isFinite(ms) ? { ms, source: `${this.quality}, ci.start` } : null;
  }
  static git(args: string[], root = this.root): string {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();
  }
  static blob(data: string | Buffer): string {
    const bytes = Buffer.from(data);
    return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
  }
  static before(date: string, root = this.root): Reference {
    const sha = this.git(['rev-list', '--first-parent', '-1', `--before=${date}T00:00:00Z`, 'HEAD'], root);
    if (!sha) { throw new Error(`No register history before ${date}; fetch enough Git history to cover the grace period`); }
    const sources: Record<string, string> = {};
    const files = [...RegisterTickets.history, RegisterKinds.file];
    // A file not there at the revision (the buglist before 29 November, the record in full after 28 December) reads as
    // empty and is not a source.
    const contents = files.map(file => {
      let data: string;
      try {
        data = execFileSync('git', ['show', `${sha}:${file}`], { cwd: root, encoding: 'utf8',
          maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
      } catch { return ''; }
      sources[`${sha}:${file}`] = this.blob(data);
      return data;
    });
    const rows = RegisterTickets.rows(contents.slice(0, -1).join('\n\n'));
    const kinds = JSON.parse(contents.at(-1) || '{"rows":{},"blockedBy":{}}') as ReturnType<typeof RegisterKinds.read>;
    return { sha, sources, rows, kinds, ids: new Set(rows.map(row => row.id)) };
  }
  static field(value: unknown, path: string): unknown {
    for (const key of path ? path.split('.') : []) {
      if (!value || typeof value !== 'object' || !(key in value)) { throw new Error(`Missing ratchet field ${path}`); }
      value = (value as Record<string, unknown>)[key];
    }
    return value;
  }
  static sumPrefix(value: unknown, prefix: string): number {
    const entries = Object.entries(value as Record<string, { value: number }>)
      .filter(([key]) => key.startsWith(`${prefix}.`));
    // A family with no line is held at none (RatchetMerge.none); a ledger with no line at all was not read.
    if (!Object.keys(value as object).length
      || entries.some(([, entry]) => !entry || !Number.isFinite(entry.value) || entry.value < 0)) {
      throw new Error(`Missing or invalid ratchet family ${prefix}`);
    }
    return entries.reduce((sum, [, entry]) => sum + entry.value, 0);
  }
  static ratchets(targets: Target[]): Ratchet[] {
    if (new Set(targets.map(t => t.id)).size !== targets.length
      || new Set(targets.map(t => t.name)).size !== targets.length
      || new Set(targets.map(t => `${t.path}\0${t.field}`)).size !== targets.length) {
      throw new Error('Duplicate zero-target ratchet');
    }
    return targets.map(t => {
      if (!t.id || !t.name || !t.why || !t.path) { throw new Error('Incomplete zero-target ratchet'); }
      const json: unknown = JSON.parse(readFileSync(join(this.root, t.path), 'utf8'));
      const value = t.sumPrefix ? this.sumPrefix(json, t.field) : this.field(json, t.field);
      const count = Array.isArray(value) ? value.length : value;
      if (typeof count !== 'number' || !Number.isFinite(count) || count < 0) {
        throw new Error(`Invalid ratchet ${t.id} in ${t.path}`);
      }
      return { id: t.id, name: t.name, why: t.why, count, ...t.tree ? { tree: t.tree } : {},
        ...t.engine ? { engine: true } : {} };
    });
  }
  // Each aspect's capabilities, every one due (the first principle of housekeeping, doc/architecture/registers.md:
  // every capability on the map has a representative), each met where it has one: a met scenario of its feature file
  // whose proof holds. What meeting it would take: its proofs that do not hold, and its wanted scenarios and bugs.
  static aspects(covered: Covered[] = Features.covered()): AspectInput[] {
    return FeatureMap.tree().map(aspect => ({ id: aspect.n, name: aspect.name, capabilities:
      covered.filter(c => c.aspect === aspect.n).map(c => ({ id: c.id, title: c.title, due: true, met: c.represented,
        named: c.met, unmet: c.failing.map(f => f.why), open: [`${c.wanted} wanted`, `${c.bugs} bugs`] })) }));
  }
  // The position of the aspect a row's capability is in (FeatureMap.placed), which says the tree it pays in.
  static aspectOf(row: { what: string; feature: string }, tree = FeatureMap.tree()): { aspect?: number } {
    const cap = FeatureMap.placed(row, tree.flatMap(a => a.sections.flatMap(s => s.capabilities)));
    const at = cap ? tree.findIndex(a => a.sections.some(s => s.capabilities.some(c => c.id === cap.id))) : -1;
    return at < 0 ? {} : { aspect: at };
  }
  static paths(targets: Target[]): string[] {
    const atlas = FeatureMap.read();
    const features = [...new Glob('test/features/*/*.pin.test.ts').scanSync(this.root)];
    const experience = atlas.experience.flatMap(family => Object.keys(family.specs).map(file => `${file}.test.ts`));
    const evidence = [ColdPlay.directory + '/*.json', ColdPlay.judgedIn + '/*/{judge.md,about.txt}',
      ColdPlay.kinds + '/*.md'].flatMap(p => [...new Glob(p).scanSync(this.root)]);
    return [...new Set([this.targets, ...targets.map(t => t.path), ...RegisterTickets.files,
      'doc/architecture/feature-map.json', 'doc/architecture/features.json', RegisterKinds.file,
      Features.census, 'scripts/features.ts', 'scripts/features/coverage.ts', 'scripts/features/file.ts',
      'doc/architecture/mission-22/planning.json', 'scripts/feature-map.ts', 'scripts/planning-instruments.ts',
      'scripts/planning-views.ts', 'scripts/register-kinds.ts', 'scripts/register-tickets.ts',
      'scripts/health/acceptance.ts', 'scripts/health/cold-play.ts', 'scripts/health/read.ts',
      'scripts/health/hypotheses.ts', 'scripts/health/performance.ts', 'doc/architecture/hypotheses.json', 'scripts/health/report.ts', 'scripts/health/score.ts',
      'scripts/health/trees.ts', 'scripts/performance/readings.json',
      this.quality, 'scripts/quality/bands.ts',
      ...features, ...experience, ...evidence])].sort();
  }
  static snapshot(date: string): Snapshot {
    const day = ColdPlay.date(date);
    if (!Number.isFinite(day)) { throw new Error(`Invalid health date ${date}`); }
    const cutoff = new Date(day - 6 * ColdPlay.day).toISOString().slice(0, 10);
    const grace = this.before(cutoff), yesterday = this.before(date);
    const targets = JSON.parse(readFileSync(join(this.root, this.targets), 'utf8')) as Target[];
    const rows = PlanningInstruments.placed().filter(r => r.kind === 'defect' && r.slice), tree = FeatureMap.tree();
    const covered = Features.covered();
    const input: HealthInput = { date, rounds: ColdPlay.judged(this.root), aspects: this.aspects(covered),
      p0: rows.filter(r => r.pri === 'P0').map(r => r.id),
      p1: rows.filter(r => r.pri === 'P1').map(r => ({ id: r.id, status: r.status,
        existedYesterday: yesterday.ids.has(r.id), ...this.aspectOf(r, tree) })), ratchets: this.ratchets(targets),
      start: this.start(),
      acceptance: Acceptance.read(this.root), verdict: this.verdict(),
      performance: PerformanceSynthesis.rows(this.root) };
    const sources = Object.fromEntries(this.paths(targets)
      .map(path => [path, this.blob(readFileSync(join(this.root, path)))]));
    return { date, sha: this.git(['rev-parse', 'HEAD']), sources: { ...sources, ...grace.sources, ...yesterday.sources },
      historyReferences: { grace: grace.sha, yesterday: yesterday.sha }, components: HealthScoreModel.compute(input),
      features: FeatureCoverage.aspects(covered) };
  }
}
