import type { ZxRect } from './zx-grid';

// How a band stands in its region of the Spectrum's fight (DR-482: the foes are the picture of the page), fixed by how
// many they are and by the region, never by their words: one to three in a rank, each one's words under its figure or
// beside it, whichever way gives the largest figures and leaves every name its width. In half cells of the screen, so
// that a figure's pixels are whole ones.
export interface ZxStanding {
  // How many to a rank, in how many ranks, and whether each one's words stand under its figure, else beside it; brief:
  // a card too low for all of them.
  abreast: number; ranks: number; under: boolean; brief: boolean;
  // A figure's box, and a card's height, in cells.
  width: number; height: number; card: number;
}
export class ZxStand {
  // A character of the face, and a line of it, in cells; and what parts one foe from the next.
  static readonly char = 0.5;
  static readonly line = 0.625;
  static readonly apart = 0.25;
  // A name's least width in characters: "Banshee 3".
  static readonly name = 9;
  // The lines of words under a figure: a name, its bar and numbers, whether its blow is next, whom it goes for and what
  // that costs them; and of a low card a name, its bar and numbers and whom it goes for (spectrum.css, .zx-foes.brief).
  static words(brief: boolean): number { return brief ? 3.75 : 5.75; }
  // The least height in cells of a card with all of its words: its figure over them taller than they are, or beside
  // them, they and a line of what it is under (three ranks at 1366 by 650 had run each foe's last line into the next).
  static whole(under: boolean): number { return under ? 8 : (ZxStand.words(false) + 1) * ZxStand.line; }
  static of(foes: number, region: ZxRect): ZxStanding {
    const ways = [1, 2, 3].filter(n => n <= Math.max(1, foes))
      .flatMap(n => [true, false].map(under => ZxStand.way({ foes, abreast: n, under }, region)));
    // As large as the smaller of its two sides, a figure being about as wide as tall; and where two ways come to the
    // same, the one with fewer places left empty.
    return ways.reduce((best, w) => ZxStand.size(w) > ZxStand.size(best) ? w : best);
  }
  private static size(s: ZxStanding): number { return Math.min(s.width, s.height); }
  // A band stood one way: its figures none at all where a name would not have its width, or its words their height.
  private static way({ foes, abreast, under }: { foes: number; abreast: number; under: boolean },
    region: ZxRect): ZxStanding {
    // The region less a character at either side, and half a cell over and under.
    const { apart, char, name } = ZxStand, ranks = Math.max(1, Math.ceil(foes / abreast));
    const card = (region.height - 1 - (ranks - 1) * apart) / ranks;
    const each = (region.width - 2 * char - (abreast - 1) * apart) / abreast;
    const width = under ? each : each - (name + 1) * char, brief = card < ZxStand.whole(under);
    const words = ZxStand.words(brief) * ZxStand.line, height = under ? card - words : card;
    return { abreast, ranks, under, brief, card, height: ZxStand.half(height),
      width: each < name * char || words > card ? 0 : ZxStand.half(Math.min(width, card * 1.25)) };
  }
  private static half(cells: number): number { return Math.max(0.5, Math.floor(cells * 2) / 2); }
}
