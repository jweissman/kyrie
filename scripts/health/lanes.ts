import { Calendar } from '../calendar';
import { PlanningViews } from '../planning-views';
import type { Row } from '../register-tickets';
import type { Red, RedJob } from './reds';

// The night's lanes as they stand now (OR-14102): each lane by the last run that ran the whole of it, the night or one
// asked for since on what is now main's. A lane that failed in the night and passed whole since is mended, by a run
// and not by a guess. What failed in one that stands failed has an open row, or was mended since and is not yet run
// again, or nobody has it.
export interface Job { name: string; conclusion: string }
// since: what came to main that the run had not, each commit's message.
export interface Ran { id: number; at: string; jobs: Job[]; since: string[] }
export interface Stands { name: string; run: Ran; jobs: Job[]; red: number }

export interface Fate { fate: 'row' | 'mended' | 'nobody'; row?: Row }
export interface Fated extends Fate { red: Red }

export class Lanes {
  static red(j: Job): boolean { return ['failure', 'timed_out'].includes(j.conclusion); }
  // The jobs that ran a lane: neither those skipped nor those that only sum the others up.
  static ran(jobs: readonly Job[]): Job[] {
    return jobs.filter(j => (j.conclusion === 'success' || this.red(j))
      && !/(the funnel|what was red|the health meter.*|the cold-start shield)$/.test(j.name));
  }
  // A lane by its name in plain words, its parts together ("night / 1 · suite 3/16").
  static plain(job: string): string {
    return job.replace(/^(night|lanes) \/ /, '').replace(/^\d · /, '').replace(/ \d+\/\d+$/, '').replace(/^quantity, /, '')
      .replace(/^suite$/, 'the suite').replace(/^quality \((.*)\)$/, '$1').replace(/^the Atlas's honesty.*$/, 'the Atlas\'s honesty')
      .replace(/^browser specs$/, 'the browser').replace(/^the purse over .*$/, 'the first purse')
      .replace(/^a hundred starts sampled$/, 'a hundred starts').replace(/^what (is undertaken|led lives meet)$/,
        (_, x: string) => x === 'led lives meet' ? 'led lives' : 'undertakings');
  }
  static of(run: Ran): Map<string, Job[]> {
    const out = new Map<string, Job[]>();
    for (const j of this.ran(run.jobs)) { out.set(this.plain(j.name), [...out.get(this.plain(j.name)) ?? [], j]); }
    return out;
  }
  static stand(night: Ran, later: readonly Ran[]): Stands[] {
    const since = [...later].sort((a, b) => b.at.localeCompare(a.at)).map(run => ({ run, lanes: this.of(run) }));
    return [...this.of(night)].map(([name, jobs]) => {
      const last = since.find(s => (s.lanes.get(name)?.length ?? 0) >= jobs.length);
      const mine = last?.lanes.get(name) ?? jobs;
      return { name, run: last?.run ?? night, jobs: mine, red: mine.filter(j => this.red(j)).length };
    });
  }
  // What failed in a lane, each once: its specs, or the measures of a gate.
  static failed(lane: Stands, reds: readonly RedJob[]): Red[] {
    const all = reds.filter(r => this.plain(r.name) === lane.name).flatMap(r => r.reds);
    return all.filter((r, i) => all.findIndex(x => (x.file ?? x.what) === (r.file ?? r.what)) === i);
  }
  // What has become of a failure. A row has it that says so ("Answers: undertakings, stopped", a lane and what failed
  // in it, or the lane alone), or an open defect of these days that names its spec: one that names it from longer ago
  // is about something else in it. It is mended since where a commit the run had not names the spec, or names a closed
  // row that has it.
  static fate(rows: readonly Row[], day: string, lane: Stands, red: Red): Fate {
    const open = rows.filter(r => r.readiness), row = open.find(r => this.answers(r, lane.name, red.what))
      ?? open.find(r => PlanningViews.defect(r) && this.names(r, red) && this.dated(r, day));
    if (row) { return { fate: 'row', row }; }
    const said = lane.run.since.join('\n'), spec = this.spec(red);
    const mended = !!spec?.includes('-') && this.words(said).includes(this.words(spec))
      || rows.some(r => r.state === 'closed' && (this.answers(r, lane.name, red.what) || this.names(r, red))
        && new RegExp(`\\b${r.id}\\b`).test(said));
    return { fate: mended ? 'mended' : 'nobody' };
  }
  static answers(r: Row, lane: string, what: string): boolean {
    return [...`${r.what} ${r.status}`.matchAll(/\bAnswers: ([^.;|]+)/g)].some(m => {
      const [mine, ...of] = m[1]!.split(', '), said = of.join(', ').trim().toLowerCase();
      return mine!.trim() === lane && what.toLowerCase().startsWith(said);
    });
  }
  private static spec({ file }: Red): string | undefined { return /([^/]+?)(\.pin)?\.test\.tsx?$/.exec(file ?? '')?.[1]; }
  private static names(r: Row, red: Red): boolean {
    const spec = this.spec(red);
    return !!spec && `${r.what} ${r.status}`.split(/[^\w-]+/).includes(spec);
  }
  // Its words alone, so that "the standing words' census" names standing-words-census.
  private static words(said: string): string { return ` ${said.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `; }
  // Whether a row's state bears a day of the three before the night, or since.
  private static dated(r: Row, day: string): boolean {
    return [...r.status.matchAll(/\b(\d{1,2}) ([A-Z][a-z]{2})\b/g)].some(m => {
      const month = Calendar.months.findIndex(n => n.startsWith(m[2]!));
      return month >= 0 && Date.parse(Calendar.resolved(Number(m[1]), month, day)) >= Date.parse(day) - 3 * 864e5;
    });
  }
}
