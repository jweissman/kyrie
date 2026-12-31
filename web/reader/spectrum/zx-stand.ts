import { ZxGrids, type ZxRect } from './zx-grid';

// How a band stands in its region of the Spectrum's fight: each foe a small figure at the left with its words beside
// it (DR-631; the owner, 30 December: they liked it better "when the enemies were tiny and mostly just silhouettes"),
// one to a rank to three of them and two to a rank past that, six in view. Fixed by the region, by how many they are,
// and by their names and what they are, never by what befalls them. In cells of the screen.
export type ZxRoom = 'whole' | 'brief' | 'tight' | 'low';
export interface ZxStanding {
  // How many to a rank, in how many ranks, and how many of its words a card has room for.
  abreast: number; ranks: number; room: ZxRoom;
  // A figure's box, and a card's height.
  width: number; height: number; card: number;
}
// A foe's name, and what it is where its name has not said it.
interface Called { name: string; line?: string; great?: true }
export class ZxStand {
  // A character of the face, and a line of it, in cells; and what parts one foe from the next.
  static readonly char = 0.5;
  static readonly line = 0.625;
  static readonly apart = 0.25;
  // A name's least width in characters: "Banshee 3".
  static readonly name = 9;
  // A figure's box, thirty-two pixels by thirty-six, as it was until 27 December; and a great one's, met alone
  // (DR-547), twice that each way.
  static readonly figure = { width: 2, height: 2.25 } as const;
  static readonly great = 2;
  // And where a file of them is too low for that (six at 1024 by 768), a little smaller.
  static readonly small = 1.5;
  // The lines beside a figure, besides its name's own: whom it goes for, how hurt it is and what it is under; with
  // room, what it is (whole), and of two to a rank what its blow would cost, which one to a rank has in the line of
  // whom it goes for. With the least (tight), one under anything has that in the place of whom it goes for
  // (spectrum.css).
  static words(abreast: number, room: ZxRoom): number {
    return room === 'low' ? 1 : room === 'tight' ? 2 : room === 'brief' ? 3 : abreast > 1 ? 5 : 4;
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
  // The characters a foe's words have beside its figure, a character from it, or half of one of two to a rank.
  static chars(region: ZxRect, abreast: number, width: number = ZxStand.figure.width): number {
    const { char, apart } = ZxStand, gap = abreast > 1 ? char / 2 : char;
    const each = (region.width - 2 * char - (abreast - 1) * apart) / abreast;
    return Math.floor((each - width - gap) / char);
  }
  // A card's height: its figure's, or its words' where they are taller.
  private static card(height: number, lines: number): number { return Math.max(height, lines * ZxStand.line); }
  static foes(foes: readonly Called[], region: ZxRect): ZxStanding {
    // Two to a rank past three, but in a narrow region, which is higher for a file of them (ZxGrids.file).
    return ZxStand.band(foes, region, foes.length > 3 && region.height <= ZxGrids.foes ? 2 : 1);
  }
  // The company, as the foes stand: on a desk the same, and on a phone, where they are over the actions, two to a rank
  // as soon as there are two. Their names are fitted to a line (ZxCompany.called), and under it is one line more.
  static company(ours: readonly unknown[], region: ZxRect, phone = false): ZxStanding {
    return ZxStand.band(ours.map(() => ({ name: '' })), region, ZxStand.abreast(ours.length, phone), 1);
  }
  static abreast(many: number, phone: boolean): number { return many > (phone ? 1 : 3) ? 2 : 1; }
  // said: how many lines stand under a name, where it is not the foes' own.
  private static band(foes: readonly Called[], region: ZxRect, abreast: number, said?: number): ZxStanding {
    const ranks = Math.max(1, Math.ceil(foes.length / abreast));
    const k = foes.length === 1 && foes[0]!.great ? ZxStand.great : 1;
    const width = ZxStand.figure.width * k, height = ZxStand.figure.height * k;
    const chars = ZxStand.chars(region, abreast, width);
    const named = foes.reduce((most, f) => Math.max(most, ZxStand.lines(f.name, chars)), 1);
    // The region less half a cell over and under, shared by the ranks in view (six foes, the rest scrolled to).
    const shown = Math.min(6 / abreast, ranks), most = (region.height - 1 - (shown - 1) * ZxStand.apart) / shown;
    if (most < height) {
      return { abreast, ranks, room: 'low', width: ZxStand.small, height: ZxStand.small, card: Math.max(ZxStand.small, most) };
    }
    const room = (['whole', 'brief'] as const)
      .find(r => ZxStand.card(height, named + (said ?? ZxStand.words(abreast, r))) <= most) ?? 'tight';
    const card = Math.min(most, ZxStand.card(height, named + (said ?? ZxStand.words(abreast, room))));
    return { abreast, ranks, room, width, height, card };
  }
}
