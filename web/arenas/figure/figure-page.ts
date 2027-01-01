import { FigureCells, type Both } from './figure-cells';
import { FigureFloor } from './figure-floor';
import { FigureHands } from './figure-hands';
import { Moves, type Move } from './moves';

type Spot = readonly [number, number];

// One figure, looked at closely (DR-697, OR-14191): large on the floor, and beside it at the size it is played. It is
// turned, brought near, slowed, or held at any moment of what it does; and shown from eight sides, or by its outline.
export class FigurePage {
  // As large as the hall shows them by itself, in points of the page to a square.
  private static readonly played = 53;
  private static readonly names: Readonly<Record<Move, string>> = { stand: 'Stand', walk: 'Walk', run: 'Run' };
  private readonly floor: FigureFloor;
  private readonly cells: FigureCells;
  // The same large, for the few ways of facing looked at last.
  private readonly large: { way: number; cells: FigureCells }[] = [];
  private readonly hands = new FigureHands();
  private readonly moves = document.createElement('nav');
  private readonly moment = document.createElement('input');
  private readonly told = document.createElement('p');
  private readonly held: HTMLButtonElement;
  private facing = Math.PI / 4;
  private move: Move = 'run';
  private part = 0;
  private gone: [number, number] = [0, 0];
  private near = 1;
  private pace = 1;
  private still = false;
  private black = false;
  private eight = false;
  private last = 0;
  constructor(private readonly page: HTMLElement, leave: () => void) {
    const canvas = Object.assign(document.createElement('canvas'), { className: 'figure-floor' });
    this.floor = new FigureFloor(canvas);
    this.cells = new FigureCells(this.hands, { unit: 80, ways: 16, fine: 2 }, () => undefined);
    this.moves.className = 'figure-choice';
    this.moves.setAttribute('aria-label', 'What they do');
    this.moves.append(...Moves.all.map(m => this.button(FigurePage.names[m], () => { this.does(m); })));
    const away = this.button('Back', leave), foot = document.createElement('div');
    away.className = 'arena-away';
    foot.className = 'figure-foot';
    this.held = this.button('Hold', () => { this.holds(!this.still); });
    Object.assign(this.moment, { type: 'range', min: '0', max: '1', step: 'any', value: '0' });
    this.moment.setAttribute('aria-label', 'The moment of it');
    this.moment.addEventListener('input', () => { this.holds(true); this.to(Number(this.moment.value)); });
    foot.append(this.held, this.moment, this.turns('Slow', () => { this.pace = this.pace === 1 ? 0.2 : 1; return this.pace !== 1; }),
      this.turns('Eight sides', () => this.eight = !this.eight), this.turns('Outline', () => this.black = !this.black));
    this.told.className = 'figure-told';
    page.append(canvas, this.moves, away, foot, this.told);
    this.does(this.move);
    this.hand(canvas);
    window.addEventListener('keydown', e => { if (e.key === 'Escape') { leave(); } else { this.keyed(e); } });
    requestAnimationFrame(this.frame.bind(this));
  }
  private button(label: string, press: () => void): HTMLButtonElement {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label });
    b.addEventListener('click', press);
    return b;
  }
  private turns(label: string, turn: () => boolean): HTMLButtonElement {
    const b = this.button(label, () => { b.setAttribute('aria-pressed', String(turn())); });
    b.setAttribute('aria-pressed', 'false');
    return b;
  }
  private does(move: Move): void {
    this.move = move;
    for (const [i, b] of [...this.moves.children].entries()) { b.setAttribute('aria-pressed', String(Moves.all[i] === move)); }
  }
  private holds(still: boolean): void {
    this.still = still;
    this.held.textContent = still ? 'Go on' : 'Hold';
  }
  // To a moment of what they do, the floor going with them.
  private to(part: number): void {
    const by = (part - this.part) * Moves.goes[this.move];
    this.gone = [this.gone[0] + Math.cos(this.facing) * by, this.gone[1] + Math.sin(this.facing) * by];
    this.part = part;
  }
  private hand(canvas: HTMLCanvasElement): void {
    let from: number | undefined;
    canvas.addEventListener('pointerdown', e => { from = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (from === undefined) { return; }
      this.facing -= (e.clientX - from) / 90;
      from = e.clientX;
    });
    for (const end of ['pointerup', 'pointercancel']) { canvas.addEventListener(end, () => { from = undefined; }); }
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.nearer(Math.exp(-e.deltaY / 700)); }, { passive: false });
  }
  private nearer(by: number): void { this.near = Math.max(0.3, Math.min(2.4, this.near * by)); }
  private keyed(e: KeyboardEvent): void {
    const one = Moves.moments[this.move], does: Record<string, () => void> = { ArrowLeft: () => { this.facing += Math.PI / 8; },
      ArrowRight: () => { this.facing -= Math.PI / 8; }, ArrowUp: () => { this.nearer(1.15); }, ArrowDown: () => { this.nearer(1 / 1.15); },
      ' ': () => { this.holds(!this.still); }, ',': () => { this.holds(true); this.to(this.part - 1 / one); },
      '.': () => { this.holds(true); this.to(this.part + 1 / one); }, 1: () => { this.does('stand'); }, 2: () => { this.does('walk'); },
      3: () => { this.does('run'); } };
    const act = does[e.key];
    // A key pressed on a button is the button's own.
    if (!act || (e.key === ' ' && e.target instanceof HTMLButtonElement) || e.target === this.moment) { return; }
    e.preventDefault();
    act();
  }
  private frame(now: number): void {
    const since = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (!this.still) { this.to(this.part + since * this.pace / Moves.lasts[this.move]); }
    if (document.activeElement !== this.moment || !this.still) { this.moment.value = String((this.part % 1 + 1) % 1); }
    this.draw();
    requestAnimationFrame(this.frame.bind(this));
  }
  private draw(): void {
    const { floor: { canvas }, page } = this, points = Math.min(2, devicePixelRatio || 1);
    const [wide, tall] = [Math.round(page.clientWidth * points), Math.round(page.clientHeight * points)];
    if (canvas.width !== wide || canvas.height !== tall) { Object.assign(canvas, { width: wide, height: tall }); }
    if (this.eight) { this.sides([wide, tall], points); } else { this.one([wide, tall], points); }
    const { took } = this.cells, mean = took.reduce((a, b) => a + b, 0) / (took.length || 1);
    this.told.textContent = took.length ? `${took.length} pictures at 80 points, ${mean.toFixed(0)} ms each` : 'Drawing';
  }
  private one([wide, tall]: Spot, points: number): void {
    const { floor, facing, move, part, black } = this, unit = tall * 0.42 * this.near, at: Spot = [wide / 2, tall * 0.5 + unit * 0.62];
    floor.lay(at, unit, this.gone);
    const small = this.cells.at(facing, move, part), large = small?.exact ? this.closely() : undefined;
    this.cells.rest(facing, move, part);
    const shown = large?.whole || (large?.exact && this.still) ? large : small;
    if (shown) { floor.stand(shown, at, unit, black); }
    if (small) { floor.stand(small, [wide / 2 + Math.min(wide * 0.3, unit * 1.1), at[1]], FigurePage.played * points, black); }
  }
  private closely(): Both | undefined {
    const { large, facing, move, part } = this, way = Math.round(facing / Math.PI * 16);
    let own = large.find(l => l.way === way);
    if (!own) {
      own = { way, cells: new FigureCells(this.hands, { unit: 300, ways: 1, fine: 1, from: way * Math.PI / 16 }, () => undefined) };
      large.push(own);
      if (large.length > 5) { large.shift(); }
    }
    return own.cells.at(facing, move, part);
  }
  // All eight ways of facing, as large as the page will hold in two rows, and as played below each.
  private sides([wide, tall]: Spot, points: number): void {
    const { floor, move, part, black } = this, across = wide > tall ? 4 : 2, rows = 8 / across;
    const unit = Math.min(wide / across / 1.7, tall * 0.84 / rows / 1.9), put = (n: number): Spot =>
      [wide * (n % across + 0.5) / across, tall * 0.06 + unit * 1.62 + Math.floor(n / across) * unit * 1.9];
    floor.lay([wide / 2, tall / 2], unit, [0, 0]);
    for (let n = 0; n < 8; n++) {
      const both = this.cells.at(Math.PI / 2 - n * Math.PI / 4, move, part), [x, y] = put(n);
      if (!both) { continue; }
      floor.stand(both, [x - unit * 0.12, y], unit, black);
      floor.stand(both, [x + unit * 0.55, y], FigurePage.played * points, black);
    }
  }
}
