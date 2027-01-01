import type { Look } from './arena-figure';
import { Callings, type Dressed } from './figure/callings';
import type { DyeName } from './figure/dyes';
import type { Inks } from './figure/inks';
import type { Manner } from './figure/stances';
import type { V } from './figure/space';
import { Wardrobe } from './figure/wardrobe';

// What somebody wears, a thing to a place, and of whose calling their plain clothes are cut; what those are dyed with,
// a robe or a tunic as it is; and how they bear themselves, where that is not as others of it do.
interface Dress { as: string; on: Readonly<Record<string, string>>; robe?: readonly [DyeName, DyeName];
  tunic?: readonly [DyeName, DyeName, DyeName]; inks?: Partial<Inks>; manner?: Manner }

// How those who stand in the castle are dressed (Person.wears), from the one wardrobe there is: in the round, and the
// same by hand. Each is told from the rest by cloth and by bearing; the king's scarlet nobody else has.
export class ArenaDress {
  private static readonly all: Readonly<Record<string, Dress>> = {
    king: { as: 'mystic', on: { body: 'cloth', feet: 'boots', cloak: 'cloak' }, robe: ['scarlet', 'linen'],
      manner: 'square', inks: { cloak: [158, 152, 142], hair: [168, 164, 156], belt: [64, 52, 44] } },
    chaplain: { as: 'mystic', on: { body: 'cloth', feet: 'boots' }, robe: ['linen', 'grey'],
      inks: { hair: [122, 76, 46] } },
    librarian: { as: 'mage', on: { head: 'cowl', body: 'cloth', feet: 'boots' }, robe: ['gall', 'walnut'],
      inks: { hood: [88, 72, 58], hair: [134, 130, 124] } },
    cook: { as: 'commoner', on: { body: 'cloth', feet: 'boots' }, tunic: ['linen', 'wool', 'walnut'], manner: 'square',
      inks: { hair: [112, 62, 36], belt: [150, 142, 124] } },
    scullion: { as: 'commoner', on: { body: 'cloth', feet: 'boots' }, tunic: ['tan', 'walnut', 'gall'],
      inks: { hair: [52, 40, 32] } },
    drawer: { as: 'mage', on: { body: 'cloth', feet: 'boots' }, robe: ['green', 'linen'], manner: 'easy',
      inks: { hair: [44, 34, 30] } },
    warden: { as: 'warrior', on: { head: 'iron_helm', body: 'ring', weapon: 'longsword', feet: 'boots', cloak: 'cloak' } },
    sexton: { as: 'mystic', on: { head: 'hood', body: 'cloth', weapon: 'staff', feet: 'boots' }, robe: ['grey', 'gall'],
      manner: 'learned', inks: { hood: [76, 72, 68] } },
  };
  private static of({ as, on, robe, tunic, inks, manner }: Dress): Dressed {
    const cut = robe ? Wardrobe.robe(...robe) : tunic && Wardrobe.tunic(...tunic);
    const { look, stance } = Callings.dressed(as, on, { ...cut?.inks, ...inks });
    return { look, stance: manner ? stance.replace(/^\w+/, manner) as Dressed['stance'] : stance };
  }
  // By the card.
  static get round(): Record<string, Dressed> {
    return Object.fromEntries(Object.entries(this.all).map(([name, dress]) => [name, this.of(dress)]));
  }
  // By hand, in the same colours.
  static flat(wears: string): Look {
    const dress = this.all[wears];
    return this.looks[wears] ??= dress ? this.drawn(this.of(dress), !!dress.robe) : {};
  }
  private static readonly looks: Record<string, Look> = {};
  private static drawn({ look: { inks, parts } }: Dressed, robe: boolean): Look {
    const body = parts.includes('mail') ? inks.mail : inks.cloth, hood = parts.includes('hood') ? inks.hood : undefined;
    return { cloth: this.ink(body), shade: this.ink(body, 0.74), dim: this.ink(body, 0.52), belt: this.ink(inks.belt),
      hose: this.ink(inks.hose), far: this.ink(inks.hose, 0.6), skin: this.ink(inks.skin),
      hair: this.ink(hood ?? (parts.includes('helm') ? inks.helm : inks.hair)),
      ...parts.includes('cloak') && { cloak: this.ink(inks.cloak) }, ...robe && { robe },
      ...parts.includes('sword') ? { holds: 'sword' } : parts.includes('staff') && { holds: 'staff' } };
  }
  private static ink(colour: V, by = 1): string { return `rgb(${colour.map(n => Math.round(n * by)).join()})`; }
}
