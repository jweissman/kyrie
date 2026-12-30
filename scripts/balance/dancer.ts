import { Battle } from '../../src/battle';
import { CombatProjection } from '../../src/combat-projection';
import { Content } from '../../src/content';
import { Figures, type Step } from '../../src/figures';
import { ItemCatalog } from '../../src/item-catalog';
import type { Command, Fighter } from '../../src/model';
import { Installed, type InstalledDomain } from '../../src/ports/installed';
import type { Condition } from '../../src/rules/catalog-schema';
import { Tactics } from '../../src/tactics';
import { Laboratory } from './laboratory';
import written from './dancer.json';

type Told = Partial<Condition> & { name: string };
// The laboratory's dancer (DR-538, OR-13402; asks/2026-12-28-dancing-and-prestige.md): a bard who holds the dance
// written in dancer.json, fought by hand of three kinds. It is installed for the laboratory's own fights alone, and no
// play can meet it (DR-234, DR-438).
// - figures: the step that finishes a figure, else one that goes on with it, else one that begins one: of several, the
//   one the game's own tactics would soonest take;
// - the Reaping and the like: the same, toward that one figure wherever it can be come to;
// - melee, defend and the like: the one step whenever it is ready, and a blow where it is not;
// - tactics: the game's own.
export type Hand = 'figures' | 'tactics' | (string & {});
export interface Dancer { classId: string; level: number; dances: boolean; hand: Hand }
export class Dancers {
  private static conditions(hollow: boolean): Record<string, Condition> {
    const { conditions } = written as unknown as { conditions: Record<string, Told> };
    return Object.fromEntries(Object.entries(conditions).map(([id, c]) => [id, { description: c.name,
      lifetime: 'encounter', modifiers: {}, source: { kyr: true }, ...c, ...c.dance && hollow
        ? { dance: { ...c.dance, figures: c.dance.figures.map(f => ({ ...f, gives: [] })) } } : {} }]));
  }
  private static readonly installed = new Map<boolean, InstalledDomain>();
  // hollow: the same dance, whose figures give nothing, for how much of what it wins is its steps alone.
  static within<T>(run: () => T, hollow = false): T {
    let domain = this.installed.get(hollow);
    if (!domain) { this.installed.set(hollow, domain = Laboratory.with(`dancer:${hollow}`, this.conditions(hollow))); }
    return Installed.within(domain, run);
  }
  static made({ classId, level, dances }: Dancer, seed: string, at: { id: string; team: Fighter['team'] }): Fighter {
    const who = CombatProjection.fighter(ItemCatalog.canon, new Content(`dancer:${seed}`).createCreature(
      ItemCatalog.canon, at.id, { raceId: 'human', classId, level, prepared: true }, 'dancer'), at.team);
    if (dances) { who.statuses.push({ id: 'sword_dance', remaining: 999 }); }
    return who;
  }
  // What is worth choosing among: no flight, no words, no turn let go.
  private static fought(battle: Battle): readonly Command[] {
    const idle = new Set(['flee', 'demand', 'take_high_ground', 'wait']), legal = battle.plain(battle.offered);
    const acts = legal.filter(c => !idle.has(c.ability));
    return acts.length ? acts : legal;
  }
  static step(battle: Battle, c: Command): Step | undefined {
    const { view } = battle, actor = view.combatants.find(f => f.id === view.actor)!;
    return Figures.would(view, actor, battle.repertoire.find(a => a.id === c.ability)!, c);
  }
  // The dancer's next step: toward the figure named, where one is and it can be come to; else whichever comes first.
  // Inspire is danced as soon as it breaks nothing: over one step repeated it does best of them all, and the tactics,
  // which reckon every readiness laid on oneself alike, never see it.
  static next(battle: Battle, toward?: string): Command {
    const all = this.fought(battle).map(c => ({ c, step: this.step(battle, c) }));
    const to = all.filter(({ step }) => toward && step?.does !== 'breaks' && step?.toward.includes(toward));
    const some = to.length ? to : all, song = some.find(x => x.c.ability === 'inspire' && x.step?.does !== 'breaks');
    if (song) { return song.c; }
    const list = [...(['finishes', 'goes', 'begins'] as const).map(does => some.filter(x => x.step?.does === does)), some]
      .find(x => x.length)!;
    return Tactics.choose(battle.view, list.map(x => x.c));
  }
  private static repeats(battle: Battle, ability: string): Command {
    const legal = this.fought(battle), same = legal.filter(c => c.ability === ability);
    return Tactics.choose(battle.view, [same, legal.filter(c => ['melee', 'ranged'].includes(c.ability)), legal]
      .find(x => x.length)!);
  }
  static chosen(battle: Battle, hand: Hand): Command {
    return hand === 'tactics' ? battle.chosen() : hand === 'figures' ? this.next(battle)
      : hand.startsWith('the ') ? this.next(battle, hand) : this.repeats(battle, hand);
  }
}
