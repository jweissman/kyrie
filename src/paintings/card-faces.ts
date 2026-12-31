import arcana from '../../data/catalog/items/arcana.json';
import faces from '../../data/arcana/faces.json';
import making from '../../data/origins/making.json';
import { Likeness } from './likeness';
import { CardPictures, type CardCrop, type CardPicture } from '../ports/card-picture';

// Each card of the arcana by its face (OR-8188; the owner, 10 December: "use the old masters paintings for the tarot
// cards; many are aligned with arcana or function well as cards"), read from data alone, so that a card added to the
// catalog needs no change here or on the page:
// - a black card (data/arcana/faces.json's black) is its cell of the owner's pixel-art sheet
//   (data/origins/making.json's card figures: the strip of three, or a sheet of its own);
// - a card faces.json gives an old master (the twenty-two major arcana, by the id the catalog's names it by, the_ or
//   arcanum_ before it; a card found apart, by its catalog id) is that painting, cropped as faces.json crops it;
// - any other card of the catalog is the painting its entry names (portrait), covering the card about its middle.
// A card with none of these is drawn by no picture (the spec, test/small/card-faces, holds that there is none).
export class CardFaces {
  static readonly ids: readonly string[] = Object.keys(arcana.items);
  static of(id: string): CardPicture | undefined {
    if (!CardFaces.ids.includes(id)) { return undefined; }
    return CardFaces.black(id) ?? CardFaces.painted(id);
  }
  private static black(id: string): CardPicture | undefined {
    const b = faces.black.find(x => x.id === id) as { cell: number; sheet?: string } | undefined;
    if (!b) { return undefined; }
    const fig = making['card figures'], own = b.sheet && b.sheet !== fig.sheet;
    return CardPictures.figure({ sheet: b.sheet ?? fig.sheet, at: b.cell, of: own ? 1 : fig.cells.length,
      w: fig.w, h: fig.h });
  }
  private static painted(id: string): CardPicture | undefined {
    const bare = id.replace(/^(the_|arcanum_)/, '');
    const face: { painting: string; crop?: CardCrop } | undefined = CardFaces.found.find(x => x.id === id)
      ?? faces.major.find(x => x.id === bare);
    const painting = face?.painting ?? (arcana.items as Record<string, { portrait?: string }>)[id]?.portrait;
    if (!painting || !(face || Likeness.ids.has(painting))) { return undefined; }
    return CardPictures.painted(painting, face?.crop);
  }
  // A calling's small figure, where the owner's sheet has one (making.json's figures; FigureMark draws it, OR-2512).
  static calling(id: string): { sheet: string; at: number; of: number } | undefined {
    const { sheet, cells } = making.figures, at = cells.indexOf(id);
    return at < 0 ? undefined : { sheet, at, of: cells.length };
  }
  private static readonly found: { id: string; painting: string; crop?: CardCrop }[] =
    (faces as { found?: { id: string; painting: string; crop?: CardCrop }[] }).found ?? [];
}
