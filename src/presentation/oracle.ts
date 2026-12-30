import type { PlaySession } from '../session/play-session';
import type { Screen } from './screen-types';
import { PlayCensus } from './play-census';

// The oracle (OR-1151, the owner, 26 November: "an oracle ball somewhere in dev builds that shows the world seed, the
// played commit, any other metadata … with a little copy button"): what a developer needs to reproduce what the player
// sees, the engine's to say (the page asks it, { kind: 'about' }, and draws it; the terminal asks the same, its
// `oracle`). Only the page's own facts are the page's: its size, its browser, how long it took to draw the last act.
export interface OracleAct {
  label: string; command: string;
  // The engine's share, in milliseconds: the act settled, the screen built, the telling (Frame.timing); and waited,
  // the act held behind what the world was being taken up between frames, before its own work began.
  timing?: { engine: number; screen?: number; narrative?: number; waited?: number };
}
// One decision as the host saw it (EngineGuard): how long, which act, and its frame's parts (Frame.timing).
export interface OracleDecision { ms: number; act: string; parts?: Record<string, number> }
export interface OracleReport {
  build: { commit: string; stamp: string };
  world?: { seed: string; scenario: string; installed: string[]; terrain?: string };
  life?: { name: string; calling?: string; origin?: string; level?: number; ancestry?: string; standing?: string };
  // The last twenty acts as commands (the transcript's), and the census of what was caught, pruned and told apart, with
  // the last error caught (PlayCensus): the crystal ball's (the owner, 30 November, night: "it could report useful
  // repro information").
  acts?: string[];
  census?: { collided: number; twinned?: number; pruned: number; caught: number; last?: string };
  // The start's and the decisions' times, where the host has seen them (EngineGuard): with the slowest acts and their
  // parts, and the median over each quarter of the session (the owner, 13 December: an act of 11 s in 214, the ball
  // saying neither which nor why, and "long-term runtime characteristics").
  timings?: { start?: number; decisions: number; median?: number; p90?: number; slowest?: number;
    slow?: OracleDecision[]; trend?: number[] };
  where?: { place: string; name: string; region?: string; hex?: number; clock: string; elapsed: number; turn: number };
  // The surfaces the company has earned (Screen.surfaces), and so what it has not: the developer's, all of them, by the
  // address's ?earned (compactification, OR-1245: "or accessible through oracle").
  surfaces?: string[];
  last?: OracleAct;
  save: { checkpoint: number; kept: number };
}
// The page's facts beside the engine's: its viewport, its browser, and how long the last act took it to draw.
// crossing: the act's request to the worker (sent, cloned, queued behind whatever the worker was doing), its time
// there whole (the engine's share and anything it waited on), and the answer back (EngineClient's reply times).
export interface OraclePage { viewport: string; agent: string; draw?: number; total?: number;
  crossing?: { to: number; worker: number; back: number };
  // Who stood across the title this visit, by their pictures' names, and what they were drawn by (TitleCompany).
  title?: { by: string; called: readonly string[] } }
export class Oracle {
  // The checkpoint's version (SessionCheckpoint) and the browser's kept game's (KeptGame's version 2).
  static readonly versions = { checkpoint: 1, kept: 2 } as const;
  // build: the commit and the engine's stamp (BuildStamp), or where it runs unbuilt, the checkout's commit.
  static of(build: OracleReport['build'], session?: PlaySession, screen?: Screen, last?: OracleAct): OracleReport {
    const caught = PlayCensus.last.at(-1);
    const base = { build, save: { ...Oracle.versions }, ...last ? { last } : {}, census: { ...PlayCensus.counts,
      ...caught ? { last: `${caught.at}${caught.command ? ` (${caught.command})` : ''}: ${caught.error}` } : {} } };
    if (!session) { return base; }
    const campaign = session.campaign, transcript = session.transcript, drawn = transcript.drawn;
    const lead = screen?.party[0], party = drawn?.party[0] ?? transcript.party?.[0];
    const standing = (party as { standing?: string } | undefined)?.standing;
    const region = screen?.path.find(p => p.kind === 'region');
    return { ...base,
      world: { seed: session.seed, scenario: session.scenario, installed: campaign.installed,
        ...drawn?.terrain ? { terrain: drawn.terrain } : {} },
      life: { name: lead?.name ?? party?.name ?? '', ...lead?.calling ?? party?.classId ? { calling: lead?.calling ?? party?.classId } : {},
        ...drawn?.origin ? { origin: drawn.origin } : {}, ...lead ? { level: lead.level } : {},
        ...party?.raceId ? { ancestry: party.raceId } : {},
        ...standing ? { standing } : {} },
      acts: transcript.steps.slice(-Oracle.acts).map(s => s.command),
      ...screen ? { where: { place: screen.place.id, name: screen.place.name, ...region ? { region: region.id } : {},
        ...screen.region?.land?.here !== undefined ? { hex: screen.region.land.here } : {},
        clock: screen.clock, elapsed: screen.elapsed, turn: campaign.history.length } } : {},
      ...screen?.surfaces ? { surfaces: screen.surfaces } : {} };
  }
  static readonly acts = 20;
  // The times a host has seen: the start (a life begun or opened) and each decision (an act, a journey).
  static timings(report: OracleReport, t: { start?: number; decisions: readonly OracleDecision[] }): OracleReport {
    const d = t.decisions.map(x => x.ms).sort((a, b) => a - b);
    const slow = [...t.decisions].sort((a, b) => b.ms - a.ms).slice(0, 3).map(x => ({ ...x, ms: Math.round(x.ms) }));
    return { ...report, timings: { ...t.start === undefined ? {} : { start: Math.round(t.start) }, decisions: d.length,
      ...d.length ? { median: Oracle.at(d, 0.5), p90: Oracle.at(d, 0.9), slowest: Math.round(d.at(-1)!), slow,
        ...d.length >= 8 ? { trend: Oracle.quarters(t.decisions) } : {} } : {} } };
  }
  // The value at a fraction of sorted times.
  private static at(sorted: readonly number[], q: number): number {
    return Math.round(sorted[Math.floor(sorted.length * q)]!);
  }
  // The decisions' median over each quarter of the session, in the order they were made.
  private static quarters(decisions: readonly OracleDecision[]): number[] {
    const n = decisions.length;
    return [0, 1, 2, 3].map(q => {
      const part = decisions.slice(Math.floor(q * n / 4), Math.floor((q + 1) * n / 4)).map(x => x.ms)
        .sort((a, b) => a - b);
      return part.length ? Oracle.at(part, 0.5) : 0;
    });
  }
  private static decision(x: OracleDecision): string {
    const parts = Object.entries(x.parts ?? {}).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${v}`).join(', ');
    return `${x.ms} ms ${x.act}${parts ? ` (${parts})` : ''}`;
  }
  // The game's record: the transcript the replay tools read (Traces, scripts/trace-repin.ts), as JSON.
  static record(session: PlaySession): string { return `${JSON.stringify(session.transcript, null, 1)}\n`; }
  // The last act's engine timings, once its frame is built (Frame.timing); kept as they were until another act.
  static timed(last: OracleAct | undefined, timing: OracleAct['timing']): OracleAct | undefined {
    return !last || last.timing || !timing ? last
      : { ...last, timing: { engine: timing.engine, screen: timing.screen, narrative: timing.narrative,
        ...timing.waited ? { waited: timing.waited } : {} } };
  }
  // The report as plain text, a fact a line, as it is copied: what the page shows and what the terminal prints.
  static text(report: OracleReport, page?: OraclePage): string {
    const { build, world, life, where, last, save } = report;
    const lines = [`commit ${build.commit} · engine ${build.stamp}`];
    if (world) {
      lines.push(`seed ${world.seed} · scenario ${world.scenario}${world.terrain ? ` · terrain ${world.terrain}` : ''}`,
        `installed ${world.installed.join(', ') || '(none)'}`);
    }
    if (life) {
      lines.push(`life ${life.name}${life.ancestry ? `, ${life.ancestry}` : ''}${life.calling ? `, ${life.calling}` : ''}`
        + `${life.level ? ` ${life.level}` : ''}${life.standing ? ` · standing ${life.standing}` : ''}`
        + `${life.origin ? ` · origin ${life.origin}` : ''}`);
    }
    if (where) {
      lines.push(`at ${where.name} (${where.place})${where.region ? ` · region ${where.region}` : ''}`
        + `${where.hex !== undefined ? ` · hex ${where.hex}` : ''}`,
      `time ${where.clock} (tick ${where.elapsed}) · turn ${where.turn}`);
    }
    if (last) {
      const t = last.timing;
      lines.push(`last ${last.label || '(unnamed)'} · ${last.command}`
        + `${t ? ` · engine ${t.engine} ms` : ''}${t?.screen !== undefined ? `, screen ${t.screen} ms` : ''}`
        + `${t?.narrative !== undefined ? `, telling ${t.narrative} ms` : ''}`
        + `${t?.waited ? ` · waited ${t.waited} ms on what was being taken up` : ''}`
        + `${page?.draw !== undefined ? ` · page ${page.draw} ms` : ''}${page?.total !== undefined ? ` · total ${page.total} ms` : ''}`
        + `${page?.crossing ? ` · to the engine ${page.crossing.to} ms, in it ${page.crossing.worker} ms, back ${page.crossing.back} ms` : ''}`);
    }
    if (report.acts) { lines.push(`last ${report.acts.length} acts: ${report.acts.join(' | ') || '(none yet)'}`); }
    const c = report.census, t = report.timings;
    if (c) {
      lines.push(`census collided ${c.collided} · twinned ${c.twinned ?? 0} · pruned ${c.pruned} · caught ${c.caught}${c.last ? ` · last ${c.last}` : ''}`);
    }
    if (t) {
      lines.push(`timings start ${t.start === undefined ? '-' : `${t.start} ms`} · ${t.decisions} decisions`
        + `${t.median !== undefined ? `, median ${t.median} ms, p90 ${t.p90} ms, slowest ${t.slowest} ms` : ''}`);
      if (t.slow?.length) { lines.push(`slowest acts: ${t.slow.map(x => Oracle.decision(x)).join(' | ')}`); }
      if (t.trend) { lines.push(`median by quarter of the session: ${t.trend.map(m => `${m} ms`).join(' → ')}`); }
    }
    if (report.surfaces) { lines.push(`earned ${report.surfaces.join(', ') || '(nothing yet)'} · ?earned earns every one`); }
    lines.push(`save checkpoint v${save.checkpoint} · kept v${save.kept}`);
    if (page?.title) { lines.push(`title by ${page.title.by}: ${page.title.called.join(', ')}`); }
    if (page) { lines.push(`viewport ${page.viewport}`, `agent ${page.agent}`); }
    return lines.join('\n');
  }
}
