import type { ArenaAbility, Effect } from 'kyr-lang';
import { Content } from '../../src/content';
import type { ConditionInstance } from '../../src/creature';
import type { Fighter } from '../../src/model';
import { Installed, type InstalledDomain } from '../../src/ports/installed';
import type { Condition } from '../../src/rules/catalog-schema';
import { Laboratory } from '../../src/virtues/laboratory';

// The laboratory of virtues' own things (the owner, 26 December: asks/2026-12-26-virtue-tournament.md; DR-438): five
// ways to deal the same harm and five ways to guard, one of each a colour, written as the catalogs write an ability and
// a condition and resolved as any is. No colour has a bonus over another, and nothing here says who beats whom.
// They are installed for the laboratory's fights alone (VirtueKit.within), never in data/, so no play can meet them
// (DR-234; test/virtue-ring holds it).
//
// The nine things the owner asked whether the rules can say:
// - packets and many blows: today (a damage with a count is so many separate blows: Volley);
// - a flat amount off each blow: today (reduces, resist); never less than one: added (LaidReduction.least);
// - a share of it: today (resistances);
// - a cap on each blow: added, the same `least` (an amount past any blow's that leaves eight);
// - a guard that answers so many blows and no more: today only as a chain of conditions, each handing on to the next
//   as a blow falls (onAttacked), which harm put off never sets off; counted, whatever comes, added
//   (LaidReduction.spentBy and to);
// - harm put off: today (a condition's onTurnEnd, or onExpire). Its lateness is no property of the harm that a guard
//   can ask after, only its kind is: here every blow is physical and what is put off is poison. Two layings of one
//   condition by one hand are one, the second in place of the first;
// - a blow slipped or taken by another: today by chance (evasion, concealment, images) or by a companion (guard); the
//   first one for certain is a counted guard of any amount;
// - cleansing and interruption: today (remove, dispel; a gathered blow broken: HeavyBlow). A cleansing takes off the
//   conditions it names, never so many of them whichever they are;
// - several guards on one body: today where they are of different kinds (a share, a flat resistance, a reduction, then
//   what stands before the hit points). Of two reductions laid, the greater alone is held, whatever each answers.
export type Virtue = 'red' | 'green' | 'blue' | 'gold' | 'violet';
// thrown: each packet thrown about its mean (24 is 6d7, 12 is 3d7, 8 is 2d7 and 3 is 1d5) rather than always the same.
// interval: on every how many of its own turns a fighter renews its guard.
export interface Terms { thrown?: boolean; interval?: number }
interface Colour {
  // So many packets, each so much; or put off, each to the end of the struck one's next turn.
  packets: number; harm: readonly [always: string, thrown: string]; putOff?: true;
  // What it lays on itself, with how many harms each answers where it answers so many; and what it throws off.
  guard: readonly { status: string; answers?: number }[]; clears?: readonly string[];
}
export class VirtueKit {
  static readonly virtues: readonly Virtue[] = ['red', 'green', 'blue', 'gold', 'violet'];
  static readonly colours: Readonly<Record<Virtue, Colour>> = {
    red: { packets: 1, harm: ['24', '6d7'], guard: [{ status: 'lab_parry', answers: 2 }] },
    green: { packets: 8, harm: ['3', '1d5'], guard: [{ status: 'lab_cap' }] },
    blue: { packets: 3, harm: ['8', '2d7'], guard: [{ status: 'lab_skin' }], clears: ['lab_late_1', 'lab_late_2'] },
    gold: { packets: 2, harm: ['12', '3d7'], guard: [{ status: 'lab_shelter', answers: 2 }] },
    violet: { packets: 3, harm: ['8', '2d7'], putOff: true,
      guard: [{ status: 'lab_give' }, { status: 'lab_slip', answers: 1 }] },
  };
  // More than any blow.
  private static readonly whole = 1000;
  private static condition(name: string, description: string, modifiers: Condition['modifiers']): Condition {
    return { name, description, lifetime: 'encounter', modifiers, source: { kyr: true } };
  }
  private static conditions(thrown: boolean): Record<string, Condition> {
    const { condition, whole } = this, late = this.colours.violet;
    return {
      lab_parry: condition('Parry', 'Up to eight off each of two blows.', { reduces: { amount: 8, spentBy: 'harm' } }),
      lab_cap: condition('Cap', 'No blow does more than eight.', { reduces: { amount: whole, least: 8 } }),
      lab_skin: condition('Skin', 'Three off each blow, never less than one.', { reduces: { amount: 3, least: 1 } }),
      lab_shelter: condition('Shelter', 'Up to eight off each of two harms, whatever they are.',
        { reduces: { amount: 8, to: ['all'], spentBy: 'harm' } }),
      lab_slip: condition('Slip', 'One blow slipped.', { reduces: { amount: whole, spentBy: 'harm' } }),
      lab_give: condition('Give', 'Two off each blow, never less than one.', { reduces: { amount: 2, least: 1 } }),
      ...Object.fromEntries(Array.from({ length: late.packets }, (_, i) => [`lab_late_${i + 1}`,
        condition('Harm Put Off', 'It tells at the end of the turn.', { onTurnEnd: [{ kind: 'damage',
          amount: late.harm[Number(thrown)]!, damageType: 'poison', triggers: false }] })])),
    };
  }
  private static attack({ packets, harm, putOff }: Colour, thrown: boolean): Effect[] {
    return putOff ? Array.from({ length: packets }, (_, i) =>
      ({ kind: 'apply', status: `lab_late_${i + 1}`, duration: 1, target: 'enemy' }))
      : [{ kind: 'damage', amount: { kind: 'deem', expression: harm[Number(thrown)]! }, damageType: 'physical',
        target: 'enemy', count: { kind: 'literal', value: packets }, triggers: false }];
  }
  private static guard({ guard, clears = [] }: Colour): Effect[] {
    return [...clears.map(status => ({ kind: 'remove', status, target: 'self' }) as Effect),
      ...guard.map(({ status, answers }) => ({ kind: 'apply', status, duration: 99, target: 'self',
        ...answers ? { amount: { kind: 'literal', value: answers } } : {} }) as Effect)];
  }
  // Each colour's acts: its attack alone (bare), its guard alone, and the two in one turn (full), which rests between.
  private static acts({ thrown = false, interval = 1 }: Terms): ArenaAbility[] {
    return this.virtues.flatMap(id => {
      const attack = this.attack(this.colours[id], thrown), guard = this.guard(this.colours[id]);
      return [{ id: `${id}_full`, name: `${id}, guarding`, effects: [...attack, ...guard], cooldown: interval - 1 },
        { id: `${id}_bare`, name: id, effects: attack }, { id: `${id}_guard`, name: `${id}'s guard`, effects: guard }];
    });
  }
  // The guard as it stands when a fight begins, up already.
  static begun(id: Virtue): ConditionInstance[] {
    return this.colours[id].guard.map(({ status, answers }) => ({ id: status, remaining: 99,
      ...answers ? { amount: answers } : {} }));
  }
  private static readonly installed = new Map<string, InstalledDomain>();
  // Runs with the five colours' things installed, on these terms; nothing of them is left after.
  static within<T>(terms: Terms, run: () => T): T {
    const { thrown = false, interval = 1 } = terms, key = `virtues:${thrown}:${interval}`;
    let domain = this.installed.get(key);
    if (!domain) { this.installed.set(key, domain = Laboratory.with(key, this.conditions(thrown), this.acts(terms))); }
    return Installed.within(domain, run);
  }
  private static readonly content = new Content('virtues');
  // A body with nothing of its own: every quality ten, no armour, no trait, so that two differ by their colour alone.
  // first: it acts before the other in every round.
  static fighter(id: string, team: Fighter['team'], virtue: Virtue, { hp, first }: { hp: number; first?: boolean }):
  Fighter {
    const { equipment, name, raceId, classId } = this.content.character('warrior', id, team);
    return { id, name, raceId, classId: classId!, team, level: 1, hp, maxHp: hp, mana: 0, maxMana: 0, gold: 0,
      experience: 0, speed: 10, strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10,
      charisma: 10, cooldowns: {},
      abilities: ['full', 'bare', 'guard'].map(act => `${virtue}_${act}`), statuses: this.begun(virtue),
      equipment: { weapon: equipment.weapon, body: null, hooks: {}, armorAc: 0,
        modifiers: first ? { initiative: 100 } : {} } };
  }
}
