type Way = readonly [across: number, down: number];
// The keys of the pack's page: an arrow goes to the nearest thing that way, and Escape lets go of what is in the hand.
// Enter and the space bar press, as they do on any button.
export class PackKeys {
  private static readonly ways: Readonly<Record<string, Way>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    ArrowUp: [0, -1], ArrowDown: [0, 1] };
  static on(e: KeyboardEvent, root: HTMLElement, lets: () => void): void {
    if (e.key === 'Escape') { lets(); return; }
    const way = this.ways[e.key];
    if (!way) { return; }
    e.preventDefault();
    const all = [...root.querySelectorAll<HTMLElement>('[data-nav]')], from = all.find(el => el === document.activeElement);
    (from ? this.nearest(from, all, way) : root.querySelector<HTMLElement>('.pack-tile'))?.focus();
  }
  private static nearest(from: HTMLElement, all: readonly HTMLElement[], [x, y]: Way): HTMLElement | undefined {
    const [fx, fy] = this.middle(from), near = all.filter(el => el !== from).flatMap(el => {
      const [tx, ty] = this.middle(el), dx = tx - fx, dy = ty - fy, on = dx * x + dy * y;
      return on > 8 ? [{ el, far: on + 3 * Math.abs(dx * y + dy * x) }] : [];
    });
    return near.toSorted((a, b) => a.far - b.far)[0]?.el;
  }
  private static middle(el: HTMLElement): Way {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
  }
}
