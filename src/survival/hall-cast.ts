import { CombatProjection } from '../combat-projection';
import { Content, type CreatureGenerationContext } from '../content';
import { Effects } from '../effects';
import { ItemCatalog } from '../item-catalog';
import type { Fighter } from '../model';
import { Expressions } from '../rules/expressions';
import { Pace } from '../rules/pace';
import { SpellRange } from '../rules/spell-range';
import { HallNames } from './hall-names';
import { HallShooters } from './hall-shooters';
import { HallSignature } from './hall-signature';
import type { Body, Calling, FoeKind, Missile, Place, Signature, Slot } from './hall-types';

// Who is in the hall, by the books (OR-13983): a mage with one spell that goes off by itself and a signature; and the
// rats.
export class HallCast {
  // How far a bolt flies in a second, in squares.
  static readonly flies = 18;
  // How many seconds from one missile to the next, and from how near: the hall's own rule, as
  // by the books one flies further than is seen, and nobody would come near at all.
  private static readonly missile = { every: 0.3, reach: 7 } as const;
  // The books have a human go thirty feet in a round and a rat fifteen. The hall's round is played at a run, and both
  // go further in it than that, the rats by more (OR-14292): nobody walks away from them. A rat has no reach by them,
  // and bites only who it has come up against.
  static readonly mage = { round: 0.42, pace: Pace.foot } as const;
  static readonly rat = { round: 0.25, pace: 5.6, reach: 0.2 } as const;
  // The books' dire rat, half as large again, with the hit points for a second missile.
  private static readonly dire = { round: 0.38, great: true } as const;
  // A kobold with a stone in its sling goes slower than a rat, and so can be gone to. The dead ogre is slower than
  // either, which is the hall's own rule: by the books it does but one thing in a round, and goes far in it.
  static readonly slinger = { round: 0.3, pace: 5 } as const;
  static readonly trapper = this.slinger;
  static readonly archer = { round: 0.32, pace: 4.9 } as const;
  static readonly ogre = { round: 0.9, pace: 3.2 } as const;
  // Goblins keep up with nobody who runs, a wolf with anybody; the dead walk; and a gnoll comes on as a man does.
  static readonly goblin = { round: 0.32, pace: 4.9 } as const;
  static readonly adept = { round: 0.32, pace: 4.4 } as const;
  static readonly wolf = { round: 0.36, pace: 5.8 } as const;
  static readonly zombie = { round: 0.38, pace: 2.2 } as const;
  static readonly gnoll = { round: 0.45, pace: 4.9 } as const;
  // A captain is somewhat quicker than whoever plays by the time that it comes, as all of them are quicker then
  // (HallTide.quickens).
  static readonly captain = { round: 0.36, pace: 4.1 } as const;
  // A great boar is as wide as a man is tall, and comes on at a trot; it runs at a pace of its own (HallCharger).
  static readonly boar = { round: 0.7, pace: 4.2 } as const;
  static readonly kind = { classId: 'mage', raceId: 'human' } as const;
  // The callings that a run can be begun in, by their names in the rules.
  static readonly callings = ['mage', 'warrior'] as const;
  static called(classId: Calling): { classId: Calling; raceId: 'human' } { return { ...this.kind, classId }; }
  // A rat as the books have it, made once: each that comes in is that one again, under its own name.
  private static one?: Fighter;
  private static other?: Fighter;
  static you(at: Place, calling: Calling = 'mage'): Body {
    return { at, ...this.mage, fighter: this.fighter(HallNames.you, this.called(calling)) };
  }
  static foe(n: number, at: Place, dire = false): Body {
    // By the golden turn, so that the lanes of any few that come in together lie well apart.
    const turn = n * 2.39996, far = 0.4 + (n * 0.618 % 1) * 0.9;
    const one = dire ? this.other ??= this.fighter('rat', { raceId: 'rat/dire' })
      : this.one ??= this.fighter('rat', { raceId: 'rat' });
    return { at, ...this.rat, ...dire && this.dire, lane: [Math.cos(turn) * far, Math.sin(turn) * far],
      fighter: { ...structuredClone(one), id: `rat-${n}` } };
  }
  // Any other by its kind, as the books have it; but a kobold with a sling or a short bow of its size for its spear, a
  // goblin with such a bow, and an ogre's body that walks.
  // level: how seasoned it is, which the books have a goblin, a wolf or a dead man the hardier for, and no other.
  static comes(kind: FoeKind, n: number, at: Place, level = 1): Body {
    if (kind === 'rat') { return this.foe(n, at); }
    const key = `${kind}/${level}`, made = this.ones[key] ?? this.fighter(kind, { raceId: this.books[kind],
      ...kind === 'captain' && { classId: 'warrior' }, level });
    const fighter = structuredClone(this.ones[key] ??= kind === 'captain' ? HallCast.spears(made)
      : kind === 'boar' ? HallCast.grown(made, level)
      : this.shoots(made, HallShooters.shoots(kind)?.what));
    return { at, ...this[kind], kind, fighter: { ...fighter, id: `${kind}-${n}` } };
  }
  private static readonly books = { slinger: 'kobold_guard', trapper: 'kobold_guard', archer: 'goblin',
    ogre: 'ogre_zombie', goblin: 'goblin', wolf: 'wolf', zombie: 'zombie', gnoll: 'gnoll_guard',
    adept: 'goblin', captain: 'gnoll', boar: 'boar/dire_boar' } as const;
  private static readonly ones: Record<string, Fighter | undefined> = {};
  private static shoots(one: Fighter, what?: Missile): Fighter {
    if (!what || what === 'spell') { return one; }
    const [id, name] = what === 'stone' ? ['sling/small', 'small sling'] : ['shortbow/small', 'small shortbow'];
    const { weapon } = ItemCatalog.canon.get(id);
    Object.assign(one.equipment!, { weapon: { id, name, ...weapon, attackBonus: 3 } });
    return one;
  }
  // The books let a dire boar grow from seven hit dice to sixteen: here by one for each level of whoever plays past the
  // one that it comes at, each worth what its own are.
  private static readonly dice = { own: 7, most: 16, from: 10 } as const;
  private static grown(one: Fighter, level: number): Fighter {
    const { own, most, from } = this.dice, dice = Math.min(most, own + Math.max(0, level - from));
    const hp = Math.round(one.maxHp * dice / own);
    return Object.assign(one, { hp, maxHp: hp });
  }
  // A captain has a spear for the sword of its calling.
  private static spears(one: Fighter): Fighter {
    const { weapon, name } = ItemCatalog.canon.get('spear');
    Object.assign(one.equipment!, { weapon: { id: 'spear', name, ...weapon } });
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
  static hp(level: number, classId: Calling = 'mage'): number {
    return this.fighter(HallNames.you, { ...this.kind, classId, level }).maxHp;
  }
  static spells(): { slot: Slot; signature: Signature } {
    const slot = { ...this.slot('magic_missile', 1), ...this.missile, many: this.missiles(1) };
    return { slot, signature: HallSignature.of(slot) };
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
