import type { HallDraws } from './hall-draws';
import { HallSlots } from './hall-slots';
import type { Body, CardId, Signature, Slot, SpellId } from './hall-types';

// What a card changes: the missile, what stands in the slots besides, the signature, whoever plays, and from how far off a spark comes to
// them.
export interface Kit { missile: Slot; signature: Signature; you: Body; sparks: { reach: number }; slots: HallSlots }

// The cards that a level is a choice of (OR-14055): each does one plain thing, at once, and lasts as long as the run.
// Each is there because whoever takes it walks otherwise for the next minute: one that only did more of the same, as a
// shorter wait did, is no choice. key: the one it is done by, where that is the player's own to do.
export class HallCards {
  private static readonly offered = 3;
  static readonly all: Readonly<Record<CardId, { name: string; says: string; key?: string }>> = {
    hands: { name: 'Burning Hands', says: 'Flames go out before you, the way you go, on all within three squares.' },
    sphere: { name: 'Flaming Sphere', says: 'A ball of fire rolls about you, and burns whoever it rolls into.' },
    web: { name: 'Web', says: 'A web is spun behind you and stays there. It holds them, slows you, and burns.' },
    reach: { name: 'A longer reach', says: 'Sparks come to you from two squares further.' },
    shield: { name: 'A shield', says: 'The next three bites do nothing.' },
    legs: { name: 'Quicker legs', says: 'You run a tenth faster.' },
    fan: { name: 'One more missile', says: 'One more goes off each time, and two more in your fan.' },
    whole: { name: 'A deep breath', says: 'You are whole again.' },
  };
  private static spell(card: CardId): card is SpellId { return card in HallSlots.from; }
  // Whether a card still does anything: one that has gone as far as it goes is not offered.
  static open(card: CardId, { signature, sparks, slots, you: { pace, fighter: { hp, maxHp } } }: Kit,
    level: number): boolean {
    if (this.spell(card)) { return slots.open(card, level); }
    return { reach: sparks.reach < 11, shield: true, legs: pace < 9.5, fan: signature.many < 21,
      whole: hp < maxHp }[card];
  }
  static takes(card: CardId, { missile, signature, sparks, slots, you, you: { fighter } }: Kit): void {
    switch (card) {
      case 'hands': case 'sphere': case 'web': slots.takes(card); break;
      case 'reach': sparks.reach += 2; break;
      case 'shield': you.wards = (you.wards ?? 0) + 3; break;
      case 'legs': you.pace *= 1.1; break;
      case 'fan': missile.many = (missile.many ?? 1) + 1; signature.many += 2; signature.spread += 0.25; break;
      case 'whole': fighter.hp = fighter.maxHp; break;
    }
  }
  // Three of those that are still open, by the hall's draws for a level; one of them a spell, while one can be taken.
  static deal(kit: Kit, draws: HallDraws, level: number): readonly CardId[] {
    const open = (Object.keys(this.all) as CardId[]).filter(c => this.open(c, kit, level))
      .map(c => ({ c, at: draws.of('card', level, c) })).sort((a, b) => a.at - b.at).map(({ c }) => c);
    const dealt = open.slice(0, this.offered), spell = open.find(c => this.spell(c));
    return !spell || dealt.includes(spell) ? dealt : [...dealt.slice(1), spell];
  }
}
