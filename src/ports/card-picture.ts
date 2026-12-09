
// A card's face as every page draws it (the owner, 10 December, OR-8188: "a 'card treatment' pipeline for the tarot
// cards"; and the same evening, "use the old masters paintings for the tarot cards"): the picture the face is cut
// from and the card's window on it. A painted card is an old master's painting of the corpus (its large copy, so that a
// card drawn large keeps its detail), cut by the card's crop (fractions of the painting's width and height; none, the
// painting covers the card about its middle); a black card is a cell of the owner's pixel-art sheet (pixel: the cell's
// size, which cell and how many the sheet holds), drawn only at whole multiples of its pixels. whole: the picture
// opened full, uncropped (a painting's large copy; a black card's own sheet, drawn by its cell).
export interface CardCrop { x: number; y: number; w: number; h: number }
export interface CardPicture {
  src: string; whole: string; crop?: CardCrop;
  pixel?: { w: number; h: number; at: number; of: number };
}
export class CardPictures {
  // A card is 128 by 200 (the owner's black cards, and the major arcana's crops: data/arcana/faces.json).
  static readonly w = 128;
  static readonly h = 200;
  static painted(painting: string, crop?: CardCrop): CardPicture {
    const src = `paintings/large/${painting}.webp`;
    return { src, whole: src, ...crop ? { crop: { ...crop } } : {} };
  }
  // Where a page finds a sheet of figures (the owner's pixel art: the black cards, the callings): beside the
  // paintings, the same bytes as assets/ (FigureMark.src).
  static sheet(name: string): string { return `paintings/figures/${name}.png`; }
  static figure(f: { sheet: string; at: number; of: number; w?: number; h?: number }): CardPicture {
    const src = CardPictures.sheet(f.sheet);
    return { src, whole: src, pixel: { w: f.w ?? CardPictures.w, h: f.h ?? CardPictures.h, at: f.at, of: f.of } };
  }
}
