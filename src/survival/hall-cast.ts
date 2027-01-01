import { CombatProjection } from '../combat-projection';
import { Content, type CreatureGenerationContext } from '../content';
import { ItemCatalog } from '../item-catalog';
import type { Fighter } from '../model';
import { SpellRange } from '../rules/spell-range';
import { HallNames } from './hall-names';
import type { Body, Place, Signature, Slot } from './hall-types';

// Who is in the hall, by the books (OR-13983): a mage with one spell that goes off by itself and a signature; and the
// rats.
export class HallCast {
  // How far a bolt flies in a second, in squares; and the signature: how many bolts, over how much of a turn, and how
  // many seconds to the next.
  private static readonly pace = 18;
  private static readonly fan = { many: 5, spread: 0.7, every: 10 } as const;
  // The books have a human go thirty feet in a round and a rat fifteen. The hall's round is played at a run, and both
  // go further in it than that, by as much. A rat has no reach by them, and bites only who it has come up against.
  static readonly mage = { round: 0.42, pace: 6.75 } as const;
  static readonly rat = { round: 0.25, pace: 3.4, reach: 0.2 } as const;
  private static readonly kind = { classId: 'mage', raceId: 'human' } as const;
  // A rat as the books have it, made once: each that comes in is that one again, under its own name.
  private static one?: Fighter;
  static you(at: Place): Body { return { at, ...this.mage, fighter: this.fighter(HallNames.you, this.kind) }; }
  static foe(n: number, at: Place): Body {
    // By the golden turn, so that the lanes of any few that come in together lie well apart.
    const turn = n * 2.39996, far = 0.4 + (n * 0.618 % 1) * 0.9;
    const fighter = { ...structuredClone(this.one ??= this.fighter('rat', { raceId: 'rat' })), id: `rat-${n}` };
    return { at, ...this.rat, lane: [Math.cos(turn) * far, Math.sin(turn) * far], fighter };
  }
  // The most hit points that whoever plays has at a level.
  static hp(level: number): number { return this.fighter(HallNames.you, { ...this.kind, level }).maxHp; }
  static spells(): { slot: Slot; signature: Signature } {
    const slot = { ...this.slot('magic_missile', 1), many: 1 };
    return { slot, signature: { ...slot, ...this.fan } };
  }
  // A spell that goes off once a round as far as the rules let one of a level cast it.
  static slot(ability: string, level: number): Slot {
    const spell = Content.abilities.find(a => a.id === ability), reach = spell && SpellRange.squares(spell, level);
    if (!reach) { throw new Error(`${ability} goes nowhere by itself`); }
    return { ability, every: 1, reach, pace: this.pace };
  }
  private static fighter(id: string, kind: CreatureGenerationContext): Fighter {
    const creature = new Content(`hall:${id}`).createCreature(ItemCatalog.canon, id, kind);
    return CombatProjection.fighter(ItemCatalog.canon, creature, id === HallNames.you ? 'fighters' : 'goblins');
  }
}
