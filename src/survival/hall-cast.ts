import { CombatProjection } from '../combat-projection';
import { Content, type CreatureGenerationContext } from '../content';
import { Effects } from '../effects';
import { ItemCatalog } from '../item-catalog';
import type { Fighter } from '../model';
import { Expressions } from '../rules/expressions';
import { Pace } from '../rules/pace';
import { SpellRange } from '../rules/spell-range';
import { HallNames } from './hall-names';
import type { Body, FoeKind, Place, Signature, Slot } from './hall-types';

// Who is in the hall, by the books (OR-13983): a mage with one spell that goes off by itself and a signature; and the
// rats.
export class HallCast {
  // How far a bolt flies in a second, in squares; and the signature: how many bolts, over how much of a turn, and how
  // many seconds to the next.
  private static readonly flies = 18;
  // How many seconds from one missile to the next, and from how near: the hall's own rule, as
  // by the books one flies further than is seen, and nobody would come near at all.
  private static readonly missile = { every: 0.3, reach: 7 } as const;
  private static readonly fan = { many: 5, spread: 0.7, every: 10 } as const;
  // The books have a human go thirty feet in a round and a rat fifteen. The hall's round is played at a run, and both
  // go further in it than that, the rats by more (OR-14292): nobody walks away from them. A rat has no reach by them,
  // and bites only who it has come up against.
  static readonly mage = { round: 0.42, pace: 6.75 } as const;
  static readonly rat = { round: 0.25, pace: 5.6, reach: 0.2 } as const;
  // The books' dire rat, half as large again, with the hit points for a second missile.
  private static readonly dire = { round: 0.38, great: true } as const;
  // A kobold with a stone in its sling goes slower than a rat, and so can be gone to. The dead ogre is slower than
  // either, which is the hall's own rule: by the books it does but one thing in a round, and goes far in it.
  static readonly slinger = { round: 0.3, pace: 5 } as const;
  static readonly ogre = { round: 0.9, pace: 3.2 } as const;
  static readonly kind = { classId: 'mage', raceId: 'human' } as const;
  // A rat as the books have it, made once: each that comes in is that one again, under its own name.
  private static one?: Fighter;
  private static other?: Fighter;
  static you(at: Place): Body { return { at, ...this.mage, fighter: this.fighter(HallNames.you, this.kind) }; }
  static foe(n: number, at: Place, dire = false): Body {
    // By the golden turn, so that the lanes of any few that come in together lie well apart.
    const turn = n * 2.39996, far = 0.4 + (n * 0.618 % 1) * 0.9;
    const one = dire ? this.other ??= this.fighter('rat', { raceId: 'rat/dire' })
      : this.one ??= this.fighter('rat', { raceId: 'rat' });
    return { at, ...this.rat, ...dire && this.dire, lane: [Math.cos(turn) * far, Math.sin(turn) * far],
      fighter: { ...structuredClone(one), id: `rat-${n}` } };
  }
  // Any other by its kind: a kobold of the books with a sling of its size for its spear; and an ogre's body that walks.
  static comes(kind: FoeKind, n: number, at: Place): Body {
    if (kind === 'rat') { return this.foe(n, at); }
    const fighter = structuredClone(this.ones[kind] ??= kind === 'ogre' ? this.fighter(kind, { raceId: 'ogre_zombie' })
      : this.slings(this.fighter(kind, { raceId: 'kobold_guard' })));
    return { at, ...this[kind], kind, fighter: { ...fighter, id: `${kind}-${n}` } };
  }
  private static readonly ones: Partial<Record<FoeKind, Fighter>> = {};
  private static slings(one: Fighter): Fighter {
    const { weapon } = ItemCatalog.canon.get('sling/small');
    Object.assign(one.equipment!, { weapon: { id: 'sling/small', name: 'small sling', ...weapon, attackBonus: 3 } });
    return one;
  }
  // How far whoever plays runs in a second at a level, by the engine's one rule of a pace and what they wear (DR-710).
  static pace(level: number, fighter: Fighter, laden = false): number {
    return this.mage.pace * Pace.of({ level, modifiers: Effects.modifiers(fighter), laden });
  }
  // How many missiles go off at once at a level, as the books' own spell counts them: one, and then another for every
  // two levels past the first, to five.
  static missiles(level: number): number {
    const count = Content.abilities.find(a => a.id === 'magic_missile')?.effects[0]?.count;
    if (count?.kind !== 'deem') { throw new Error('Magic Missile must count its missiles'); }
    return new Expressions('hall').number(count.expression, { castingLevel: level });
  }
  // The most hit points that whoever plays has at a level.
  static hp(level: number): number { return this.fighter(HallNames.you, { ...this.kind, level }).maxHp; }
  static spells(): { slot: Slot; signature: Signature } {
    const slot = { ...this.slot('magic_missile', 1), ...this.missile, many: this.missiles(1) };
    return { slot, signature: { ...slot, ...this.fan } };
  }
  // A spell that goes off once a round as far as the rules let one of a level cast it.
  static slot(ability: string, level: number): Slot {
    const spell = Content.abilities.find(a => a.id === ability), reach = spell && SpellRange.squares(spell, level);
    if (!reach) { throw new Error(`${ability} goes nowhere by itself`); }
    return { ability, every: 1, reach, pace: this.flies };
  }
  private static fighter(id: string, kind: CreatureGenerationContext): Fighter {
    const creature = new Content(`hall:${id}`).createCreature(ItemCatalog.canon, id, kind);
    return CombatProjection.fighter(ItemCatalog.canon, creature, id === HallNames.you ? 'fighters' : 'goblins');
  }
}
