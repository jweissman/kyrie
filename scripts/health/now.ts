#!/usr/bin/env bun
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { Calendar } from '../calendar';
import { PlanningViews } from '../planning-views';
import { RegisterTickets, type Row } from '../register-tickets';
import { SmallLane } from '../small-lane';
import { NightReads, type NightRun } from '../stats/night-reads';
import { Weeks } from '../stats/weeks';
import { ColdRuns } from './cold-runs';
import { MissionExit } from './exit';
import { Lanes, type Fated, type Job, type Ran, type Stands } from './lanes';
import { Reds, type Red, type RedJob } from './reds';
import { HealthScreen, type NightState, type State } from './screen';
import { DefectTurnover } from './turnover';

// What the health screen (screen.ts) is said of, gathered in a few seconds from what is kept: GitHub's word on main's
// last check and last night, the night's readings, beta's conditions as they are read now (exit.ts), the register, the
// active queue and the play server. GitHub's last answer is kept, and said with its age where it does not answer.
//   scripts/support health          the screen
//   scripts/support health night    what failed last night, a line a lane (some forty seconds the first time)
interface Later { id: number; head_sha: string; head_commit: { message: string }; created_at: string;
  conclusion: string }
interface Asked { at: string; ci: { conclusion: string; createdAt: string }[]; nights: NightRun[]; night: Ran;
  later: Ran[]; behind: number; jobs: Record<string, Job[]> }
interface Failing { lane: Stands; read: boolean; failed: Fated[] }
interface Landed { sha: string; said: string }
const run = promisify(execFile);

export class HealthNow {
  static readonly root = RegisterTickets.root;
  static readonly kept = join(this.root, 'node_modules/.cache/kyrie-stats/asked.json');
  private static async out(cmd: string, ...args: string[]): Promise<string> {
    return (await run(cmd, args, { cwd: this.root, maxBuffer: 1 << 26, timeout: 20_000 })).stdout;
  }
  private static async json<T>(args: string): Promise<T> {
    return JSON.parse(await this.out('gh', ...args.split(' '))) as T;
  }
  // GitHub's answers, or its last ones where it gives none now.
  private static async asked(now: Date): Promise<{ said?: Asked; old: boolean }> {
    const before = existsSync(this.kept) ? JSON.parse(readFileSync(this.kept, 'utf8')) as Asked : undefined;
    try {
      const [ci, nights, later] = await Promise.all([
        this.json<Asked['ci']>('run list --workflow ci.yml --branch main --status completed --limit 10 --json '
          + 'conclusion,createdAt'), this.json<NightRun[]>(NightReads.asked(16)),
        this.json<{ workflow_runs: Later[] }>('api repos/{owner}/{repo}/actions/workflows/on-demand.yml/runs?per_page=100')]);
      const last = nights[0]!, main = await this.landed(last.headSha);
      const runs = this.onMain(last, main, later.workflow_runs);
      const ids = [last.databaseId, ...runs.map(r => r.id)];
      const jobs = Object.fromEntries(await Promise.all(ids.map(async id => [String(id), before?.jobs[id]
        ?? (await this.json<{ jobs: Job[] }>(`run view ${id} --json jobs`)).jobs.map(j => ({ name: j.name,
          conclusion: j.conclusion }))] as const)));
      const said: Asked = { at: now.toISOString(), ci, nights, behind: main.length, jobs, night: { id: last.databaseId,
        at: last.createdAt, jobs: jobs[last.databaseId]!, since: main.map(c => c.said) },
      later: await Promise.all(runs.map(async r => ({ id: r.id, at: r.created_at, jobs: jobs[r.id]!,
        since: await this.since(r.head_sha, main) }))) };
      mkdirSync(dirname(this.kept), { recursive: true });
      writeFileSync(this.kept, JSON.stringify(said));
      const red = new Set(this.stands(said).filter(s => s.red).map(s => s.run.id));
      await Promise.all([...red].map(id => this.fetched(id)));
      return { said, old: false };
    } catch { return { ...before ? { said: before } : {}, old: true }; }
  }
  // Main's commits since the night, the newest first.
  private static async landed(night: string): Promise<Landed[]> {
    return (await this.out('git', 'log', '--format=%H%x1f%B%x1e', `${night}..origin/main`)).split('\x1e')
      .map(x => x.trim()).filter(Boolean).map(x => x.split('\x1f')).map(([sha, said]) => ({ sha: sha!, said: said! }));
  }
  // The runs asked for since a night on what is main's now: a commit of it, or one landed on it since by the same
  // title (a landing gives a commit a new id).
  private static onMain(night: NightRun, main: readonly Landed[], runs: readonly Later[]): Later[] {
    const known = new Set(main.flatMap(c => [c.sha, this.title(c.said)]));
    return runs.filter(r => r.created_at > night.createdAt && ['success', 'failure'].includes(r.conclusion)
      && (known.has(r.head_sha) || known.has(this.title(r.head_commit.message))));
  }
  private static title(said: string): string { return said.split('\n')[0]!; }
  // What has come to main that a run had not: all since the commit of main its branch was taken from. Nothing is
  // claimed of a run whose commit is not in this repository.
  private static async since(sha: string, main: readonly Landed[]): Promise<string[]> {
    const base = (await this.out('git', 'merge-base', sha, 'origin/main').catch(() => '')).trim();
    const at = main.findIndex(c => c.sha === base);
    return !base ? [] : (at < 0 ? main : main.slice(0, at)).map(c => c.said);
  }
  private static async play(): Promise<State['play']> {
    try {
      const said = await this.out('bin/kyrie', 'play-server', 'status'), up = /^Up /m.test(said);
      const behind = /(\d+) commits? behind main/.exec(said)?.[1], tunnel = /^Its tunnel is up/m.test(said);
      return { up: up && tunnel, said: !up ? 'is down' : `is up${tunnel ? '' : ', and its tunnel is not'}${
        behind ? `, ${behind} commits behind main` : ', at main'}` };
    } catch { return undefined; }
  }
  static words(r: Row, to: number): string {
    return `${HealthScreen.cut((r.title ?? r.what).replaceAll('*', '').split(/(?<=[a-z])[.:;] /)[0]!, to)} (${r.id})`;
  }
  // What failed in a run, as its own last job kept it, or as `health night` read it here.
  static readonly told = join(this.root, 'node_modules/.cache/kyrie-stats/reds');
  private static at(id: number): string | undefined {
    const kept = join(this.told, String(id)), night = join(NightReads.dir, String(id));
    return [`${kept}.json`, ...[kept, night].map(d => join(d, 'reds-readings-1/reds.json'))].find(existsSync);
  }
  private static reds(id: number): RedJob[] | undefined {
    const at = this.at(id);
    return at ? (JSON.parse(readFileSync(at, 'utf8')) as { jobs: RedJob[] }).jobs : undefined;
  }
  // A run's own word on what failed in it, asked for once: a run of before 31 December kept none.
  private static async fetched(id: number): Promise<void> {
    const to = join(this.told, String(id));
    if (this.at(id) || existsSync(to)) { return; }
    mkdirSync(to, { recursive: true });
    await this.out('gh', 'run', 'download', String(id), '--pattern', 'reds-readings-*', '--dir', to).catch(() => '');
  }
  static stands(a: Asked): Stands[] { return Lanes.stand(a.night, a.later); }
  // What fails still in each lane that stands failed, and what has become of it (Lanes.fate); not what was green in a
  // later run too, a small spec that every push runs, where main's last check to pass is after the lane's.
  private static failing(a: Asked, rows: readonly Row[]): Failing[] {
    const passed = a.ci.find(r => r.conclusion === 'success')?.createdAt ?? '', pushed = new Set(SmallLane.pushed());
    const day = this.day(a.nights[0]!);
    return this.stands(a).filter(s => s.red).map(lane => {
      const all = Lanes.failed(lane, this.reds(lane.run.id) ?? []);
      const still = all.filter(f => !(f.file && pushed.has(f.file) && passed > lane.run.at));
      return { lane, read: !!all.length, failed: still.map(red => ({ red, ...Lanes.fate(rows, day, lane, red) })) };
    }).filter(l => !l.read || l.failed.length);
  }
  static night(a: Asked, rows: readonly Row[]): NightState {
    const last = a.nights[0]!, jobs = Lanes.ran(a.night.jobs), all = this.failing(a, rows);
    const again = this.stands(a).filter(s => s.run.id !== last.databaseId), read = all.filter(l => l.read);
    const nobody = read.filter(l => l.failed.some(f => f.fate === 'nobody'));
    const rest = read.filter(l => !nobody.includes(l));
    const known = all.flatMap(l => l.failed).flatMap(f => f.row ? [this.words(f.row, 60)] : []);
    return { ok: last.conclusion === 'success', at: last.createdAt, behind: a.behind, jobs: jobs.length,
      red: jobs.filter(j => Lanes.red(j)).length, nobody: this.lanes(nobody),
      unread: this.lanes(all.filter(l => !l.read)),
      mended: this.lanes(rest.filter(l => l.failed.some(f => f.fate === 'mended'))), rows: [...new Set(known)],
      ...again.length ? { again: { at: again.map(s => s.run.at).sort().at(-1)!,
        red: again.reduce((n, s) => n + s.red, 0), jobs: again.reduce((n, s) => n + s.jobs.length, 0) } } : {} };
  }
  private static lanes(of: readonly Failing[]): string[] { return of.map(l => this.lane(l.lane)); }
  private static day(n: NightRun): string { return Calendar.here(new Date(n.createdAt)); }
  private static lane(s: Stands): string { return s.jobs.length > 1 ? `${s.name} (${s.red} of ${s.jobs.length})` : s.name; }
  static async week(runs: readonly NightRun[]): Promise<State['week']> {
    await NightReads.fetched(runs);
    const [was, now] = Weeks.of(NightReads.read(runs)).slice(-2);
    if (!was || !now) { return undefined; }
    const moved = Weeks.moved(was, now), [better, worse] = [true, false].map(way => moved.filter(m => m.better === way)
      .slice(0, 3).map(m => Weeks.said(m)));
    return { better: better!, worse: worse! };
  }
  static live(rows: readonly Row[]): Row[] { return rows.filter(r => RegisterTickets.live.includes(r.state)); }
  static async state(now = new Date()): Promise<State> {
    const asking = this.asked(now), playing = this.play();
    const rows = RegisterTickets.every(), live = this.live(rows);
    const { building = [] } = PlanningViews.planning().active;
    const urgent = live.filter(r => PlanningViews.gate.includes(r.pri));
    const { told } = DefectTurnover.week(), conditions = MissionExit.conditions(), { said, old } = await asking;
    const last = said?.ci.find(r => ['success', 'failure'].includes(r.conclusion));
    const week = said && await this.week(said.nights), night = said?.nights.length ? this.night(said, rows) : undefined;
    const play = await playing;
    const runs = ColdRuns.read(this.root), plays = { runs: runs.length, scored: runs.flatMap(r => r.total ?? []) };
    const defects = urgent.filter(r => PlanningViews.defect(r)).length;
    const first = live.find(r => conditions[0]!.criteria[0]!.blockers.includes(r.id));
    return { now, ...runs.length ? { plays } : {}, ...old && said ? { asked: said.at } : {},
      urgent: { defects, wanted: urgent.length - defects },
      work: building.map(b => `${b.who}: ${HealthScreen.cut(b.what, 80 - b.who.length)}${b.row ? ` (${b.row})` : ''}`),
      yours: live.filter(r => /waits on the owner/.test(`${r.what} ${r.status}`)).map(r => this.words(r, 90)),
      ...last ? { main: { ok: last.conclusion === 'success', at: last.createdAt } } : {},
      ...night ? { night } : {}, ...week ? { week } : {}, ...play ? { play } : {},
      beta: conditions.map(c => ({ n: c.n, met: c.criteria.every(x => x.met !== false), criteria: c.criteria })),
      ...first ? { slice: this.words(first, 31) } : {},
      ...told ? { defects: { before: told.open, opened: told.found.length, left: told.left,
        closed: told.closed.length + told.mended.length } } : {} };
  }
  // What stands failed, a lane at a time: what failed in it, what it said, and what has become of it.
  static async nightly(): Promise<string[]> {
    const { said: a } = await this.asked(new Date());
    if (!a?.nights.length) { return ['Last night could not be read']; }
    for (const id of new Set(this.stands(a).filter(s => s.red).map(s => s.run.id))) {
      if (this.at(id)) { continue; }
      console.error(`reading run ${id}…`);
      mkdirSync(this.told, { recursive: true });
      writeFileSync(join(this.told, `${id}.json`), JSON.stringify({ jobs: Reds.read(String(id)) }));
    }
    const all = this.failing(a, RegisterTickets.every());
    return !all.length ? ['Nothing stands failed'] : all.flatMap(({ lane: s, failed }) => [
      `${this.lane(s)}, ${HealthScreen.ago(s.run.at, new Date())} (run ${s.run.id})`, ...failed.map(({ red, fate, row }) => {
        const had = row ? this.words(row, 50) : fate === 'mended' ? 'mended since, not yet run again' : 'nobody has it';
        return `  ${this.failure(red)}\n    ${had}`;
      })]);
  }
  private static failure({ what, file, said }: Red): string {
    const name = file ? `${file.replace(/^.*\/|\.test\.tsx?$/g, '')}, ` : '';
    return `${name}${HealthScreen.cut(what.split(' > ').at(-1)!, 80)}: ${HealthScreen.cut(said, 80)}`;
  }
}
if (import.meta.main) {
  const night = process.argv.includes('night');
  console.log((night ? await HealthNow.nightly() : HealthScreen.lines(await HealthNow.state(), process.stdout.isTTY)).join('\n'));
}
