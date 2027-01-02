import { Traits } from '../ports/traits';
import type { CreationStep } from './creation-flow';
import type { Catalog } from './protocol';

export type Family = 'gold' | 'blue' | 'red' | 'green' | 'violet';
// The perks a life may begin with, one of each of the Atlas's five families (the owner, 26 November: "perk selection at
// startup is very important for character differentiation"; perks organised by the Atlas's tones; OR-153): gold's
// wisdom and insight, blue's perception and lore, red's tactics, green's trade, violet's mathematics (proof, and the
// Mathematical Age's relics). Each is a perk declared in Mercy and offered at creation (data/rules/perks.mercy,
// OR-6090), held as a trait of the perk category. Its family is not written: it is read from what its effects touch
// (PerkForms.tone), for the reference to say; no row is coloured by it. Its emblem is its glyph.
export class CreationPerks {
  // Each family by what it is about, as a page says it (a colour's name means nothing to a reader: OR-2901).
  static readonly about: Readonly<Record<Family, string>> = { gold: 'Wisdom and insight', blue: 'Perception and lore',
    red: 'Tactics', green: 'Trade', violet: 'Mathematics' };
  static get offered(): readonly (readonly [string, Family])[] {
    return Object.entries(Traits.table()).flatMap(([id, t]) => t.perk?.offered === 'creation' && t.perk.tone
      ? [[id, t.perk.tone as Family] as const] : []);
  }
  // Each perk's emblem, of those the page draws (data: Emblems).
  static get emblems(): Readonly<Record<string, string>> {
    return Object.fromEntries(this.offered.flatMap(([id]) => {
      const glyph = Traits.of(id)?.perk?.glyph;
      return glyph ? [[id, glyph]] : [];
    }));
  }
  // A loadout's emblem, by what it is: simple gear, or arms.
  private static readonly kit = { simple: 'craft', any: 'life_arms' } as const;
  // What a perk is said to be where it is considered: what it is, in its first words, then what it buys in play
  // (OR-1684): "Knows what things are worth and how to talk a price down. Persuasion +2, for talking people round."
  static said(perk: { line: string; buys?: string }): string {
    const what = perk.line.split(':')[0]!.replace(/\.$/, '');
    return perk.buys ? `${what}. ${perk.buys.charAt(0).toUpperCase()}${perk.buys.slice(1)}.` : perk.line;
  }
  // The perk asked: a row each, a page of them at a time (CreationPages: three and More…), what it gives beside its
  // name, and its whole account as it is considered.
  // The emblems are read once for the page, not once a row: every trait of the catalog is gone over for them.
  static step(perks: Catalog['perks']): CreationStep {
    const emblems = this.emblems;
    return { id: 'perk', ask: 'Choose your perk', present: 'rows', emblems: true,
      cards: perks.map(x => ({ id: x.id, name: x.name, line: x.line, say: this.said(x),
        emblem: emblems[x.id] ?? (x.lot ? this.kit[x.lot] : x.id), ...x.gives ? { aside: x.gives } : {},
        ...x.buys ? { whole: true as const } : {} })) };
  }
  // The one a life begun at once is given, by its name, so the same life is given the same.
  // Among those offered (all five, unless the setting narrows them: CreationOffers).
  static drawn(name: string, among: readonly string[] = this.offered.map(([id]) => id)): string {
    const n = [...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
    return among[n % among.length]!;
  }
}
