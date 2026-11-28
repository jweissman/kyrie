// The instruments' few words of terminal drawing (the owner, 28 November: "colorized meters for most percentage
// things … a tiny TUI system for our instruments"): a meter for a share out of a hundred, coloured by how far it is
// from whole, and a padded label. Plain where colour is unwanted (NO_COLOR, a pipe, a CI summary), so a reading copied
// anywhere still reads.
export class Tui {
  static readonly cells = 20;
  // Colour on a terminal unless the reader asked for none.
  static colour(stream: { isTTY?: boolean } = process.stdout): boolean {
    return !!stream.isTTY && !process.env.NO_COLOR;
  }
  // A value from 0 to 100 as a bar of cells, red under 40, amber under 75, green above.
  static meter(value: number, coloured: boolean, cells = Tui.cells): string {
    const share = Math.max(0, Math.min(100, value)), full = Math.round(share / 100 * cells);
    const bar = '█'.repeat(full) + '░'.repeat(cells - full);
    return coloured ? `${this.hue(share)}${bar}\x1b[0m` : bar;
  }
  // A count against the largest beside it, as a neutral bar: a size, not a judgement, so never coloured.
  static bar(value: number, max: number, cells = 12): string {
    const full = max > 0 ? Math.round(Math.max(0, Math.min(1, value / max)) * cells) : 0;
    return '▇'.repeat(full) + ' '.repeat(cells - full);
  }
  static dim(text: string, coloured: boolean): string { return coloured ? `\x1b[2m${text}\x1b[0m` : text; }
  static bold(text: string, coloured: boolean): string { return coloured ? `\x1b[1m${text}\x1b[0m` : text; }
  // A label padded to a column, and its number right-aligned in the next.
  static row(label: string, width: number, value: string, valueWidth = 6): string {
    return `${label.padEnd(width)}${value.padStart(valueWidth)}`;
  }
  private static hue(share: number): string { return share < 40 ? '\x1b[31m' : share < 75 ? '\x1b[33m' : '\x1b[32m'; }
}
