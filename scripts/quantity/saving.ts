import { EconomyLoop, type Return } from '../economy-loop';
import { TownReturn } from '../../src/world/town-return';
import type { Trip } from './expeditions';
import { QuantityExpeditions } from './expeditions';
import { QuantityEarnings } from './earnings';
import { QuantityLadder } from './ladder';
import { QuantityStaging } from './staging';
import type { Reading } from './measures';

// Something in the first town worth saving for (OR-5443; doc/design/economy-1201.md), read over several lives (OR-6800:
// read on s0 alone at a fixed return, it moved with the dice: on the change that kept a life's kit and counted a
// companion's pack, s0's second trip bought the one firebomb the policy asks for, not three, its fourth trip went past
// the grave's antechamber and its ring, the hire came a trip later and the fifth return piled 529 against 313). Each
// reference life (QuantityExpeditions.seeds) makes seven expeditions by the quantity gate's careful player twice: once
// taking on the Company's old hand when its purse holds her fee, once never. Read of each:
// - whether she is saved for, bought, and changes the expedition after: the trips are the same until the purse first
//   holds her price, at a return within the first five; she is taken on at the next, at her price, which no trip
//   before it brought home; and the trips after go otherwise, with her fighting more and going round no more;
// - how flat its economy is (EconomyLoop.flat): the coin piled at the fifth return, and the share of what the third to
//   fifth trips brought home that was spent.
export interface Saved { seed: string; hired: number[]; alone: number[]; held: boolean; why: string; piled: number;
  spent: number }
interface Played { trips: Trip[]; returns: Return[] }
export class QuantitySaving {
  static readonly trips = 7;
  // The reference lives (the quantity gate's s0, s4 and s7) and the page's (the economy group's): on three alone the
  // claim and the medians turned on one fight each (s0's 381-coin fifth trip, s7 never holding her price).
  static readonly seeds = [...QuantityExpeditions.seeds, ...QuantityEarnings.seeds];
  static async run(seeds = this.seeds): Promise<Saved[]> {
    const out: Saved[] = [];
    for (const seed of seeds) {
      const hired = await EconomyLoop.trips(seed, this.trips);
      QuantityStaging.enlists = false;
      const alone = await EconomyLoop.trips(seed, this.trips).finally(() => { QuantityStaging.enlists = true; });
      const { held, why } = this.claim(hired, alone), flat = EconomyLoop.flat(hired.returns);
      out.push({ seed, hired: hired.returns.map(r => r.coin), alone: alone.returns.map(r => r.coin), held, why,
        ...flat });
      console.error(`saved ${seed}`);
    }
    return out;
  }
  // Whether she is saved for, bought, and changes the expedition after, and if not, why not.
  static claim(hired: Played, alone: Played, price = TownReturn.fee): { held: boolean; why: string } {
    const [a, b] = [hired.returns, alone.returns], k = b.findIndex(r => r.coin >= price);
    if (k < 0 || k > 4) {
      return { held: false, why: k < 0 ? 'her price never held' : `her price first held at return ${k + 1}` };
    }
    if (a.length < k + 2 || b.length < k + 2) { return { held: false, why: 'no trip after the purse held her price' }; }
    if (a.slice(0, k + 1).some((r, i) => r.coin !== b[i]!.coin)) { return { held: false, why: 'otherwise before her hire' }; }
    if (a[k + 1]!.spent.hand !== price || (b[k + 1]!.spent.hand ?? 0) !== 0) {
      return { held: false, why: `not taken on at return ${k + 2}` };
    }
    const most = Math.max(...a.slice(0, k + 1).map(r => EconomyLoop.total(r.earned)));
    if (most >= price) { return { held: false, why: `a trip before her brought home ${most}` }; }
    if (this.after(hired, k, t => t.fights ?? 0) <= this.after(alone, k, t => t.fights ?? 0)) {
      return { held: false, why: 'no more fights with her' };
    }
    if (this.after(hired, k, t => t.approach.avoided) > this.after(alone, k, t => t.approach.avoided)) {
      return { held: false, why: 'more gone round with her' };
    }
    return { held: true, why: `taken on at return ${k + 2}` };
  }
  // The fights, or the bands gone round, over every trip from her hire on (the trip after return k). A fight is every
  // one begun (QuantityDays: initiative rolled), not only those the policy began by an attack: read so, tazegoze's trip
  // with her into halls emptied the trip before, then a third level whose bands came at her company, had read as no
  // more fights (4 attacks against 4 alone, 7 fights against 5).
  private static after(l: Played, k: number, f: (t: Trip) => number): number {
    return l.trips.slice(k + 1).reduce((n, t) => n + f(t), 0);
  }
  // The lives in which she is saved for, bought, and changes the expedition after (%).
  static saved(lives?: Saved[]): Reading {
    if (!lives?.length) { return { value: null, note: 'not read' }; }
    return { value: Math.round((100 * lives.filter(l => l.held).length) / lives.length),
      note: lives.map(l => `${l.seed} ${l.held ? 'yes' : 'no'} (${l.why}; ${l.hired.join(', ')} / alone ${l.alone
        .join(', ')})`).join('; ') };
  }
  // The coin piled at the fifth return, the median life's; and the share spent, the median life's (hundredths). Over
  // the lives that came home a fifth time: one that fell before it has no fifth purse, and read as none piled it had
  // flattered the median (pufopude's, fallen on its fourth trip on 8 December).
  static piled(lives?: Saved[]): Reading { return this.median(lives, l => l.piled); }
  static spent(lives?: Saved[]): Reading { return this.median(lives, l => l.spent); }
  private static median(lives: Saved[] | undefined, f: (l: Saved) => number): Reading {
    const home = (lives ?? []).filter(l => l.hired.length >= 5), fell = (lives ?? []).filter(l => l.hired.length < 5);
    if (!home.length) { return { value: null, note: 'not read' }; }
    return { value: QuantityLadder.mid(home.map(f)), each: Object.fromEntries(home.map(l => [l.seed, f(l)])),
      note: `${home.map(l => `${l.seed} ${f(l)}`).join(', ')}${fell.length ? `; fell before a fifth return: ${fell
        .map(l => l.seed).join(', ')}` : ''}` };
  }
}

if (import.meta.main) {
  const lives = await QuantitySaving.run(process.argv[2]?.split(','));
  for (const l of lives) { console.log(JSON.stringify(l)); }
  for (const m of ['saved', 'piled', 'spent'] as const) { console.log(m, JSON.stringify(QuantitySaving[m](lives))); }
}
