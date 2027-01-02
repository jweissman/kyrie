import type { PackJoin } from '../../../src/presentation/pack-work';

interface Spot { x: number; top: number; lane: number }
// The threads of the sheet: from a word of whatever makes a thing to the word of each that uses it. They leave and come
// in by the top of a picture, go along in the space above a lane, and up and down in a gap of their own; so that none
// goes by a word or across a picture. Of all that use the same thing of the same maker, there is one trunk.
export class SheetThreads {
  private static readonly space = 'http://www.w3.org/2000/svg';
  private static readonly turn = 7;
  private readonly svg = document.createElementNS(SheetThreads.space, 'svg');
  constructor(private readonly lanes: HTMLElement, private readonly joins: readonly PackJoin[]) {
    this.svg.setAttribute('class', 'sheet-threads');
    this.svg.setAttribute('aria-hidden', 'true');
    lanes.append(this.svg);
  }
  draws(): void {
    this.svg.replaceChildren();
    this.along.clear();
    const gap = this.lanes.querySelector('.sheet-heads .sheet-gap')?.getBoundingClientRect();
    if (!gap?.width) { return; }
    const trunks = [...new Set(this.joins.map(j => `${j.from} ${j.of} ${j.at}`))];
    for (const [n, trunk] of trunks.entries()) {
      const mine = this.joins.filter(j => `${j.from} ${j.of} ${j.at}` === trunk), { from, at, of } = mine[0]!;
      const spot = this.spot(from, at);
      if (!spot) { continue; }
      const x = gap.left - this.lanes.getBoundingClientRect().left + gap.width * (n + 1) / (trunks.length + 1);
      const y = this.above(from, spot.lane), part = this.part(of);
      for (const join of mine) { this.goes(part, { x, y, spot }, join); }
    }
  }
  // How many threads go along above a lane already, each a little over the last.
  private readonly along = new Map<string, number>();
  private above(lane: string, top: number): number {
    const n = this.along.get(lane) ?? 0;
    this.along.set(lane, n + 1);
    return top - 7 - n * 6;
  }
  private static made(tag: string): SVGElement { return document.createElementNS(this.space, tag); }
  private part(of: string): SVGElement {
    const part = SheetThreads.made('g');
    part.setAttribute('data-of', of);
    this.svg.append(part);
    return part;
  }
  private spot(lane: string, is: string): Spot | undefined {
    const of = this.lanes.querySelector(`[data-lane="${lane}"]`);
    const pic = of?.querySelector(`[data-is="${is}"] .lane-pic`);
    if (!of || !pic) { return undefined; }
    const all = this.lanes.getBoundingClientRect(), at = pic.getBoundingClientRect();
    const { top } = of.getBoundingClientRect();
    return { x: at.left + at.width / 2 - all.left, top: at.top - all.top, lane: top - all.top };
  }
  private goes(part: SVGElement, { x, y, spot }: { x: number; y: number; spot: Spot }, join: PackJoin): void {
    const to = this.spot(join.to, join.with);
    if (!to) { return; }
    const { turn: q } = SheetThreads, over = this.above(join.to, to.lane);
    const [down, aside] = [over > y ? 1 : -1, to.x > x ? 1 : -1];
    const [path, head, says] = [SheetThreads.made('path'), SheetThreads.made('path'), SheetThreads.made('text')];
    path.setAttribute('d', [`M${spot.x} ${spot.top}V${y + q}Q${spot.x} ${y} ${spot.x + q} ${y}H${x - q}`,
      `Q${x} ${y} ${x} ${y + q * down}V${over - q * down}Q${x} ${over} ${x + q * aside} ${over}H${to.x - q * aside}`,
      `Q${to.x} ${over} ${to.x} ${over + q}V${to.top - 1}`].join(''));
    head.setAttribute('d', `M${to.x - 4} ${to.top - 6}l4 5 4-5`);
    if (!join.times) { path.setAttribute('stroke-dasharray', '3 5'); }
    says.setAttribute('x', String(Math.max(x, to.x) + 12));
    says.setAttribute('y', String(over + 4));
    says.textContent = join.says;
    part.append(path, head, says);
  }
}
