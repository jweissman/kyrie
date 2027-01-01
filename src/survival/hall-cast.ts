import { CombatProjection } from '../combat-projection';
import { Content, type CreatureGenerationContext } from '../content';
import { ItemCatalog } from '../item-catalog';
import { SpellRange } from '../rules/spell-range';
import { HallNames } from './hall-names';
import { HallFight } from './hall-fight';
import type { Body, Ground, Place, Signature, Slot } from './hall-types';

// Where everybody is at first: whoever plays; a figure of straw; and the doors that foes come in by.
export interface Places { start: Place; straw: Place; doors: readonly Place[] }

// Who is in the practice hall (OR-13983): a mage with one spell that goes off by itself and a signature, who is whole
// again when they are down; and a figure of straw that only takes blows. And so many rats, if they are asked for, each
// that falls followed by another.
export class HallCast {
  // How far a bolt flies in a second, in squares; and the signature: how many bolts, over how much of a turn, and how
  // many seconds to the next.
  private static readonly pace = 18;
  private static readonly fan = { many: 5, spread: 0.7, every: 10 } as const;
  // How many ticks there are between one that comes in by a door and the next.
  private static readonly apart = 3;
  readonly fight: HallFight;
  private born = 0;
  constructor(key: string, ground: Ground, private readonly places: Places, private readonly rats = 0) {
    const you = HallCast.body(HallNames.you, { classId: 'mage', raceId: 'human' }, places.start,
      { round: 0.42, pace: 6.75, mends: true });
    const straw = HallCast.body(HallNames.straw, { raceId: 'golem' }, places.straw,
      { round: 0.35, pace: 0, mends: true });
    const slot = HallCast.slot('magic_missile', you.fighter.level);
    this.fight = new HallFight(key, ground, you, { foes: [straw], slots: [slot],
      signature: { ...slot, ...HallCast.fan } satisfies Signature });
  }
  // One more in, if there are fewer than were asked for. To be asked at every tick, before it is fought.
  fills(): void {
    const { fight, rats, places: { doors } } = this;
    if (fight.tick % HallCast.apart || fight.foes.length > rats) { return; }
    // By the golden turn, so that the lanes of any few that come in together lie well apart.
    const n = this.born++, turn = n * 2.39996, far = 0.4 + (n * 0.618 % 1) * 0.9;
    fight.enters(HallCast.body(`rat-${n}`, { raceId: 'rat' }, doors[n % doors.length]!,
      { round: 0.25, pace: 3.4, lane: [Math.cos(turn) * far, Math.sin(turn) * far] }));
  }
  // A spell that goes off once a round as far as the rules let one of a level cast it.
  static slot(ability: string, level: number): Slot {
    const spell = Content.abilities.find(a => a.id === ability), reach = spell && SpellRange.squares(spell, level);
    if (!reach) { throw new Error(`${ability} goes nowhere by itself`); }
    return { ability, every: 1, reach, pace: this.pace };
  }
  private static body(id: string, kind: CreatureGenerationContext, at: Place, more: Omit<Body,
    'fighter' | 'at'>): Body {
    const creature = new Content(`hall:${id}`).createCreature(ItemCatalog.canon, id, kind);
    return { at, ...more,
      fighter: CombatProjection.fighter(ItemCatalog.canon, creature, id === HallNames.you ? 'fighters' : 'goblins') };
  }
}
