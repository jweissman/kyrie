import type { Family } from '../rules/spell-family';
import type { Substance } from '../rules/coats';
import type { CharmName, SlotName } from '../rules/charms';
import type { MasteryName } from '../rules/masteries';
import type { GreatName, SignatureName } from '../rules/signatures';
import type { VirtueName } from '../rules/virtues';
import type { Goes, Offered, SpellId, Works } from './hall-types';

// One thing that can be chosen: where it goes, what stands there, what it does; and all of that shortly, for the end.
// works: which of the things one has it works with.
export interface Choice { slot?: string; name: string; says: string; short: string; works?: string }
// lays: what it leaves on whoever it comes to, besides its harm; heaps: it drives or holds them together; throws: it
// throws whoever it falls on; strikes: it tells on all who stand together at once.
interface Lesson { name: string; says: string; family: Family; lays?: Substance; heaps?: true; throws?: true;
  strikes?: true; slot?: SlotName }

// The spells of the books that a hall has a way for (OR-14318), each in a slot: what a level is a choice of, where the
// books have a mage learn one (HallSelf.lessons). What each is called, and what it does, in eight words at the most.
// They differ in where one has to stand for them, and not by how much they do.
export class HallLessons {
  static readonly all: Readonly<Record<SpellId, Lesson>> = {
    magic_missile: { name: 'Magic Missile', says: 'Goes after the nearest.',
      family: 'missile' },
    burning_hands: { name: 'Burning Hands', says: 'Flames at whoever comes close.',
      family: 'cone' },
    force_shield: { name: 'Shield', says: 'Stands up at a blow, and takes it.',
      family: 'ward' },
    flaming_sphere: { name: 'Flaming Sphere', says: 'A ball of fire rolls the way you go.',
      family: 'servant' },
    web: { name: 'Web', says: 'Spun behind you. It holds them, and burns.',
      family: 'field', lays: 'strung', heaps: true },
    fireball: { name: 'Fireball', says: 'Bursts in the thickest of them.',
      family: 'ball', throws: true, strikes: true },
    // It is there the whole while, and so it does not stand where an answer to a blow does.
    invulnerability: { name: 'Globe of Invulnerability', says: 'Spells die on it. People walk through it.',
      family: 'ward', slot: 'aura' },
    protection_from_arrows: { name: 'Protection from Arrows', says: 'Shafts and stones stop in the air, and drop.',
      family: 'ward', slot: 'aura' },
    ray_of_frost: { name: 'Ray of Frost', says: 'Chills the nearest. The third freezes them.',
      family: 'ray' },
    scorching_ray: { name: 'Scorching Ray', says: 'Burns whoever has the most life left.',
      family: 'ray' },
    acid_arrow: { name: 'Acid Arrow', says: 'Clings to the strongest, and eats at them.',
      family: 'missile' },
    grease: { name: 'Grease', says: 'Laid before them. They slide, and it burns.',
      family: 'field', lays: 'oiled' },
    gust_of_wind: { name: 'Gust of Wind', says: 'Blows all before you into one heap.',
      family: 'cone', heaps: true, throws: true },
    shatter: { name: 'Shatter', says: 'Breaks the frozen. Shoves the rest.',
      family: 'ball', throws: true },
    lightning_bolt: { name: 'Lightning Bolt', says: 'Through a whole file, and back off stone.',
      family: 'ray', strikes: true },
    ice_storm: { name: 'Ice Storm', says: 'Hail on the thickest of them, far off.',
      family: 'field', strikes: true },
    cone_of_cold: { name: 'Cone of Cold', says: 'One great breath that all but freezes them.',
      family: 'cone' },
  };
  // By how each goes, as the list of the books' spells has it (data/catalog/spell-families.json).
  static family(id: SpellId): Family { return this.all[id].family; }
  // What is offered even to one whose slots are all full, and then takes the place of the last of them.
  static readonly late: readonly SpellId[] = ['fireball', 'lightning_bolt', 'ice_storm', 'cone_of_cold'];
  // A mage has the lesser ones, which no level of the books teaches, from their school; here it is one of the choices.
  static readonly first: readonly SpellId[] = ['ray_of_frost'];
  // The missile is known from the beginning.
  static readonly ids = (Object.keys(this.all) as SpellId[]).filter(id => id !== 'magic_missile');
  static is(id: string): id is SpellId { return (this.ids as readonly string[]).includes(id); }
  // The charms there are to be had, and what each does in a slot by itself and to each of the spells, as shortly.
  static readonly charms: Readonly<Partial<Record<CharmName, { name: string; alone: Partial<Record<SlotName, string>>;
    on: Partial<Record<SpellId, string>> }>>> = {
      fork: { name: 'Fork',
        alone: { area: 'Two likenesses run out, and draw them off.', aura: 'Mirror images stand about you.',
          reaction: 'Who stands nearest shares each blow with you.', signature: 'For a while two of you cast.' },
        on: { magic_missile: 'Each missile parts in two where it strikes.', burning_hands: 'Flames go out behind you too.',
          flaming_sphere: 'The ball parts in two where it strikes.', force_shield: 'A second shield stands behind you.',
          fireball: 'Two lesser balls, at two crowds.',
          ray_of_frost: 'Two thinner rays at once.', scorching_ray: 'Twice as many rays, each of half the heat.',
          acid_arrow: 'The acid spatters on to two more.', grease: 'Two lesser pools, side by side.',
          gust_of_wind: 'It blows out behind you too.', shatter: 'Two notes, at two places.',
          lightning_bolt: 'A second stroke, to the side.', ice_storm: 'Two lesser storms.',
          cone_of_cold: 'It goes out behind you too.' } },
      echo: { name: 'Echo', alone: { signature: 'All you have goes off again with it.' },
        on: { burning_hands: 'They burn a second time, and longer.', flaming_sphere: 'A second ball follows the first.',
          force_shield: 'As it falls, it throws back what it took.', fireball: 'It bursts again where it burst.',
          ray_of_frost: 'Each goes off a second time.', scorching_ray: 'Each goes off a second time.',
          lightning_bolt: 'It strikes again, from where you are then.', grease: 'It lies there longer.',
          gust_of_wind: 'It blows a second time.', shatter: 'The note rings a second time.',
          ice_storm: 'It hails there longer.', cone_of_cold: 'You breathe out a second time.' } },
      chain: { name: 'Chain', alone: {}, on: { magic_missile: 'Each springs on to others, one by one.',
        flaming_sphere: 'It rolls on from one to the next.', fireball: 'It bursts again on all who burn.',
        ray_of_frost: 'It springs on from one to the next.',
        scorching_ray: 'It springs on from one to the next.' } },
      return: { name: 'Return', alone: {}, on: { flaming_sphere: 'It rolls back to you.',
        force_shield: 'Each blow goes back to whoever struck.', fireball: 'It draws them in, not out.',
        gust_of_wind: 'It draws them to you.', shatter: 'It draws them in, not out.' } },
    };
  // The masteries that the hall has a way for, each of which takes away a limit.
  static readonly masteries: Readonly<Partial<Record<MasteryName, { name: string; says: string }>>> = {
    second: { name: 'Two in One Slot', says: 'Your area slot holds a second spell.' },
    third: { name: 'A Third Charm', says: 'Each spell has room for three charms.' },
    twice: { name: 'Held Twice', says: 'Your signature can be held twice.' },
  };
  // The virtues, each by what it rewards.
  static readonly virtues: Readonly<Record<VirtueName, { name: string; says: string }>> = {
    tree: { name: 'Tree', says: 'Stand still: you strike harder, and take less.' },
    moon: { name: 'Moon', says: 'Never stop: you quicken, and blows miss.' },
    sword: { name: 'Sword', says: 'Stay among them: you cast ever faster.' },
    eye: { name: 'Eye', says: 'Go unharmed: strike harder, and foresee a blow.' },
  };
  // The signatures that a mage can choose (DR-741), and the great spells that come with a level, by what the page says
  // of them then.
  static readonly signatures: Readonly<Record<SignatureName, { name: string; says: string }>> = {
    vast: { name: 'Fireball, vast', says: 'One, as wide as a room.' },
    string: { name: 'Fireball, in a string', says: 'Seven small ones, each beyond the last.' },
    stays: { name: 'Fireball, lasting', says: 'It stays where it fell, and burns.' },
  };
  static readonly greats: Readonly<Record<GreatName, string>> = { wall_of_fire: 'Wall of Fire', meteor_swarm: 'Meteor Swarm' };
  private static readonly slots: Readonly<Record<SlotName, string>> = { primary: 'Primary', area: 'Area', aura: 'Aura',
    reaction: 'Reaction', signature: 'Signature' };
  // What is offered, in words, each in the order it is taken by.
  static told({ spells, charm, slots = [], masteries, virtues, signatures, goes = [], works = [] }: Offered): Choice[] {
    if (virtues) { return virtues.map(v => ({ ...this.virtues[v], slot: 'Virtue', short: this.virtues[v].name })); }
    if (signatures) { return signatures.map(s => ({ ...this.signatures[s], slot: 'Signature', short: this.signatures[s].name })); }
    if (masteries) { return masteries.map(m => ({ ...this.masteries[m]!, short: this.masteries[m]!.name })); }
    const of = charm && this.charms[charm];
    return of ? slots.map(({ slot, spell }, n) => {
      const at = this.slots[slot], name = spell ? this.all[spell].name : 'Yourself';
      return { ...this.worked(works[n]), slot: at, name, says: (spell ? of.on[spell] : of.alone[slot])!,
        short: `${of.name} ${spell ? `on ${name}` : `as ${at.toLowerCase()}`}` };
    }) : spells.map((id, n) => ({ ...this.worked(works[n]), ...goes[n] && { slot: this.went(goes[n]) },
      name: this.all[id].name, says: this.all[id].says, short: this.all[id].name }));
  }
  private static went({ slot, instead }: Goes): string {
    return instead ? `${this.slots[slot]}, for ${this.all[instead].name}` : this.slots[slot];
  }
  // Which of one's own things it works with, in one line.
  private static worked(how?: Works): { works?: string } { return how ? { works: this.joined(how) } : {}; }
  private static joined({ with: other, of, makes, carries }: Works): string {
    const { name } = this.all[other];
    if (carries) { return `It carries your ${name} on with it.`; }
    if (of === 'heap') {
      return makes ? `Your ${name} then strikes them all together.` : `Strikes all that your ${name} gathers.`;
    }
    if (of === 'rimed') { return makes ? `Your ${name} breaks the ice.` : `Breaks the ice of your ${name}.`; }
    return makes ? `Your ${name} sets it alight.` : `Sets your ${name} alight.`;
  }
}
