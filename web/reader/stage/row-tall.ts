// Which rows have words on more than one line (DR-682): a row of one line is as close to the next as it can be, and one
// whose words wrap has more air over and under them (place.css), so that where one ends and the next begins is seen.
// Told by the row as it is drawn, whatever its width, and marked on it (data-tall), by one observer of every row.
export class RowTall {
  private static seen?: ResizeObserver;
  // A row watched from its indicator, which every row has.
  static watch(mark: HTMLElement | null): (() => void) | undefined {
    const row = mark?.parentElement;
    if (!row || typeof ResizeObserver === 'undefined') { return undefined; }
    // A row's words alone are its content box: the air the mark gives it is outside them, and is not seen as a change.
    RowTall.seen ??= new ResizeObserver(RowTall.told);
    RowTall.seen.observe(row);
    return RowTall.gone.bind(RowTall, row);
  }
  private static gone(row: Element) { RowTall.seen?.unobserve(row); }
  private static told(this: void, rows: ResizeObserverEntry[]) {
    for (const { target } of rows) {
      const own = getComputedStyle(target);
      target.toggleAttribute('data-tall', RowTall.tall((target as HTMLElement).offsetHeight, parseFloat(own.minHeight) || 0,
        parseFloat(own.lineHeight) || 0));
    }
  }
  // Grown by half a line or more past the least height it is given: one line never is, with or without the air.
  static tall(high: number, least: number, line: number): boolean { return least > 0 && high > least + line / 2; }
}
