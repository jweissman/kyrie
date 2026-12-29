import { readFileSync } from 'node:fs';
import { ModuleWriter } from 'kyr-lang';
import { resolve } from 'node:path';
import { Runner, type Said } from '../../src/cli/runner';
import { RunnerFight } from '../../src/cli/runner-fight';
import { PlayCensus } from '../../src/presentation/play-census';
import { Journey } from '../../src/session/journey';
import { PlaySession } from '../../src/session/play-session';
import { ActScan } from './act-scan';
import { RunnerFind } from './runner-find';
import { ThreadWalks, type Player } from './thread-walks';

// Walkers that regress escapes (the owner, 30 November: "nightly walkers aimed at conditions resembling historical
// escaped defects"; doc/architecture/rca/2026-11-30-ambiguous-command.md (archived: docs-compact-2026-12-28)). For each
// escape of doc/architecture/rca/escapes.json that seeks a condition, the condition is made in a kept world, wherever
// the world has its makings, and played on from by the cheap players (the gold-follower, the wanderer and the adversary
// of ThreadWalks), each as a headless client through the runner. Found: any throw (a refusal the boundary caught, an
// error the runner answered), any collision or offer pruned (PlayCensus), and any hard lock: nothing left to do, or the
// same lead taken round (the gold's row taken at one place three times with nothing new between).
export interface Escape { id: string; seek?: string; what: string }
export interface Condition { seek: string; at: string; made: string }
export interface Walked { condition: Condition; player: Player; turns: number; found: string[] }
export class EscapeWalks {
  static readonly file = resolve(import.meta.dir, '../../doc/architecture/rca/escapes.json');
  static readonly turns = 12;
  static readonly players: Player[] = ['gold', 'wanderer', 'adversary'];
  static escapes(): Escape[] {
    return (JSON.parse(readFileSync(this.file, 'utf8')) as { escapes: Escape[] }).escapes;
  }
  // The conditions each seek names, made in this world: at most `most` of each, at places apart.
  static readonly seekers: Record<string, (j: Journey, most: number) => Condition[]> = {
    // Two means of one act held at once, at its place ("needing brawn or crowbar", by a warrior with a crowbar).
    'two-means': (j, most) => EscapeWalks.twoMeans(j, most),
    // A host who gives a bed for nothing beside the one they let (OR-680).
    'two-beds': (j, most) => EscapeWalks.twoBeds(j, most),
    // A second band moved in beside a first where bands are drawn out (OR-1950).
    'two-bands': (j, most) => EscapeWalks.twoBands(j, most),
    // Where a life begins, its gold followed (OR-417: a lead that goes round).
    'lead-round': j => [{ seek: 'lead-round', at: j.at('party') ?? '', made: 'the start, its gold followed' }],
  };
  static twoMeans(j: Journey, most: number): Condition[] {
    const world = j.campaign.world, kinds = new Set(ActScan.means(j)), out: Condition[] = [];
    const needs = Map.groupBy(world.related('needs'), r => r.args[0]!);
    for (const [change, means] of needs) {
      const thing = world.related('changeOf', change)[0]?.args[1], at = thing && world.one('at', thing);
      if (!at || means.length < 2 || out.some(c => c.at === at) || out.length >= most) { continue; }
      const held = means.map(m => m.args[1]!).filter(m => kinds.has(m));
      if (!held.length) { continue; }
      out.push({ seek: 'two-means', at, made: `${change} needing ${means.map(m => m.args[1]).join(' or ')}, holding ${
        held.join(', ')}` });
    }
    return out;
  }
  // The errand's free bed was its own; a world holds none spare, so another host's bed is given here for nothing.
  static twoBeds(j: Journey, most: number): Condition[] {
    const world = j.campaign.world, out: Condition[] = [];
    const lodgings = new Set(world.related('serviceOf').filter(r => r.args[1] === 'lodging').map(r => r.args[0]!));
    const let_ = world.related('offers').filter(r => lodgings.has(r.args[1]!)).map(r => r.args as [string, string]);
    for (const [i, [host]] of let_.entries()) {
      const at = world.one('at', host), bed = let_[(i + 1) % let_.length]![1];
      if (!at || let_.length < 2 || out.some(c => c.at === at) || out.length >= most) { continue; }
      j.assert('offers', host, bed);
      j.campaign.commitWorld(j.campaign.world.apply([{ kind: 'set', call: ModuleWriter.call('fee', bed),
        value: ModuleWriter.number(0) }]));
      out.push({ seek: 'two-beds', at, made: `${host} given ${bed} for nothing beside the bed they let` });
    }
    return out;
  }
  static twoBands(j: Journey, most: number): Condition[] {
    const world = j.campaign.world, out: Condition[] = [];
    if (!world.module.relations.some(r => r.name === 'deepHeld')) { return []; }
    const bands = world.related('drawable').map(r => r.args[0]!).filter(b => world.one('at', b));
    for (let i = 0; i + 1 < bands.length && out.length < most; i += 2) {
      const first = bands[i]!, newcomer = bands[i + 1]!, at = world.one('at', first)!;
      if (out.some(c => c.at === at)) { continue; }
      j.put(newcomer, at);
      j.assert('deepHeld', newcomer, at);
      out.push({ seek: 'two-bands', at, made: `${newcomer} moved in beside ${first}` });
    }
    return out;
  }
  // Every condition the escapes seek, made in this world, walked by each player from where it was made.
  // A life on a kept seed, installed whole, begun once and opened again from its checkpoint for each walk.
  static async lives(seed: string): Promise<() => Promise<Journey>> {
    const kept = (await ActScan.life(seed)).session.checkpoint(true);
    return () => Promise.resolve(Journey.of(PlaySession.resume(structuredClone(kept), { owned: true, trusted: true })));
  }
  // Each condition in a life of its own, begun for it (a walk may end its life: a band drawn out can kill the warrior),
  // and each player from the condition as it was made.
  static async walk(life: () => Promise<Journey>, most = 3, turns = this.turns): Promise<Walked[]> {
    const seeks = [...new Set(this.escapes().flatMap(e => e.seek ? [e.seek] : []))], out: Walked[] = [];
    PlayCensus.strict = false;
    try {
      for (const seek of seeks) {
        const seeker = this.seekers[seek];
        if (!seeker) { throw new Error(`escapes.json seeks ${seek}, which no walker makes`); }
        const count = seeker(await life(), most).length;
        for (let i = 0; i < count; i++) {
          for (const player of this.players) {
            const j = await life();
            for (const kind of ActScan.means(j)) { j.give(kind); }
            const condition = seeker(j, most)[i]!;
            if (condition.at) { j.put('party', condition.at); }
            out.push(await this.played(new Runner(j.session), condition, player, turns));
            // Each life let go before the next is opened: left to the collector's own time, two seeds' sixty walks held
            // more than eight gigabytes at once, and CI's suite lost its runner twice in the shard that walks them
            // (29 December); collected so, the thirty of s0 stay near two.
            Bun.gc(true);
          }
        }
      }
      return out;
    } finally { PlayCensus.strict = undefined; }
  }
  static async played(r: Runner, condition: Condition, player: Player, turns: number): Promise<Walked> {
    const found: string[] = [], tried = new Map<string, number>(), led = new Map<string, number>();
    const trail: string[] = [], before = PlayCensus.counts, last = PlayCensus.last.length;
    let s: Said | { error: string } = await r.ask(JSON.stringify({ look: true })), n = 0;
    for (; n < turns; n++) {
      if ('error' in s) { found.push(`turn ${n}: ${s.error}`); s = r.said('look'); }
      if (s.end) { break; }
      const offered = [...s.offer.primary, ...s.offer.rest];
      if (!offered.length) { found.push(`turn ${n}: a hard lock, nothing left to do at ${condition.at}`); break; }
      const pick = ThreadWalks.pick(s, player, `${condition.seek}/${condition.at}/${player}#${n}`, tried);
      if (!pick) { found.push(`turn ${n}: a hard lock, no act the ${player} could take`); break; }
      tried.set(pick.id, (tried.get(pick.id) ?? 0) + 1);
      const here = r.session.campaign.world.one('at', r.session.campaign.playerActor ?? 'party') ?? '';
      trail.push(`${here}: ${pick.id}`);
      if (player === 'gold' && pick.aspects.includes('undertaking')) {
        // The same act by the same words: a talk's questions, each a new one, are all acts of the talk.
        const key = `${here}|${pick.id}|${pick.label}`;
        led.set(key, (led.get(key) ?? 0) + 1);
        if (led.get(key)! >= 3) {
          found.push(`turn ${n}: the same lead round: ${pick.id} three times (${trail.slice(-8).join(' → ')})`);
          break;
        }
      }
      s = await this.acted(r, pick.id);
    }
    const now = PlayCensus.counts;
    for (const k of ['collided', 'twinned', 'pruned', 'caught'] as const) {
      if (now[k] > before[k]) { found.push(`${k} ${now[k] - before[k]}: ${PlayCensus.last.slice(last).map(c => c.error).join('; ')}`); }
    }
    return { condition, player, turns: n, found };
  }
  // One act, and a fight it begins pressed on to its end (the fight's page is not this walker's).
  private static async acted(r: Runner, act: string): Promise<Said | { error: string }> {
    const said = await r.ask(JSON.stringify({ act }));
    if ('error' in said) { return /^not offered/.test(said.error) ? r.said('look') : said; }
    let s = await RunnerFind.heard(r, said).catch(() => said);
    for (let i = 0; i < 60 && s.moment === 'fight' && !s.end; i++) {
      const on = await r.ask(JSON.stringify({ act: RunnerFight.through }));
      if ('error' in on) { return on; }
      s = on;
    }
    return s;
  }
  // What a walk found that is filed and open, by its row: held here until it is mended, and said as known, never
  // as new (a finding that matches none of these fails the walk).
  static readonly known: { row: string; at: string; found: RegExp }[] = [
    // s0's beacon no longer goes round (OR-4702, closed on this walk): only s4's wheel room is known.
    { row: 'OR-8204', at: 'region__w5_wheel_room', found: /the same lead round: exit:region__w5/ },
    // From the hall, a band drawn up out of the cellar and left stands with the wolves: two to draw out, one row.
    { row: 'OR-11035', at: 'region__w7_bailey', found: /^collided \d+: $/ },
  ];
  static unknown(walked: readonly Walked[]): string[] {
    return this.said(walked.map(w => ({ ...w, found: w.found.filter(f => !this.known.some(k => k.at === w.condition.at
      && k.found.test(f))) })));
  }
  static said(walked: readonly Walked[]): string[] {
    return walked.flatMap(w => w.found.map(f => `${w.condition.seek} at ${w.condition.at} (${w.condition.made}), the ${
      w.player}: ${f}`));
  }
}
