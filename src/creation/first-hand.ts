import { WeaponMagic } from '../rules/weapon-magic';
import type { ArenaAbility, Effect } from 'kyr-lang';
import { Content } from '../content';
import { Amounts } from '../rules/amounts';
import { Expressions } from '../rules/expressions';
import { OutsideFight } from '../rules/outside-fight';

export type SpellUse = 'attack' | 'defence' | 'abroad';
// A spell as it is weighed: what it serves as bits, the harm it does, whether it is of the life's own art and whether
// it mends or reads outside a fight (one or none), and its place in the draw.
interface Weighed { uses: number; blow: number; own: number; safe: number; drawn: number }
// The first-level spells a caster sets out with, given and not asked (DR-383, OR-10937; the owner, 28 December: the
// choosing "should be only an option if you want to customize"): a set that serves the first day, one spell to strike
// with, one to stand behind and one to use where nobody is fighting, one at least of the life's own art. Until then the
// set took the art's own spells first, whatever they were: an abjurer set out with three wards and nothing to throw.
// What a spell serves is read from its effects and never from its name (uses). What the life knows already serves too
// (its cantrips; the Light every mage has, the Cure Minor Wounds every cleric has), so an art whose spells are none of
// the three (Charm Person, Summon Vermin, Color Spray) has room for one of its own.
export class FirstHand {
  static readonly uses: readonly SpellUse[] = ['attack', 'defence', 'abroad'];
  // Said beside a spell where it may be changed for another.
  static readonly said: Readonly<Record<SpellUse, string>> = { attack: 'to attack', defence: 'to defend',
    abroad: 'outside a fight' };
  // What one spell serves: harm done to a foe; a friend made harder to hurt; or anything else the field takes
  // (OutsideFight: a healing, a reading of old letters, a sleep laid on a band that has seen nobody; or a verb tried,
  // a hidden catch found out). A ward that lasts from one fight to the next is a defence still (Mage Armor).
  static serves(id: string): SpellUse[] {
    const a = Content.ability(id);
    if (!a) { return []; }
    const guards = a.effects.some(e => FirstHand.guards(e, a.spell?.willingAllies));
    return [...FirstHand.harm(a) > 0 ? ['attack' as const] : [], ...guards ? ['defence' as const] : [],
      ...!guards && (FirstHand.kept(id) || OutsideFight.hostile(id)) ? ['abroad' as const] : []];
  }
  // Used where nobody is fighting, and laid on nobody against their will.
  private static kept(id: string): boolean {
    // A weapon spell can be cast before a battle, but its benefit is confined to the fight.
    const effects = Content.ability(id)?.effects ?? [];
    // A field ritual needs its own opportunity, such as a door to seal.
    if (!effects.length) { return false; }
    return (OutsideFight.safe(id) && !effects.some(WeaponMagic.binds)) || effects.some(e => e.kind === 'try');
  }
  // Prefer a school spell opening an obstacle to a bonus on a check the company can already try.
  private static field(id: string, school: string[]): number {
    if (!this.kept(id)) { return 0; }
    if (!school.includes(id)) { return 1; }
    return Content.ability(id)?.effects.some(e => e.kind === 'apply' && Content.statuses[e.status]?.grants?.length)
      ? 3 : 2;
  }
  // Whether it lends nothing but skills its caster has already (Comprehend Languages, to a mage, who knows the old
  // letters: the third of every abjurer's hand, and never once of use in it; OR-11120).
  private static idle(id: string, skills: readonly string[]): boolean {
    const lent = Content.ability(id)?.effects.map(e => e.kind === 'apply' ? Content.statuses[e.status]?.grants ?? [] : []);
    return !!lent?.length && lent.every(grants => grants.length > 0 && grants.every(g => skills.includes(g)));
  }
  // The set: of every hand of so many, the one that serves the most of the three, first with what is known already and
  // then of itself; then the one with the most of its own art, one at least; then whose blow is worth its slot; then
  // one that mends or reads, sooner than one laid on a band. Prefer a safe spell of the art itself so an unrelated
  // reading keeps the specialist’s ward in hand. Break ties by a hash of the spells and the way, so that two
  // ways of one tradition do not set out alike.
  static of(from: { open: string[]; school: string[]; count: number; skills?: readonly string[] }, known: string[],
    key: string): string[] {
    // Read each spell once. The school is the highest priority in rank, so any hand without it
    // loses if a spell of the school is available. Keep the original order for ties.
    const read = new Map([...from.open, ...known].map(id => [id, {
      uses: FirstHand.idle(id, from.skills ?? []) ? 0 : FirstHand.bits(id), blow: FirstHand.blow(id),
      own: from.school.includes(id) ? 1 : 0, safe: FirstHand.field(id, from.school),
      drawn: Expressions.seed(`${id}:${key}`) % 1000 }]));
    const has = known.reduce((n, id) => n | read.get(id)!.uses, 0);
    let best: string[] = [], most = -Infinity;
    const own = from.school.filter(id => from.open.includes(id));
    for (const hand of FirstHand.hands(from.open, from.count, own.length ? own : undefined)) {
      const n = FirstHand.rank(hand.map(id => read.get(id)!), has);
      if (n > most) { best = hand; most = n; }
    }
    return best.sort((a, b) => FirstHand.place(a) - FirstHand.place(b));
  }
  // The measures in their order, each given more places than the ones after it can fill. has: what is served already.
  private static rank(hand: readonly Weighed[], has: number): number {
    let uses = 0, own = 0, blow = 0, safe = 0, drawn = 0;
    for (const s of hand) {
      uses |= s.uses; own += s.own; blow = Math.max(blow, s.blow); safe = Math.max(safe, s.safe); drawn += s.drawn;
    }
    return [Math.min(own, 1), FirstHand.count(has | uses), FirstHand.count(uses), own, Math.min(blow, FirstHand.worth),
      safe].reduce((n, x) => n * 10 + x, 0) * 1e4 - drawn;
  }
  // Where a page lists a spell: the blow, the guard, what is for outside a fight, the rest.
  private static place(id: string): number { return (FirstHand.uses.indexOf(FirstHand.serves(id)[0]!) + 4) % 4; }
  private static bits(this: void, id: string): number {
    return FirstHand.serves(id).reduce((n, use) => n | 1 << FirstHand.uses.indexOf(use), 0);
  }
  private static count(bits: number): number { return (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1); }
  // The average harm of a thrown d6: as much as a blow must do to be worth a slot.
  private static readonly worth = 3.5;
  // What it does to a foe from where the caster stands: a mage of three hit points is not sent to touch anyone.
  private static blow(this: void, id: string): number {
    const a = Content.ability(id);
    return !a || a.effects.some(e => e.kind === 'damage' && e.touch === 'melee') ? 0 : FirstHand.harm(a);
  }
  private static harm(a: ArenaAbility): number {
    return a.effects.reduce((n, e) => n + (e.kind === 'damage' || e.kind === 'drain'
      ? Amounts.mean(e.amount, FirstHand.first) : 0), 0);
  }
  private static readonly first = { level: 1, castingLevel: 1, castingScore: 12, bonusSpellDC: 0 };
  private static guards(e: Effect, willing = false): boolean {
    if (e.kind !== 'apply' || !(willing && e.target === 'creature')
      && !['self', 'ally', 'allies', 'party'].includes(e.target)) { return false; }
    const m = Content.statuses[e.status]?.modifiers;
    return !!m && ((m.ac ?? 0) < 0 || (m.force ?? 0) > 0 || (m.evasion ?? 0) > 0 || !!m.tempHp
      || !!m.concealment || !!m.barrier || !!m.absorbs || !!m.reduces);
  }
  private static *hands(open: readonly string[], count: number, required?: readonly string[],
    start = 0): Generator<string[]> {
    if (!count) { yield []; return; }
    for (let i = start; i <= open.length - count; i++) {
      const id = open[i]!, need = required?.includes(id) ? undefined : required;
      if (count === 1) {
        if (!need) { yield [id]; }
        continue;
      }
      for (const rest of FirstHand.hands(open, count - 1, need, i + 1)) { yield [id, ...rest]; }
    }
  }
}
