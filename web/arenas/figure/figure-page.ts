import { FigureBeside } from './figure-beside';
import type { Somebody } from './figure-crowd';
import { FigureGear } from './figure-gear';
import { FigureMeasure } from './figure-measure';
import { FigureStage } from './figure-stage';
import { Moves, type Move } from './moves';

type Spot = readonly [number, number];
type Turn = 'slow' | 'sides' | 'outline' | 'head' | 'wires' | 'solids';

// One figure, looked at closely (DR-697, OR-14191): large on the floor, and beside it at the size it is played. It is
// turned, brought near, slowed, or held at any moment of what it does; shown from eight sides, by its outline, by its
// head alone, or with the edges of its faces; and among a crowd of its like, to be timed (OR-14197).
export class FigurePage {
  // As large as the hall shows them by itself, in points of the page to a square.
  private static readonly played = 53;
  private static readonly names: Readonly<Record<Move, string>> = { stand: 'Stand', walk: 'Walk', run: 'Run' };
  private static readonly turns: readonly (readonly [Turn, string, string])[] = [['slow', 'Slow', 's'],
    ['sides', 'Eight sides', '8'],
    ['outline', 'Outline', 'o'], ['head', 'Head', 'h'], ['wires', 'Wires', 'w'], ['solids', 'Solids', 'b']];
  static readonly crowds: readonly number[] = [1, 20, 100, 300];
  private readonly stage = new FigureStage();
  private readonly beside = new FigureBeside();
  private readonly gear = new FigureGear(dressed => { this.stage.dress(dressed); });
  private readonly measure = new FigureMeasure();
  private readonly moves = document.createElement('nav');
  private readonly crowd = document.createElement('nav');
  private readonly moment = document.createElement('input');
  private readonly told = document.createElement('p');
  private readonly side = document.createElement('aside');
  private readonly held: HTMLButtonElement;
  private readonly on: Partial<Record<Turn, boolean>> = {};
  private readonly buttons = {} as Record<Turn, HTMLButtonElement>;
  private facing = Math.PI / 4;
  private move: Move = 'run';
  private part = 0;
  private gone: Spot = [0, 0];
  private near = 1;
  private still = false;
  private many = 1;
  private last = 0;
  private since = 0;
  constructor(page: HTMLElement, private readonly leave: () => void) {
    this.moves.className = 'figure-choice';
    this.moves.setAttribute('aria-label', 'What they do');
    this.moves.append(...Moves.all.map(m => this.button(FigurePage.names[m], () => { this.does(m); })));
    this.crowd.className = 'figure-choice figure-crowd';
    this.crowd.setAttribute('aria-label', 'How many of them');
    this.crowd.append(...FigurePage.crowds.map(n => this.button(n === 1 ? 'One' : String(n),
      () => { this.among(n); })));
    const away = this.button('Back', leave), foot = document.createElement('div');
    away.className = 'arena-away';
    foot.className = 'figure-foot';
    this.held = this.button('Hold', () => { this.holds(!this.still); });
    Object.assign(this.moment, { type: 'range', min: '0', max: '1', step: 'any', value: '0' });
    this.moment.setAttribute('aria-label', 'The moment of it');
    this.moment.addEventListener('input', () => { this.holds(true); this.to(Number(this.moment.value)); });
    for (const [turn, label] of FigurePage.turns) {
      const b = this.buttons[turn] = this.button(label, () => { this.turned(turn); });
      b.setAttribute('aria-pressed', 'false');
    }
    foot.append(this.held, this.moment, ...Object.values(this.buttons));
    this.told.className = 'figure-told';
    this.side.className = 'figure-side';
    this.side.append(this.told, this.gear.panel);
    page.append(this.stage.canvas, this.beside.canvas, this.moves, this.crowd, away, foot, this.side);
    this.does(this.move);
    this.among(1);
    this.hand(this.stage.canvas);
    window.addEventListener('keydown', this.keyed.bind(this));
    requestAnimationFrame(this.frame.bind(this));
  }
  private button(label: string, press: () => void): HTMLButtonElement {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label });
    b.addEventListener('click', press);
    return b;
  }
  private turned(turn: Turn): void {
    this.on[turn] = !this.on[turn];
    if (this.on[turn] && turn !== 'slow' && turn !== 'outline' && turn !== 'wires') {
      // The head and the eight sides are two ways of looking, and the solids go beside one figure.
      for (const other of turn === 'sides' ? ['head', 'solids'] as const
      : ['sides'] as const) { this.on[other] = false; }
      if (this.many > 1) { this.among(1); }
    }
    for (const [t, b] of Object.entries(this.buttons)) { b.setAttribute('aria-pressed', String(!!this.on[t as Turn])); }
    this.beside.canvas.hidden = !this.on.solids;
  }
  private does(move: Move): void {
    this.move = move;
    for (const [i, b] of [...this.moves.children].entries()) { b.setAttribute('aria-pressed',
      String(Moves.all[i] === move)); }
  }
  private among(many: number): void {
    this.many = many;
    this.near = 1;
    this.measure.clear();
    if (many > 1) { for (const t of ['head', 'sides', 'solids'] as const) { if (this.on[t]) { this.turned(t); } } }
    for (const [i, b] of [...this.crowd.children].entries()) { b.setAttribute('aria-pressed',
      String(FigurePage.crowds[i] === many)); }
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
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.nearer(Math.exp(-e.deltaY / 700)); },
      { passive: false });
  }
  private nearer(by: number): void { this.near = Math.max(0.3, Math.min(3, this.near * by)); }
  // How the one who stands so far along in a crowd looks, which is never as the one on the page does.
  private static looks(n: number): number { return 1 + n % (FigureStage.looks - 1); }
  // What a key does; gives whether it is one of the page's.
  private act(key: string): boolean {
    const one = Moves.moments[this.move], turn = FigurePage.turns.find(t => t[2] === key)?.[0],
      move = Moves.all[Number(key) - 1];
    if (turn) { this.turned(turn); return true; }
    if (move) { this.does(move); return true; }
    switch (key) {
      case 'Escape': this.leave(); return true;
      case 'ArrowLeft': this.facing += Math.PI / 8; return true;
      case 'ArrowRight': this.facing -= Math.PI / 8; return true;
      case 'ArrowUp': this.nearer(1.15); return true;
      case 'ArrowDown': this.nearer(1 / 1.15); return true;
      case ' ': this.holds(!this.still); return true;
      case ',': this.holds(true); this.to(this.part - 1 / one); return true;
      case '.': this.holds(true); this.to(this.part + 1 / one); return true;
      case 'c': this.gear.next(); return true;
      default: return false;
    }
  }
  private keyed(e: KeyboardEvent): void {
    // A key pressed on a button is the button's own.
    if (e.ctrlKey || e.metaKey || e.altKey || (e.key === ' ' && e.target instanceof HTMLButtonElement)
      || e.target === this.moment || (e.target instanceof HTMLSelectElement && e.key !== 'Escape')) { return; }
    if (this.act(e.key)) { e.preventDefault(); }
  }
  private frame(now: number): void {
    const gap = now - this.last;
    this.last = now;
    if (gap < 1000) { this.measure.frame(gap); }
    if (!this.still) { this.to(this.part + Math.min(0.1, gap / 1000)
      * (this.on.slow ? 0.2 : 1) / Moves.lasts[this.move]); }
    if (document.activeElement !== this.moment || !this.still) { this.moment.value = String((this.part % 1 + 1) % 1); }
    this.draw(Math.min(2, devicePixelRatio || 1));
    if (now - this.since > 500) { this.since = now; this.say(); }
    requestAnimationFrame(this.frame.bind(this));
  }
  private say(): void {
    const { middle, slow, late, of } = this.measure.told, { stage, many, stage: { by } } = this;
    const all = this.on.sides ? stage.many() * 8 : many > 1 ? Array.from({ length: many },
      (_, n) => stage.many(FigurePage.looks(n))).reduce((a, b) => a + b, 0) : stage.many();
    this.told.textContent = [`${many > 1 ? `${many} people, ` : ''}${all.toLocaleString('en')} triangles`,
      `A frame in ${middle} ms, one in twenty over ${slow}; ${late} of ${of} late`, by].join('\n');
  }
  private draw(points: number): void {
    const { stage, on, many } = this, [wide, tall] = stage.fit(points), { wires, outline: black } = on;
    if (on.sides) { stage.draw({ ...this.sides(wide, tall), wires, black }); return; }
    if (many > 1) { stage.draw({ ...this.all(wide, tall), wires, black }); return; }
    const { gone, facing } = this, pose = stage.pose(this.move, this.part),
      unit = tall * (on.head ? 1.9 : 0.42) * this.near;
    // The head is in the middle of the page, or the middle of the body is.
    const [x, y] = on.head ? stage.head(this.move, this.part, facing) : [0, -0.62],
      look: Spot = [gone[0] + x, gone[1] + y];
    stage.draw({ look, unit, people: [{ at: gone, facing, pose, look: 0 }], wires, black },
      { unit: FigurePage.played * points, right: Math.min(wide * 0.36, unit * 1.2), down: tall * 0.26 });
    if (on.solids) { this.solids([wide, tall], unit, [x, y, points]); }
  }
  // The same beside it, from the solids, with the same place in its middle.
  private solids([wide, tall]: Spot, unit: number, [x, y, points]: readonly [number, number, number]): void {
    const size: Spot = [Math.round(Math.min(unit * 1.6, wide * 0.34)), Math.round(Math.min(unit * 2, tall))],
      { canvas } = this.beside;
    const { facing, move, part } = this, moments = Moves.moments[move];
    canvas.style.cssText = `width:${size[0] / points}px;height:${size[1] / points}px`;
    this.beside.show({ facing: Math.round(facing * 32) / 32, move, part: Math.round(part * moments) / moments % 1,
      unit: Math.round(unit), size,
      foot: [Math.round(size[0] / 2 - x * unit), Math.round(size[1] / 2 - y * unit)] });
  }
  // All eight ways of facing, in two rows.
  private sides(wide: number, tall: number): { look: Spot; unit: number; people: Somebody[] } {
    const across = wide > tall ? 4 : 2, rows = 8 / across, unit = Math.min(wide / across / 1.3,
      tall * 0.84 / rows / 1.7), { gone } = this;
    const pose = this.stage.pose(this.move, this.part), step: Spot = [wide / unit / across, 1.72];
    return { look: [gone[0], gone[1] - 0.55], unit, people: Array.from({ length: 8 },
      (_, n): Somebody => ({ facing: Math.PI / 2 - n * Math.PI / 4, pose, look: 0,
      at: [gone[0] + (n % across - (across - 1) / 2) * step[0],
      gone[1] + (Math.floor(n / across) - (rows - 1) / 2) * step[1]] })) };
  }
  // What is somebody's own of anything, from 0 to 1, by their number.
  private static own(this: void, n: number, by: number): number { return n * by % 1; }
  // A crowd over the whole page, each in a coat of their own, facing their own way and at their own moment.
  private all(wide: number, tall: number): { look: Spot; unit: number; people: Somebody[] } {
    const { many, gone, part, stage } = this, across = Math.ceil(Math.sqrt(many * wide / tall)),
      down = Math.ceil(many / across);
    const unit = Math.min(wide / across, tall / down) * this.near, { own } = FigurePage;
    return { look: [gone[0], gone[1] - 0.5], unit, people: Array.from({ length: many }, (_, n): Somebody => {
      const look = FigurePage.looks(n), move = Moves.all[n % 7 === 0 ? 0 : n % 3 === 0 ? 1 : 2]!;
      return { facing: own(n, 0.618) * 2 * Math.PI, pose: stage.pose(move,
        part * Moves.lasts[this.move] / Moves.lasts[move] + own(n, 0.377), look),
        look, at: [gone[0] + n % across - (across - 1) / 2 + own(n, 0.71) * 0.5 - 0.25,
          gone[1] + Math.floor(n / across) - (down - 1) / 2 + own(n, 0.53) * 0.5 - 0.25] };
    }) };
  }
}
