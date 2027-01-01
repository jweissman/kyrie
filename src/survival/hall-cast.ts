import { CombatProjection } from '../combat-projection';
import { Content, type CreatureGenerationContext } from '../content';
import { ItemCatalog } from '../item-catalog';
import { SpellRange } from '../rules/spell-range';
import { HallFight } from './hall-fight';
import type { Body, Ground, Place, Slot } from './hall-types';

// Who is in the hall at first (OR-13983): a mage with one spell that goes off by itself, and a figure of straw, which
// takes blows, is whole again when it is down, and never strikes.
export class HallCast {
  static readonly you = 'you';
  static readonly straw = 'straw';
  // How far a bolt flies in a second, in squares.
  private static readonly pace = 18;
  static opened(key: string, ground: Ground, { start, straw }: { start: Place; straw: Place }): HallFight {
    const you = this.body(this.you, { classId: 'mage', raceId: 'human' }, start, { round: 0.42, pace: 6.75 });
    const foe = this.body(this.straw, { raceId: 'golem' }, straw, { round: 0.35, pace: 0, mends: true });
    return new HallFight(key, ground, you, { foes: [foe], slots: [this.slot('magic_missile', you.fighter.level)] });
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
      fighter: CombatProjection.fighter(ItemCatalog.canon, creature, id === this.you ? 'fighters' : 'goblins') };
  }
}
