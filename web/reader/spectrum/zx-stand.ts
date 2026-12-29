import type { ZxRect } from './zx-grid';

// How a band stands in its region of the Spectrum's fight (DR-482: the foes are the picture of the page), fixed by the
// region and by how many they are, their names and what they are, never by what befalls them: one to three in a rank,
// each one's words under its figure or beside it, whichever way gives the largest figures and leaves every name its
// width. In half cells of the screen, so that a figure's pixels are whole ones.
export interface ZxStanding {
  // How many to a rank, in how many ranks, and whether each one's words stand under its figure, else beside it; brief:
  // a card too low for all of them.
  abreast: number; ranks: number; under: boolean; brief: boolean;
  // A figure's box, and a card's height, in cells.
  width: number; height: number; card: number;
}
// A foe's name, and what it is where its name has not said it.
interface Called { name: string; line?: string }
export class ZxStand {
  // A character of the face, and a line of it, in cells; and what parts one foe from the next.
  static readonly char = 0.5;
  static readonly line = 0.625;
  static readonly apart = 0.25;
  // A name's least width in characters: "Banshee 3".
  static readonly name = 9;
  // The lines of words under a figure: a name, its bar and numbers, whether its blow is next, whom it goes for and what
  // that costs them; and of a low card a name, its bar and numbers and whom it goes for (spectrum.css, .zx-foes.brief).
  // named: the lines the longest of their names takes; each past the first is the figures' to give up. "Pernel Pike's
  // double" on three lines had pushed how hurt it was off the foot of its card (returner-v3-3, P167; OR-12265).
  static words(brief: boolean, named = 1): number { return (brief ? 2.75 : 4.75) + named; }
  // The least height in cells of a card with all of its words: its figure over them taller than they are, or beside
  // them, they and a line of what it is under (three ranks at 1366 by 650 had run each foe's last line into the next).
  static whole(under: boolean, named = 1): number {
    return under ? 8 + (named - 1) * ZxStand.line : (ZxStand.words(false, named) + 1) * ZxStand.line;
  }
  // How many lines a name takes in so many characters, broken between its words, and within one longer than the line.
  static lines(name: string, chars: number): number {
    let lines = 1, at = 0;
    for (const { length } of name.split(' ')) {
      if (at && at + 1 + length > chars) { lines++; at = 0; }
      const over = Math.max(0, Math.ceil(length / chars) - 1);
      lines += over; at += (at ? 1 : 0) + length - over * chars;
    }
    return lines;
  }
  // A great one alone has the region (DR-547); any other alone is as large as one of two would be, in its middle.
  static foes(foes: readonly (Called & { great?: true })[], region: ZxRect): ZxStanding {
    if (foes.length !== 1 || foes[0]!.great) { return ZxStand.of(foes.length, region, foes); }
    return { ...ZxStand.of(2, region, [foes[0]!, foes[0]!]), abreast: 1, ranks: 1 };
  }
  static of(foes: number, region: ZxRect, called: readonly Called[] = []): ZxStanding {
    const ways = [1, 2, 3].filter(n => n <= Math.max(1, foes))
      .flatMap(n => [true, false].map(under => ZxStand.way({ foes, abreast: n, under, called }, region)));
    // As large as the smaller of its two sides, a figure being about as wide as tall; and where two ways come to the
    // same, the one with fewer places left empty. Where no way has room for every line of their names, as they would
    // stand by shorter ones, the rest scrolled to.
    const best = ways.reduce((most, w) => ZxStand.size(w) > ZxStand.size(most) ? w : most);
    return best.width || !called.length ? best : ZxStand.of(foes, region);
  }
  private static size(s: ZxStanding): number { return Math.min(s.width, s.height); }
  // A band stood one way: its figures none at all where a name would not have its width, or its words their height.
  private static way({ foes, abreast, under, called }: { foes: number; abreast: number; under: boolean;
    called: readonly Called[] }, region: ZxRect): ZxStanding {
    // The region less a character at either side, and half a cell over and under.
    const { apart, char, name } = ZxStand, ranks = Math.max(1, Math.ceil(foes / abreast));
    const card = (region.height - 1 - (ranks - 1) * apart) / ranks;
    const each = (region.width - 2 * char - (abreast - 1) * apart) / abreast;
    const width = under ? each : each - (name + 1) * char;
    // What a name has to stand in: its card's width, or beside a figure as wide as it may be, a name's least.
    const chars = Math.floor((under ? each : Math.max(name * char, each - card * 1.25 - char)) / char);
    // What they are is said on a card with room for all, and on none with less; past a line, it is the figures' too.
    const named = ZxStand.most(called, c => ZxStand.lines(c.name, chars));
    const all = ZxStand.most(called, c => ZxStand.lines(c.name, chars) + ZxStand.lines(c.line ?? '', chars) - 1);
    const brief = card < ZxStand.whole(under, all), words = ZxStand.words(brief, brief ? named : all) * ZxStand.line;
    const height = under ? card - words : card, least = under && called.length ? 0.5 : 0;
    return { abreast, ranks, under, brief, card, height: ZxStand.half(height),
      width: each < name * char || words + least > card ? 0 : ZxStand.half(Math.min(width, card * 1.25)) };
  }
  private static most(called: readonly Called[], lines: (c: Called) => number): number {
    return called.reduce((most, c) => Math.max(most, lines(c)), 1);
  }
  private static half(cells: number): number { return Math.max(0.5, Math.floor(cells * 2) / 2); }
}
