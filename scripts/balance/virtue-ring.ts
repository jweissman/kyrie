import '../../src/boot/preload';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import type { CombatEvent, Fighter } from '../../src/model';
import { Duels, type Won } from './duels';
import { VirtueKit, type Terms, type Virtue } from './virtue-kit';

// The laboratory's two readings of the five colours (OR-11940; the kit is virtue-kit.ts). First, each attack once
// against each guard, and what came through, read from the fight's own events. Then the ring as fights to the end: two
// bodies alike but for their colour, each the first to act and each on either side as often as the other. Who beats
// whom is read off the fights, a share with its spread, and a ring that does not hold is said not to.
//   bun scripts/balance/virtue-ring.ts [--fights=400] [--hp=96] [--interval=1] [--order=held|rolled] [--sweep]
export interface Bout extends Terms {
  hp?: number;
  // held: one of the two acts first in every round; rolled: the initiative thrown each round, as the game throws it.
  order?: 'held' | 'rolled';
}
export type Table = Record<Virtue, Record<Virtue, number>>;
export interface Pair { beats: Virtue; loses: Virtue; share: number; spread: number; first: number; second: number }
export class VirtueRing {
  static table(cell: (attack: Virtue, guard: Virtue) => number): Table {
    const { virtues } = VirtueKit;
    return Object.fromEntries(virtues.map(a => [a, Object.fromEntries(virtues.map(g => [g, cell(a, g)]))])) as Table;
  }
  private static battle(fighters: Fighter[], seed: string): Battle {
    return new Battle({ id: 'virtues', combatants: fighters, abilities: Content.abilities, rehearsed: true },
      seed, 600);
  }
  private static does(battle: Battle, acts: readonly string[]): void {
    const could = battle.offered;
    const command = acts.flatMap(act => could.find(c => c.ability.endsWith(`_${act}`)) ?? [])[0];
    if (!command) { throw new Error(`${battle.acting} can do none of ${acts.join(', ')}`); }
    battle.step(command);
  }
  private static harm(events: readonly CombatEvent[], who: string): number {
    return events.reduce((n, e) => n + (e.type === 'damage' && e.target === who ? e.amount : 0), 0);
  }
  // One attack on one whose guard is up, and the turn that one has after it, renewing the guard: what it cost them.
  static exchange(attack: Virtue, guard: Virtue, terms: Terms = {}, seed = '0'): number {
    return VirtueKit.within(terms, () => {
      const battle = this.battle([VirtueKit.fighter('struck', 'goblins', guard, { hp: 500 }),
        VirtueKit.fighter('striker', 'fighters', attack, { hp: 500, first: true })], `exchange:${seed}`);
      this.does(battle, ['bare']);
      this.does(battle, ['guard']);
      return this.harm(battle.record, 'struck');
    });
  }
  // Every attack against every guard; thrown, the mean of so many.
  static exchanges(terms: Terms = {}, times = 1): Table {
    return this.table((a, g) => Array.from({ length: times }, (_, i) => this.exchange(a, g, terms, String(i)))
      .reduce((n, x) => n + x, 0) / times);
  }
  // Who comes off the better of each pair by a table of exchanges, as Duels tells who won: 1, 0, or a half for alike.
  static better(table: Table): Won {
    const { virtues } = VirtueKit;
    return new Map(virtues.map(a => [a, new Map(virtues.filter(b => b !== a)
      .map(b => [b, (Math.sign(table[a][b] - table[b][a]) + 1) / 2]))]));
  }
  // One fight to the end: 1 where the one asked of wins, 0 where the other does, a half where neither has.
  static fought(who: Virtue, other: Virtue, bout: Bout,
    at: { seed: string; second: boolean; swapped: boolean }): number {
    const { hp = 96, order = 'held' } = bout, held = order === 'held';
    const sides = at.swapped ? ['goblins', 'fighters'] as const : ['fighters', 'goblins'] as const;
    const two = [VirtueKit.fighter('who', sides[0], who, { hp, first: held && !at.second }),
      VirtueKit.fighter('other', sides[1], other, { hp, first: held && at.second })];
    const battle = this.battle(at.second ? two.reverse() : two, `ring:${at.seed}`);
    while (!battle.view.outcome) { this.does(battle, ['full', 'bare']); }
    const { outcome } = battle.view;
    return outcome === sides[0] ? 1 : outcome === sides[1] ? 0 : 0.5;
  }
  // The share the first of a pair won of so many, on either side of the field by turns. Each fight has dice of its own:
  // a side changed and nothing else is the same fight again.
  private static share(a: Virtue, b: Virtue, bout: Bout, at: { fights: number; second: boolean }): number {
    let won = 0;
    for (let k = 0; k < at.fights; k++) {
      won += this.fought(a, b, bout, { seed: `${at.second}:${k}`, second: at.second, swapped: k % 2 === 1 });
    }
    return won / at.fights;
  }
  // A pair's fights: who won the more of them, its share, and its share where it was the first to act and the second.
  static pair(a: Virtue, b: Virtue, bout: Bout, fights: number): Pair {
    return VirtueKit.within(bout, () => {
      const first = this.share(a, b, bout, { fights: fights / 2, second: false });
      const second = this.share(a, b, bout, { fights: fights / 2, second: true }), all = (first + second) / 2;
      const spread = 1.96 * Math.sqrt(all * (1 - all) / fights);
      return all >= 0.5 ? { beats: a, loses: b, share: all, spread, first, second }
        : { beats: b, loses: a, share: 1 - all, spread, first: 1 - second, second: 1 - first };
    });
  }
  static pairs(bout: Bout, fights: number): Pair[] {
    const { virtues } = VirtueKit;
    return virtues.flatMap((a, i) => virtues.slice(i + 1).map(b => this.pair(a, b, bout, fights)));
  }
  static won(pairs: readonly Pair[]): Won {
    const won: Won = new Map(VirtueKit.virtues.map(v => [v, new Map<string, number>()]));
    for (const p of pairs) { won.get(p.beats)!.set(p.loses, p.share); won.get(p.loses)!.set(p.beats, 1 - p.share); }
    return won;
  }
  // How many each beats. A ring of five has each beat two and lose to two, and no pair even.
  static beaten(won: Won): Record<string, number> {
    return Object.fromEntries([...won].map(([id, by]) => [id, [...by.values()].filter(x => x > 0.5).length]));
  }
  static holds(won: Won): boolean {
    return Object.values(this.beaten(won)).every(n => n === (won.size - 1) / 2)
      && [...won.values()].every(by => [...by.values()].every(x => x !== 0.5));
  }
  // Whether the fights make a ring, and which of its links are too thin for so many fights to tell from an even pair.
  static said(pairs: readonly Pair[]): string {
    const thin = pairs.filter(p => p.share - p.spread <= 0.5).map(p => `${p.beats} over ${p.loses}`);
    return !this.holds(this.won(pairs)) ? 'does not hold' : thin.length ? `holds, but for ${thin.join(' and ')} within the `
      + 'spread' : 'holds';
  }
  private static pct(x: number): string { return `${Math.round(100 * x)}`.padStart(3); }
  static told(table: Table): string {
    const { virtues } = VirtueKit, digits = virtues.some(a => virtues.some(g => table[a][g] % 1)) ? 1 : 0;
    return [`${'through'.padEnd(8)}${virtues.map(g => g.padStart(7)).join('')}`,
      ...virtues.map(a => `${a.padEnd(8)}${virtues.map(g => table[a][g].toFixed(digits).padStart(7)).join('')}`),
      `ring of five: ${this.holds(this.better(table)) ? 'holds' : 'does not hold'}`].join('\n');
  }
  static report(bout: Bout, fights: number): string {
    const pairs = this.pairs(bout, fights), won = this.won(pairs);
    return [`${fights} fights a pair, ${JSON.stringify(bout)}`, ...pairs.map(p => `  ${p.beats.padEnd(6)} over `
      + `${p.loses.padEnd(6)} ${this.pct(p.share)} ±${this.pct(p.spread)}  (first ${this.pct(p.first)}, second `
      + `${this.pct(p.second)})`), `  ring of five: ${this.said(pairs)} `
      + `${JSON.stringify(this.beaten(won))}; loops of five: ${Duels.loops(won, 5, 0.55).length}`].join('\n');
  }
  // The same for each of several hit points and intervals, a line each: the share won by whichever of each pair came
  // off the better in one exchange of the harm that is always the same.
  static sweep(bout: Bout, fights: number, over: { hps: number[]; intervals: number[] }): string {
    const better = this.better(this.exchanges()), { virtues } = VirtueKit;
    const pairs = virtues.flatMap(a => virtues.filter(b => better.get(a)!.get(b) === 1).map(b => [a, b] as const));
    const lines = over.intervals.flatMap(interval => over.hps.map(hp => {
      const fought = this.pairs({ ...bout, hp, interval }, fights), won = this.won(fought);
      return `${String(interval).padStart(8)}${String(hp).padStart(5)} ${pairs.map(([a, b]) =>
        this.pct(won.get(a)!.get(b)!).padStart(6)).join('')}  ${this.said(fought)}`;
    }));
    return [`${fights} fights a pair, ${JSON.stringify(bout)}`,
      `interval   hp ${pairs.map(([a, b]) => `${a.slice(0, 2)}>${b.slice(0, 2)}`.padStart(6)).join('')}`,
      ...lines].join('\n');
  }
}

if (import.meta.main) {
  const said = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
  const fights = Number(said.fights ?? 400), order = said.order === 'rolled' ? 'rolled' : 'held';
  const bout: Bout = { hp: Number(said.hp ?? 96), interval: Number(said.interval ?? 1), order };
  if ('sweep' in said) {
    for (const thrown of [false, true]) {
      console.log(VirtueRing.sweep({ order, thrown }, fights, { hps: [24, 48, 96, 192], intervals: [1, 2, 3] }));
    }
  } else {
    console.log(VirtueRing.told(VirtueRing.exchanges()));
    console.log(VirtueRing.told(VirtueRing.exchanges({ thrown: true }, 400)));
    for (const thrown of [false, true]) { console.log(VirtueRing.report({ ...bout, thrown }, fights)); }
  }
}
