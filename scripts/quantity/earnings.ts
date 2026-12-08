import { QuantityExpeditions } from './expeditions';
import type { Reading } from './measures';
import { TownReturn } from '../../src/world/town-return';

// The purse over a life's first expeditions (OR-7354; the owner's play of 3 December: "nothing was giving me gold
// anywhere", and the gold probe's coin falling over the first seventy acts of most lives). Each life the page begins
// on its seed pool, every origin creation offers (the warrior) and each of the core's other callings (the wanderer),
// makes three careful expeditions (QuantityExpeditions: the gold to the stair, then the delver's policy below, home
// and sold), and its purse is read at the start and at each return. What it spent on what is worth saving for is
// counted as kept (QuantityLadder.of: the Company's old hand bought is not read as a poorer purse).
// It answers three questions, each a measure of the world gate's economy group:
// - does a first expedition pay more than it costs (its light, its rations, a companion's share)?
// - does the debt the debt origin owes come within reach of the barrow's first level?
// - does a second return buy something the first could not (a better light, armour, a hand, a draught)?
// And that it is still poor at the start: the first return's purse is held under the second rung.
export interface Earned { seed: string; origin: string; calling: string; start: number; coin: number[];
  wares: [string, number][]; fell: boolean }
export class QuantityEarnings {
  // The page's seed pool (web/engine: the four seeds a new life on the page is drawn from).
  static readonly pages = ['pufopude', 'talirawe', 'nuvabefu', 'tazegoze'];
  // The lives read: the quantity gate's reference seeds and the page's, the seven the saving measure walks (OR-7390,
  // OR-6800's pattern): on the page's four alone, one life's second trip going another way moved the share a whole
  // 3 points, and every sound change to the careful player's route (the drawn band gone home, the spent rows left)
  // reshuffled which lives passed (nuvabefu's monk 123 → 31, tazegoze's monk 78 → 303), not the world's economy.
  static readonly seeds = [...QuantityExpeditions.seeds, ...this.pages];
  static readonly origins = ['wanderer', 'debt', 'order', 'map', 'lost'];
  static readonly callings = ['mage', 'thief', 'monk'];
  static readonly trips = 3;
  // What the debt origin owes (data/origins/debt: fifty coin by market day).
  static readonly debt = 50;
  static async run(seeds = this.seeds): Promise<Earned[]> {
    const out: Earned[] = [];
    for (const seed of seeds) {
      for (const origin of this.origins) { out.push(await this.life(seed, origin, 'warrior')); }
      for (const calling of this.callings) { out.push(await this.life(seed, 'wanderer', calling)); }
      console.error(`earned ${seed}`);
    }
    return out;
  }
  static async life(seed: string, origin: string, calling: string): Promise<Earned> {
    const was = { as: QuantityExpeditions.as, origin: QuantityExpeditions.origin };
    try {
      QuantityExpeditions.as = `human/${calling}/Wenna`;
      QuantityExpeditions.origin = origin;
      const trips = await QuantityExpeditions.run(this.trips, { grammar: true }, seed), l = QuantityExpeditions.ladder!;
      return { seed, origin, calling, start: l.start, coin: l.coin, wares: this.wares(l.wares),
        fell: trips.some(t => t.fell) };
    } finally { Object.assign(QuantityExpeditions, was); }
  }
  // What a purse can buy in the first town: its wares, and the Company's old hand, taken on for her fee
  // (TownReturn.fee: the thing worth saving for, OR-5443, which the ladder already reads as kept once she is paid). The
  // second return's question names "a hand" beside a light, armour and a draught; read without her, a purse grown from
  // 128 to 205 had bought nothing the first could not, though the policy takes her on with it.
  static wares(wares: [string, number][]): [string, number][] {
    return [...wares, ['the old hand', TownReturn.fee] as [string, number]].sort((a, b) => a[1] - b[1]);
  }
  static name(e: Earned): string { return `${e.seed} ${e.calling === 'warrior' ? e.origin : e.calling}`; }
  // The wares a purse can buy.
  static afford(e: Earned, coin: number): number { return e.wares.filter(([, p]) => p <= coin).length; }
  static pct(k: number, n: number): number { return n ? Math.round((100 * k) / n) : 0; }
  // Lives whose first expedition came home with more coin than it set out with (%).
  static earned(lives?: Earned[]): Reading {
    if (!lives?.length) { return { value: null, note: 'not read' }; }
    const net = lives.map(e => [this.name(e), (e.coin[0] ?? e.start) - e.start] as const);
    return { value: this.pct(net.filter(([, n]) => n > 0).length, net.length),
      note: net.map(([k, n]) => `${k} ${n > 0 ? '+' : ''}${n}`).join(', ') };
  }
  // Lives whose second return could buy a ware its first could not (%): the town's wares within the purse grow.
  static fresh(lives?: Earned[]): Reading {
    if (!lives?.length) { return { value: null, note: 'not read' }; }
    const grew = lives.map(e => {
      const first = e.coin[0] ?? e.start, second = e.coin[1] ?? first;
      const fresh = e.wares.filter(([, p]) => p > first && p <= second).at(-1);
      return { k: this.name(e), fresh };
    });
    return { value: this.pct(grew.filter(g => g.fresh).length, grew.length),
      note: grew.map(g => `${g.k} ${g.fresh ? `${g.fresh[0]} ${g.fresh[1]}` : '—'}`).join(', ') };
  }
  // The debt lives whose purse at the first return holds the fifty coin owed (%): payable from the first level.
  static owed(lives?: Earned[]): Reading {
    const debt = (lives ?? []).filter(e => e.origin === 'debt');
    if (!debt.length) { return { value: null, note: 'not read' }; }
    return { value: this.pct(debt.filter(e => (e.coin[0] ?? 0) >= this.debt).length, debt.length),
      note: debt.map(e => `${e.seed} ${e.start} → ${e.coin[0] ?? '—'}`).join(', ') };
  }
  // The first return's purse, the median life's, and each life's: poor at the start, its rise noticed.
  static purse(lives?: Earned[]): Reading {
    if (!lives?.length) { return { value: null, note: 'not read' }; }
    const each = Object.fromEntries(lives.map(e => [this.name(e), e.coin[0] ?? e.start]));
    const s = Object.values(each).sort((a, b) => a - b);
    return { value: s[Math.floor(s.length / 2)]!, note: lives.map(e => `${this.name(e)} ${e.start} → ${e.coin
      .join(', ')}${e.fell ? ' fell' : ''}`).join('; ') };
  }
}

if (import.meta.main) {
  const seeds = process.argv[2]?.split(',');
  const lives = await QuantityEarnings.run(seeds);
  for (const e of lives) { console.log(JSON.stringify(e)); }
  for (const m of ['earned', 'fresh', 'owed', 'purse'] as const) { console.log(m, JSON.stringify(QuantityEarnings[m](lives))); }
}
