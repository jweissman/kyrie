import type { HallDraws } from './hall-draws';
import type { Body, CardId, Signature, Slot } from './hall-types';

// What a card changes: the spell that goes off by itself, the signature, whoever plays, and from how far off a spark
// comes to them.
export interface Kit { slot: Slot; signature: Signature; you: Body; sparks: { reach: number } }

// The cards that a level is a choice of (OR-14055): each does one plain thing, at once, and lasts as long as the run.
// key: the one it is done by, where that is the player's own to do.
export class HallCards {
  private static readonly offered = 3;
  static readonly all: Readonly<Record<CardId, { name: string; says: string; key?: string }>> = {
    missile: { name: 'Another missile', says: 'One more goes off each time, at another foe.' },
    wait: { name: 'A shorter wait', says: 'The missile goes off a seventh sooner.' },
    reach: { name: 'A longer reach', says: 'Sparks come to you from two squares further.' },
    shield: { name: 'A shield', says: 'The next three bites do nothing.' },
    legs: { name: 'Quicker legs', says: 'You run a tenth faster.' },
    fan: { name: 'A wider fan', says: 'Your fan of missiles has two more.', key: 'Q' },
    rest: { name: 'A shorter rest', says: 'Your fan is ready a quarter sooner.', key: 'Q' },
    whole: { name: 'A deep breath', says: 'You are whole again.' },
  };
  // Whether a card still does anything: one that has gone as far as it goes is not offered.
  static open(card: CardId, { slot, signature, sparks, you: { pace, fighter: { hp, maxHp } } }: Kit): boolean {
    const open: Readonly<Record<CardId, boolean>> = { missile: (slot.many ?? 1) < 5, wait: slot.every > 0.4,
      reach: sparks.reach < 8, shield: true, legs: pace < 9.5, fan: signature.many < 13, rest: signature.every > 4,
      whole: hp < maxHp };
    return open[card];
  }
  static takes(card: CardId, { slot, signature, sparks, you, you: { fighter } }: Kit): void {
    switch (card) {
      case 'missile': slot.many = (slot.many ?? 1) + 1; break;
      case 'wait': slot.every *= 0.85; break;
      case 'reach': sparks.reach += 2; break;
      case 'shield': you.wards = (you.wards ?? 0) + 3; break;
      case 'legs': you.pace *= 1.1; break;
      case 'fan': signature.many += 2; signature.spread += 0.25; break;
      case 'rest': signature.every *= 0.75; break;
      case 'whole': fighter.hp = fighter.maxHp; break;
    }
  }
  // Three of those that are still open, by the hall's draws for a level.
  static deal(kit: Kit, draws: HallDraws, level: number): readonly CardId[] {
    const open = (Object.keys(this.all) as CardId[]).filter(c => this.open(c, kit));
    return open.map(c => ({ c, at: draws.of('card', level, c) })).sort((a, b) => a.at - b.at)
      .slice(0, this.offered).map(({ c }) => c);
  }
}
