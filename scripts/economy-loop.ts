#!/usr/bin/env bun
import '../src/boot/preload';
import { writeFileSync } from 'node:fs';
import { ModuleWriter, type World } from 'kyr-lang';
import { PlayTool } from '../src/cli/play-tool';
import type { PlaySession } from '../src/session/play-session';
import { QuantityExpeditions, type Trip } from './quantity/expeditions';
import { Kept } from '../test/support/kept';
import { QuantityHands } from './quantity/hands';
import { QuantityLadder } from './quantity/ladder';
import { QuantityStaging } from './quantity/staging';
import { RepetitionCensus, type Walked } from './repetition-census';

// The economy of the reference loop, logged (the owner, 1 December, morning: boredom and the economy first; the
// question is the fifth expedition: what the economy gives the player to want). Five expeditions on s0 by the
// quantity gate's careful player (scripts/quantity/expeditions.ts: it buys a light, a ration, bandages, a firebomb and
// a draught as its purse allows, goes down, delves, comes home and sells), every command's coin and rations kept and
// classed (earned by a sale, a reward, coin found; spent on gear, lodging, a hand; eaten); at each return the town's
// wares against the purse: what it could buy, what it could not, the cheapest thing it could not. And beside it, the
// repetition census's gold-follower and wanderer, their purse turn by turn.
// doc/design/economy-1201.md (archived: docs-prune-2026-12-28) reads it.
//   bun scripts/economy-loop.ts [--trips] [--lean] [--json out.json]
// --trips: the expeditions alone; --lean: a company that buys no rations (QuantityStaging.provision 0).
export type Flow = 'sale' | 'reward' | 'found' | 'gear' | 'lodging' | 'hand' | 'eaten' | 'other';
export interface Ledger { act: string; flow: Flow; coin: number; rations: number; hungry?: true }
export interface Return { n: number; coin: number; rations: number; afford: number; dear: number;
  wanted?: [string, number]; dearest: [string, number]; earned: Partial<Record<Flow, number>>;
  spent: Partial<Record<Flow, number>>; eaten: number; prepared: string[]; items: number; fell: boolean;
  deepest: number; rooms: number; watches: number; hungry: number; ration: number }
// Where a life stands as it sets about its n-th expedition, to be gone on from another way: a copy of its game, with
// what the careful player keeps of it outside it.
export interface Stand { s: PlaySession; n: number; seen: Map<string, Set<string>>; found: Set<string> }
export class EconomyLoop {
  static flow(act: string, coin: number, rations: number): Flow {
    if (/^sell_/.test(act)) { return 'sale'; }
    if (/_paid\b|_reward|bounty|claim/.test(act)) { return 'reward'; }
    if (/^(take_item|take_pile|take_out|search)/.test(act) && coin > 0) { return 'found'; }
    if (/^(buy_item|buy_goods|buy_lot|buy_lights|haggle)/.test(act)) { return 'gear'; }
    if (/^(take_lodging|work_keep|bed|rest)/.test(act)) { return 'lodging'; }
    if (/^(recruit|hire|pay_)/.test(act) || /(join|fee)/.test(act)) { return 'hand'; }
    return rations < 0 && coin === 0 ? 'eaten' : 'other';
  }
  static coin(s: PlaySession): number { return s.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold')); }
  static rations(s: PlaySession): number {
    return s.campaign.world.number(ModuleWriter.call('quantity', 'party', 'rations'));
  }
  // The session the expeditions play, its every command's coin and rations kept as it goes; and where it stood as each
  // was set about, for a life read against the same one otherwise played: what the two share is played once (OR-13824).
  // from: gone on from there, and only what is played after told.
  static async trips(seed = 's0', most = 5, rations?: number, { record, from }: {
    record?: (n: number, ledger: Ledger[]) => void; from?: Stand | undefined } = {}):
    Promise<{ trips: Trip[]; wares: [string, number][]; returns: Return[]; stands: Stand[] }> {
    const returns: Return[] = [], trips: Trip[] = [], stands: Stand[] = [];
    this.ledger = [];
    PlayTool.start = this.started;
    try {
      const run = QuantityExpeditions as unknown as { trip: (s: PlaySession, n: number, seen: Map<string, Set<string>>)
        => Promise<Trip>; standing: (s: PlaySession) => boolean };
      const again = from && this.stand(from);
      if (again) { this.session = this.watched(again.s); QuantityExpeditions.found = again.found; }
      else { await QuantityExpeditions.run(0, { grammar: true }, seed); }
      const s = this.session!, seen = again?.seen ?? new Map<string, Set<string>>();
      for (let n = again?.n ?? 1; n <= most && s.campaign.running && run.standing(s); n++) {
        stands.push(this.stand({ s, n, seen, found: QuantityExpeditions.found }));
        if (rations !== undefined) { this.ration(s, rations); }
        const trip = await run.trip(s, n, seen);
        trips.push(trip);
        const ledger = this.ledger.splice(0);
        returns.push(this.returned(s, trip, ledger));
        record?.(n, ledger);
      }
    } finally { PlayTool.start = this.start; }
    return { trips, wares: QuantityLadder.wares(this.session!.campaign), returns, stands };
  }
  private static stand({ s, n, seen, found }: Stand): Stand {
    const copy = Kept.beside(s);
    QuantityHands.alike(s, copy);
    return { s: copy, n, seen: new Map([...seen].map(([at, acts]) => [at, new Set(acts)])), found: new Set(found) };
  }
  private static readonly start = PlayTool.start.bind(PlayTool);
  private static readonly commands = new WeakMap<PlaySession, PlaySession['command']>();
  private static ledger: Ledger[] = [];
  private static session?: PlaySession;
  // A harness's reach into the life begun (as test/lantern's): the rations it has as it sets about each expedition,
  // before it buys any for it.
  private static ration(s: PlaySession, n: number) {
    const c = s.campaign as unknown as { world: World; commit(w: World): void };
    c.commit(c.world.apply([{ kind: 'set', call: ModuleWriter.call('quantity', 'party', 'rations'),
      value: ModuleWriter.number(n) }]));
  }
  // The life the expeditions begin, kept, and its every command's coin and rations with it.
  private static async started(...a: Parameters<typeof PlayTool.start>) {
    const out = await EconomyLoop.start(...a);
    EconomyLoop.session = EconomyLoop.watched(out.journey.session);
    return out;
  }
  private static watched(s: PlaySession): PlaySession {
    this.commands.set(s, s.command.bind(s));
    s.command = this.kept;
    return s;
  }
  // A command played as the session plays it (`this` the session), its coin, rations and hunger kept.
  private static async kept(this: PlaySession, ...a: Parameters<PlaySession['command']>) {
    const s = this, L = EconomyLoop, c0 = L.coin(s), r0 = L.rations(s), command = a[0].key;
    const out = await L.commands.get(s)!(...a);
    const coin = L.coin(s) - c0, rations = L.rations(s) - r0;
    const hungry = s.campaign.world.test(ModuleWriter.call('hungry', 'party'));
    if (coin || rations || hungry) {
      L.ledger.push({ act: command, flow: L.flow(command, coin, rations), coin, rations, ...hungry ? { hungry } : {} });
    }
    return out;
  }
  static sum(kept: Ledger[], sign: number): Partial<Record<Flow, number>> {
    const m: Partial<Record<Flow, number>> = {};
    for (const l of kept.filter(x => x.coin * sign > 0)) { m[l.flow] = (m[l.flow] ?? 0) + Math.abs(l.coin); }
    return m;
  }
  // At a return: the purse against the town's wares (each kind at its dearest), what came in and went out on the way.
  static returned(s: PlaySession, trip: Trip, kept: Ledger[]): Return {
    const coin = this.coin(s), wares = QuantityLadder.wares(s.campaign);
    const dear = wares.filter(([, p]) => p > coin);
    return { n: trip.n, coin, rations: this.rations(s), afford: wares.length - dear.length, dear: dear.length,
      ...dear[0] ? { wanted: dear[0] } : {}, dearest: wares.at(-1) ?? ['', 0], earned: this.sum(kept, 1),
      spent: this.sum(kept, -1), eaten: -kept.filter(l => l.rations < 0).reduce((m, l) => m + l.rations, 0),
      prepared: trip.prepared, items: trip.items.length, fell: trip.fell, deepest: trip.approach.deepest,
      rooms: trip.rooms, watches: trip.watches, hungry: kept.filter(l => l.hungry).length,
      ration: s.campaign.world.number(ModuleWriter.call('goodsPrice', 'region__s1_merchant', 'rations')) };
  }
  // How flat the economy is (OR-5443): the coin piled up at the fifth return, and the share of what the third to fifth
  // trips brought home that was spent (in hundredths), after the second return, when the purse first outgrows the shop.
  // Of one life, so read against the same life otherwise played, never against a number kept (OR-6800;
  // test/worth-saving-for).
  static flat(returns: Return[]): { piled: number; spent: number } {
    const later = returns.slice(2, 5);
    const earned = later.reduce((n, r) => n + this.total(r.earned), 0);
    const spent = later.reduce((n, r) => n + this.total(r.spent), 0);
    return { piled: returns[4]?.coin ?? 0, spent: Math.round(100 * spent / Math.max(1, earned)) };
  }
  static total(m: Partial<Record<Flow, number>>): number {
    return Object.values(m).reduce((n: number, x) => n + (x ?? 0), 0);
  }
  // The census's own players, their purse turn by turn.
  static purses(walked: Walked[]): { walk: string; coin: number[]; rations: number[] }[] {
    return walked.filter(w => w.walk.startsWith('s0')).map(w => ({ walk: w.walk, coin: w.turns.map(t => t.coin),
      rations: w.turns.map(t => t.rations) }));
  }
  static every(xs: number[]): string { return xs.filter((_, i) => i % 10 === 0).join(' '); }
  static name(k: string): string { return k.replace(/^.*__/, ''); }
  // One life's five expeditions, taking on the Company's old hand once the purse holds her price, and the same life
  // from as it set about the expedition she was taken on for, gone on without her (test/worth-saving-for, a process to
  // a life). A life that never pays so much is played the once: what is read is of those that take her on.
  static async hire(seed: string, price: number): Promise<{ hired: Return[]; alone: Return[] }> {
    const { returns: hired, stands } = await this.trips(seed, 5);
    const at = hired.findIndex(r => (r.spent.hand ?? 0) >= price);
    if (at < 0) { return { hired, alone: [] }; }
    QuantityStaging.enlists = false;
    const { returns } = await this.trips(seed, 5, undefined, { from: stands[at] })
      .finally(() => { QuantityStaging.enlists = true; });
    return { hired, alone: [...hired.slice(0, at), ...returns] };
  }
  static async main(argv: string[]): Promise<number> {
    if (argv.includes('--lean')) { QuantityStaging.provision = 0; }
    if (argv[0] === '--hire') { console.log(`hire: ${JSON.stringify(await this.hire(argv[1]!, Number(argv[2])))}`); return 0; }
    const { returns, wares } = await this.trips();
    console.log(`wares (${wares.length} kinds): ${wares.map(([k, p]) => `${this.name(k)} ${p}`).join(', ')}`);
    for (const r of returns) {
      console.log(`return ${r.n}: coin ${r.coin}, rations ${r.rations}; can buy ${r.afford} of ${r.afford + r.dear} kinds`
        + `${r.wanted ? `, next out of reach ${this.name(r.wanted[0])} ${r.wanted[1]}` : ''}; earned `
        + `${JSON.stringify(r.earned)} spent ${JSON.stringify(r.spent)} eaten ${r.eaten}; prepared [${r.prepared
          .map(p => this.name(p)).join(', ')}]; deepest ${r.deepest}, rooms ${r.rooms}, `
        + `${r.watches} watches, ${r.hungry} acts hungry, a ration ${r.ration}${r.fell ? ', FELL' : ''}`);
    }
    const flat = this.flat(returns);
    console.log(`flat: ${flat.piled} coin piled at the fifth return; ${flat.spent}% of the third to fifth trips' `
      + 'earnings spent');
    if (argv.includes('--trips')) { return 0; }
    const { walked } = await RepetitionCensus.run();
    for (const p of this.purses(walked)) {
      console.log(`${p.walk}: coin by ten turns ${this.every(p.coin)}; rations ${this.every(p.rations)}`);
    }
    const i = argv.indexOf('--json');
    const out = { returns, wares, purses: this.purses(walked) };
    if (i >= 0) { writeFileSync(argv[i + 1]!, JSON.stringify(out, null, 1)); }
    return 0;
  }
}
if (import.meta.main) { process.exit(await EconomyLoop.main(process.argv.slice(2))); }
