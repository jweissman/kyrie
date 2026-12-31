import { ItemCatalog } from '../../src/item-catalog';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { Battle } from '../../src/battle';
import { PlainBlows } from '../../src/presentation/plain-blows';
import { Warned } from '../../src/presentation/warned';
import type { Creature } from '../../src/creature';

// A company of one against some of one kind: a level-one calling of the human people, `count` of `foe`. The company is
// the same character at every seed unless `who` varies (its rolls are drawn from `who`): the fight's seed varies, so
// that a forecast of that company is held to fights of that company, and a population is asked for by varying `who`.
// Beside it may stand `mates` of other callings, all of one `level`, against foes of `foeLevel` (the kind's own, if
// none).
export interface Bout { calling: string; foe: string; count: number; who?: string; mates?: string[]; level?: number;
  foeLevel?: number }

// The encounter gauntlet (the owner, 15 November: the test ladder's third rung): a tiny encounter, built on the real
// rules kernel as often as is wanted and fought by the game's own tactics, with no world, narrator or page. A fight is
// ten milliseconds warm, so a rule, a forecast or a balance can be asked of a hundred of them.
export class Gauntlet {
  static encounter(bout: Bout, seed: string): Battle {
    const content = new Content(bout.who ?? 'gauntlet'), ids = Array.from({ length: bout.count }, (_, i) => `f${i}`);
    const level = bout.level ?? 1, callings = [bout.calling, ...bout.mates ?? []];
    const party = callings.map((classId, i) => content.createCreature(ItemCatalog.canon, `pc${i}`, { raceId: 'human', classId, level } as never));
    const foes = ids.map(id => content.createCreature(ItemCatalog.canon, id, { raceId: bout.foe,
      ...bout.foeLevel ? { level: bout.foeLevel } : {} } as never));
    return Battle.encounter(new CreatureStore(ItemCatalog.canon, [...party, ...foes]), [...party.map((_, i) => ({ creatureId: `pc${i}`,
      team: 'fighters' as const })), ...ids.map(creatureId => ({ creatureId, team: 'goblins' as const }))], { seed });
  }
  // Fought to its end as the game fights it (Battle.chosen: the company by its tactics, as "Whole fight" plays it, the
  // foes by the blow each has shown it means), or, plain, the company by its plain blows (PlainBlows): whether the
  // company won, and the rounds it took. The foes had chosen afresh by the company's tactics each turn, unlike the
  // fight itself and the reckoning's trials, so that the Eye's truth and its forecast were two measures (OR-10310).
  static fight(bout: Bout, seed: string, plain = false): { won: boolean; rounds: number } {
    return this.fought(this.encounter(bout, seed), plain);
  }
  // Creatures as they stand in a world (copied: the store copies what it is given), one side against the other.
  static between(catalog: ItemCatalog, ours: readonly Creature[], foes: readonly Creature[], seed: string): Battle {
    return Battle.encounter(new CreatureStore(catalog, [...ours, ...foes]), [
      ...ours.map(c => ({ creatureId: c.id, team: 'fighters' as const })),
      ...foes.map(c => ({ creatureId: c.id, team: 'goblins' as const }))], { seed });
  }
  static fought(battle: Battle, plain = false): { won: boolean; rounds: number } {
    let rounds = 0;
    const ours = new Set(battle.state.combatants.filter(f => f.team === 'fighters').map(f => f.id));
    for (; rounds < 120 && !battle.state.outcome; rounds++) {
      const legal = battle.legalCommands();
      const blow = plain && ours.has(battle.state.actor) ? PlainBlows.turn(battle, legal) : undefined;
      battle.step(blow ?? battle.chosen());
    }
    return { won: battle.state.outcome === 'fighters', rounds };
  }
  // Whom of the company the fight's own words warn of, fought as the page begins it (Warned); nobody, where none.
  static warned(bout: Bout, seed: string): string | undefined {
    const battle = this.encounter(bout, seed), warned = new Warned(), { combatants } = battle.view;
    battle.offerTime = true;
    PlainBlows.fight(battle, new Set(combatants.filter(f => f.team === 'fighters').map(f => f.id)), false, { warned });
    return warned.whom;
  }
  // The share of `trials` seeded fights the company wins: by its tactics, or (mixed) by its tactics and its plain blows
  // by turns, as a reckoning plays its own trials (DangerSense, OR-10310), so that what a forecast is held to is what
  // it reckons.
  static wins(bout: Bout, trials: number, play: 'tactics' | 'mixed' = 'tactics'): number {
    return Array.from({ length: trials }, (_, i) => this.fight(bout, `g${i}`, play === 'mixed' && i % 2 === 1))
      .filter(r => r.won).length / trials;
  }
  // How far a fight's word beforehand may sit from how often it is won (a forecast held to its fights): deadly is
  // mostly lost, grave not mostly won, hard not mostly lost, fair and slight mostly won. Wide enough for a dozen
  // seeded fights.
  static readonly ceiling: Record<string, number> = { deadly: 0.4, grave: 0.8 };
  static readonly floor: Record<string, number> = { slight: 0.8, fair: 0.75, hard: 0.35 };
  static contradicts(danger: string, won: number): boolean {
    return won > (this.ceiling[danger] ?? 1) || won < (this.floor[danger] ?? 0);
  }
}
