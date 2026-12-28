// A page of a sheet asked for by its name from elsewhere (the aside's aims, a character's rehearsal, a place's
// development to spend), not turned to from the sheet's own rows: its way back is where it was asked from, never the
// page it is folded under, which was not opened (OR-12959: Escape from the aims came to "Something else…", and the
// scene was two presses further).
export class SheetApart {
  private static readonly asked = 'asked:';
  static readonly rehearsal = 'rehearsal';
  static page(name: string): string { return `${this.asked}${name}`; }
  // Whether the page is this one asked for by its name, or a page under it.
  static holds(page: string | undefined, name: string): boolean { return page?.split('>')[0] === this.page(name); }
  // The page the company gathers on to rehearse a fight, as it was asked for: by its name, or from the sheet.
  static gathered(page: string | undefined): string {
    return this.holds(page, this.rehearsal) ? this.page(this.rehearsal) : this.rehearsal;
  }
}
