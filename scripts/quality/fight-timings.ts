import '../../src/boot/preload';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { CreatureStore } from '../../src/creature-store';
import { Battle } from '../../src/battle';
import { Tactics } from '../../src/tactics';
import type { Creature } from '../../src/creature';
import type { Reading } from './walk-timings';

export type Fought = 'fight' | 'duel';
// What a fight costs headless, whole (the owner, 1 December: the analysis "demands that we run fights extremely quickly
// to be efficient"): fights played as a rehearsal plays them (DangerSense's reckonings, the yard's ladder), each side
// by the game's tactics, every seed its own and the same every night.
//   fight:  three at the third level (a warrior, a cleric, an elf mage) against three gnolls, in ms a fight
//   duel:   a first-level warrior against a rat, in ms a fight
// Each the median of five runs of twenty fights, warm.
export class FightTimings {
  static readonly runs = 5;
  static readonly each = 20;
  static cases(): Record<Fought, { ours: Creature[]; foes: Creature[] }> {
    const content = new Content('fight-timings');
    const make = this.make.bind(this, content);
    return {
      fight: { ours: [make('a', { raceId: 'human', classId: 'warrior', level: 3 }),
        make('b', { raceId: 'human', classId: 'cleric', level: 3 }),
        make('c', { raceId: 'elf', classId: 'mage', level: 3 })],
      foes: [0, 1, 2].map(i => make(`g${i}`, { raceId: 'gnoll', level: 2 })) },
      duel: { ours: [make('w', { raceId: 'human', classId: 'warrior', level: 1 })],
        foes: [make('r', { raceId: 'rat', level: 1 })] } };
  }
  private static make(content: Content, id: string, asked: Parameters<Content['createCreature']>[2]): Creature {
    return content.createCreature(ItemCatalog.canon, id, asked);
  }
  // One fight played out, and the steps it took.
  static fought(sides: { ours: Creature[]; foes: Creature[] }, seed: string): number {
    const { ours, foes } = sides, store = new CreatureStore(ItemCatalog.canon, [...ours, ...foes]);
    const battle = Battle.encounter(store, [...ours.map(c => ({ creatureId: c.id, team: 'fighters' as const })),
      ...foes.map(c => ({ creatureId: c.id, team: 'goblins' as const }))], { seed, maxTurns: 300, rehearsed: true });
    const company = new Set(ours.map(c => c.id));
    let steps = 0;
    for (let legal = battle.legalCommands(); legal.length; legal = battle.legalCommands(), steps++) {
      battle.step(company.has(battle.view.actor) ? Tactics.choose(battle.view, battle.plain(legal)) : battle.chosen());
    }
    return steps;
  }
  static played(): Promise<Record<Fought, Reading>> {
    const cases = this.cases(), out = {} as Record<Fought, Reading>;
    for (const [m, sides] of Object.entries(cases) as [Fought, { ours: Creature[]; foes: Creature[] }][]) {
      for (let i = 0; i < this.each; i++) { this.fought(sides, `warm:${i}`); }
      const times: number[] = [];
      let steps = 0;
      for (let r = 0; r < this.runs; r++) {
        const t = performance.now();
        for (let i = 0; i < this.each; i++) { steps += this.fought(sides, `${m}:${i}`); }
        times.push((performance.now() - t) / this.each);
      }
      const median = times.sort((a, b) => a - b)[Math.floor(this.runs / 2)]!;
      out[m] = { value: Math.round(median * 100) / 100, note: `${Math.round(1000 / median)} fights a second, `
        + `${(steps / this.runs / this.each).toFixed(1)} acts a fight` };
    }
    return Promise.resolve(out);
  }
}

if (import.meta.main) { console.log(await FightTimings.played()); }
