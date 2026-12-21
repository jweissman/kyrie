import type { Catalog, CardFace } from '../../src/creation/protocol';
import { ItemCatalog } from '../../src/item-catalog';
import type { Charm } from '../../src/rules/catalog-schema';
import faces from '../../data/arcana/faces.json';
import making from '../../data/origins/making.json';

// The cards a life may begin with, as creation is given them (CardDraw deals among them): the black cards (the
// arcana's dark suit: doc/design/arcana-2026-11-29.md (archived: docs-prune-2026-12-28)), each said plainly as the
// catalog tells it (Charm.told), its
// face a cell of the cards' sheet or a sheet of its own; and the twenty-two Major Arcana (doc/design/
// direction-2026-12-01-perks.md), each its gift and its drawback (Charm.arcanum), its numeral and its face, a painting
// of the corpus cropped as a card (data/arcana/faces.json, the one face the window table draws too).
export class CreationArcana {
  static cards(): NonNullable<Catalog['cards']> {
    const { sheet, cells, w, h, own } = making['card figures'], sheets: Record<string, string> = own;
    return making.cards.map(id => {
      const item = ItemCatalog.canon.definition(id)!, charm = item.charm!, major = charm.arcanum;
      if (major) {
        return { id, name: item.name, line: item.description, gift: major.gift, price: [major.bound], perk: major.gift,
          arcanum: CreationArcana.face(id, major) };
      }
      const told = charm.told!, alone = sheets[id];
      return { id, name: item.name, line: item.description, gift: told.gift,
        ...told.battle ? { battle: told.battle } : {}, price: [...told.price], perk: told.perk,
        figure: alone ? { sheet: alone, at: 0, of: 1, w, h }
          : { sheet, at: cells.indexOf(id), of: cells.length, w, h } };
    });
  }
  // A Major Arcanum's face: its numeral, the painting the arcana's faces give it and the card's crop of it; dealt only
  // where neither half waits on a row (Charm.arcanum.unbuilt).
  private static face(id: string, major: NonNullable<Charm['arcanum']>): CardFace {
    const at = faces.major.find(m => m.n === major.n);
    if (!at) { throw new Error(`The arcanum ${id} has no face numbered ${major.n} in data/arcana/faces.json`); }
    const placeholder = (at as { placeholder?: boolean }).placeholder;
    return { numeral: CreationArcana.numerals[major.n]!, painting: at.painting, crop: { ...at.crop },
      bound: major.bound, dealt: !major.unbuilt, ...placeholder ? { placeholder: true as const } : {} };
  }
  static readonly numerals = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII',
    'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
}
