import { PlayTool } from '../../src/cli/play-tool';
import { Runner, type Offered, type Said } from '../../src/cli/runner';
import { RunnerFight } from '../../src/cli/runner-fight';
import { Threads, type ThreadBreach } from '../../src/frame/threads';
import { AsMeant } from './as-meant';
import { GoldFollower } from './gold-follower';
import { GoldenWalk } from './golden-walk';
import { Glanced } from './glanced';
import { Kept } from './kept';
import { RunnerFind } from './runner-find';
import { TalkWay } from './talk-way';

// The Atlas's threads read at every turn of a walk (Threads; the owner, 30 November: "the indicator threads should
// never lie or be broken"): the warrior's golden walk, the cheap automated players on a seed, and each life creation
// offers. Each player plays by the rows the runner offers, as a headless client of the engine:
//   gold:      the row the aim's gold is on, else the first of the four (a gold-follower);
//   wanderer:  a row of all those offered, drawn by a keyed draw (no Math.random: the same walk each time);
//   adversary: what the marks do not lead to: an unmarked row before a marked one, a talk left as soon as it is
//              opened, a way back taken, the same act tried again (the reachable states a scripted walk never visits).
// A fight is pressed on to its end (RunnerFight.through): the fight's page is not this census's. Each breach is kept
// with the walk and turn it was found at.
export type Player = 'gold' | 'wanderer' | 'adversary';
export interface Found extends ThreadBreach { walk: string; turn: number; at: string }
export class ThreadWalks {
  static readonly turns = 40;
  // The turns read, over every walk; and those at rest whose marks Threads.of had to judge.
  static read$ = 0;
  static judged = 0;
  // Another census's reading at each turn read, where one walks these walks too (scripts/subtitle-census.ts).
  static visit: ((r: Runner, walk: string, turn: number) => void) | undefined;
  // A new life on a seed, by origin or none, a warrior alone, every surface earned (the frame whole): begun once, and
  // resumed for each player after the first (Kept.of).
  static async life(seed: string, origin?: string): Promise<Runner> {
    const begun = await Kept.of(JSON.stringify(['thread-walks', seed, origin ?? null]), async () =>
      (await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Wenna',
        ...origin ? ['--origin', origin] : ['--opening', 'none']]))).journey);
    return new Runner(begun.session);
  }
  // The breaches where the company now stands, as the page's frame at the place draws them.
  static read(r: Runner, walk: string, turn: number): Found[] {
    ThreadWalks.read$++;
    ThreadWalks.visit?.(r, walk, turn);
    const g = Glanced.of(r.session), f = g.frame();
    ThreadWalks.judged += f.question?.place && f.question.marks ? 1 : 0;
    return Threads.of(f).map(b => ({ ...b, walk, turn, at: f.screen.place.name }));
  }
  static async played(r: Runner, walk: string, player: Player, turns = this.turns): Promise<Found[]> {
    const out: Found[] = [], tried = new Map<string, number>();
    let s = r.said('look');
    for (let turn = 0; turn < turns && !s.end; turn++) {
      if (s.moment !== 'fight') { out.push(...this.read(r, walk, turn)); }
      const pick = this.pick(s, player, `${walk}#${turn}`, tried);
      if (!pick) { break; }
      tried.set(pick.id, (tried.get(pick.id) ?? 0) + 1);
      const said = await r.ask(JSON.stringify({ act: pick.id }));
      if ('error' in said) { s = r.said('look'); continue; }
      s = await RunnerFind.heard(r, said).catch(() => said);
      for (let i = 0; i < 60 && s.moment === 'fight' && !s.end; i++) {
        const on = await r.ask(JSON.stringify({ act: RunnerFight.through }));
        if ('error' in on) { break; }
        s = on;
      }
    }
    return out;
  }
  // The warrior's golden walk, as the quality gate replays it.
  static async golden(): Promise<Found[]> {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session), out: Found[] = [];
    r.said();
    let turn = 0;
    for (const line of GoldenWalk.lines()) {
      const said = await AsMeant.ask(r, line);
      turn++;
      if (!('error' in said) && said.moment !== 'fight') { out.push(...this.read(r, 'golden', turn)); }
    }
    return out;
  }
  static async lives(seed: string, turns = 12): Promise<Found[]> {
    const out: Found[] = [];
    for (const origin of await GoldFollower.offered(seed)) {
      out.push(...await this.played(await this.life(seed, origin), `${seed}/${origin}`, 'gold', turns));
    }
    return out;
  }
  static pick(s: Said, player: Player, key: string, tried: Map<string, number>): Offered | undefined {
    const rows = TalkWay.rows(s).filter(o => !o.opens?.length && !/^(view:|focus:on$)/.test(o.does ?? o.id));
    if (!rows.length) { return undefined; }
    if (s.moment === 'fight') { return rows.find(o => o.id === RunnerFight.through) ?? rows[0]; }
    if (player === 'gold') {
      return rows.find(o => o.aspects.includes('undertaking')) ?? s.offer.primary.find(o => !o.opens?.length) ?? rows[0];
    }
    const i = this.draw(key, rows.length);
    if (player === 'wanderer') { return rows[i]; }
    // The adversary: leave a talk at once, else an unmarked row it has tried least, else anything.
    const leave = rows.find(o => TalkWay.leaves(o));
    if (leave && i % 2 === 0) { return leave; }
    const plain = rows.filter(o => !o.aspects.length).sort((a, b) => (tried.get(a.id) ?? 0) - (tried.get(b.id) ?? 0));
    return i % 3 === 0 ? rows[i] : plain[0] ?? rows[i];
  }
  // A keyed draw in [0, n): the same key the same row.
  static draw(key: string, n: number): number {
    let h = 2166136261;
    for (const ch of key) { h = Math.imul(h ^ ch.charCodeAt(0), 16777619); }
    return (h >>> 0) % n;
  }
}
