import type { V } from '../built/built-mesh';
import { PlainFaces, type PlainFace } from '../built/plain-faces';
import { Extent } from '../built/extent';
import { WardBuilt, type WardPart } from '../built/ward-built';
import { ArenaCanvas } from './arena-canvas';
import type { Frame, Storey, Tile } from './arena-painter';
import type { Storeyed } from './arena-types';
import { ArenaWell } from './arena-well';
import { type On, PlainEye } from './plain-eye';

interface Made { built: WardBuilt<PlainFaces>; of: Storeyed; last: readonly number[] }
// Where something is open, on the canvas: its middle, how far about that, and how much of it is gone there.
interface Hole { at: On; wide: number; open: number }

// The storeys of a building for a plain canvas: still pictures at their heights, the buildings between them in flat
// colours, over each a thin even veil, so that what lies deep is dim, and the one well through all that is over whoever
// plays (ArenaWell). Nothing of it moves by itself. As for the card, nothing goes by which storey is theirs.
export class ArenaPlainStoreys {
  // The veil's colour, and through how many squares of it most of a thing is gone.
  private static readonly veil = 'rgb(43, 51, 74)';
  private static readonly deep = 12;
  private made?: Made;
  private readonly spare = document.createElement('canvas');
  constructor(private readonly on: CanvasRenderingContext2D) {}
  // last: the nearest row to the eye that each building, and each stair after them, comes to.
  private of(of: Storeyed): Made {
    if (this.made?.of.masses !== of.masses || this.made?.of.all.length !== of.all.length) {
      const { masses = [], stairs = [], all } = of;
      this.made = { of, built: new WardBuilt(masses, stairs, all, new PlainFaces()),
        last: [...masses.map(m => Extent.of(m.outline.map(p => p[1]))[1]), ...stairs.map(s => s.at[1] + s.at[3])] };
    }
    return this.made!;
  }
  under(frame: Frame): void { for (const s of frame.storeys!.under) { this.storey(frame, s); } }
  own(frame: Frame): void { this.storey(frame, frame.storeys!.own); }
  over(frame: Frame): void { for (const s of frame.storeys!.over) { this.storey(frame, s); } }
  private storey(frame: Frame, s: Storey): void {
    const { up, well } = frame.storeys!, [wide, open] = ArenaWell.through(well, s.up), { on } = this;
    const hole = { at: well.at, wide, open };
    this.opened(frame, hole, to => { ArenaPlainStoreys.tiles(to, s, s.tiles); });
    if (open) { this.solid(frame, s, { ...hole, wide: ArenaWell.through(well, s.up, true)[0] }); }
    const [far, part] = ArenaWell.through(well, s.carried);
    this.opened(frame, { at: well.at, wide: far, open: part }, to => { ArenaPlainStoreys.tiles(to, s, s.stone); });
    this.between(frame, s.at);
    const next = frame.arena.storeyed!.all[s.at + 1]?.up ?? Infinity, deep = Math.min(up, next) - s.up;
    if (deep <= 0) { return; }
    on.globalAlpha = 1 - Math.exp(-deep / ArenaPlainStoreys.deep);
    on.fillStyle = ArenaPlainStoreys.veil;
    on.fillRect(0, 0, ...frame.canvas);
    on.globalAlpha = 1;
  }
  private static tiles(on: CanvasRenderingContext2D, s: Storey, all: readonly Tile[]): void {
    for (const t of all) { this.tile(on, s, t); }
  }
  private static tile(on: CanvasRenderingContext2D, { view: { x, y, scale, wide, tall } }: Storey,
    { picture, at: [l, t, w, h], part }: Tile): void {
    const [left, top] = [x + l * scale, y + t * scale];
    if (left > wide || top > tall || left + w * scale < 0 || top + h * scale < 0) { return; }
    on.globalAlpha = part;
    on.drawImage(picture, left, top, w * scale, h * scale);
    on.globalAlpha = 1;
  }
  // Drawn as it is, but for a box about the hole: that is drawn by itself, opened, and then laid on the rest.
  private opened({ canvas }: Frame, { at: [x, y], wide, open }: Hole, drawn: (on: CanvasRenderingContext2D) => void):
  void {
    const { on, spare } = this, [l, t] = [x, y].map(n => Math.max(0, Math.floor(n - wide))) as [number, number];
    const [r, b] = [x, y].map((n, i) => Math.min(canvas[i]!, Math.ceil(n + wide))) as [number, number];
    if (!open || r <= l || b <= t) { drawn(on); return; }
    const to = spare.getContext('2d')!, hole = to.createRadialGradient(x, y, wide * ArenaWell.whole, x, y, wide);
    ArenaCanvas.sized(spare, canvas);
    on.save();
    on.beginPath(); on.rect(0, 0, ...canvas); on.rect(l, t, r - l, b - t); on.clip('evenodd');
    drawn(on);
    on.restore();
    to.save();
    to.beginPath(); to.rect(l, t, r - l, b - t); to.clip();
    to.clearRect(l, t, r - l, b - t);
    drawn(to);
    hole.addColorStop(0, `rgba(0, 0, 0, ${open})`);
    hole.addColorStop(1, 'rgba(0, 0, 0, 0)');
    to.globalCompositeOperation = 'destination-out';
    to.fillStyle = hole;
    to.fillRect(l, t, r - l, b - t);
    to.restore();
    on.drawImage(spare, l, t, r - l, b - t, l, t, r - l, b - t);
  }
  // What of it lies on solid ground is open less far about them.
  private solid(frame: Frame, s: Storey, hole: Hole): void {
    const { on } = this;
    if (!s.solid.length) { return; }
    on.save();
    on.beginPath();
    for (const box of s.solid) { on.rect(...box); }
    on.clip();
    this.opened(frame, hole, to => { ArenaPlainStoreys.tiles(to, s, s.tiles); });
    on.restore();
  }
  // The buildings that are behind whoever plays, or not over them, and then the rest, open about them.
  private between(frame: Frame, at: number): void {
    const { arena: { storeyed: of }, storeys } = frame;
    if (!of?.masses?.length || !storeys) { return; }
    const { built: { parts, mesh }, last } = this.of(of), { well, up, view, focal } = storeys, { stub } = ArenaWell;
    const top = of.all[at + 1]?.up ?? Infinity, eye = new PlainEye(view, focal, up);
    const before = [[], [], []] as [WardPart[], WardPart[], WardPart[]];
    for (const p of parts) {
      if (p.storey !== at) { continue; }
      const { ground, to } = of.masses[p.mass] ?? {}, stair = of.stairs?.[p.mass - of.masses.length];
      const opens = Math.min(to ?? stair!.to, top) > up && last[p.mass]! > well.row
        && (!stair || ArenaWell.behind(stair, well.row) > 0.5);
      before[!opens ? 0 : ground ? 1 : 2].push(p);
    }
    for (const [i, all] of before.entries()) {
      if (!all.length) { continue; }
      const high = Math.min(top, up + stub), open = i ? well.open * Math.min(1, Math.max(0, (high - up) / stub)) : 0;
      this.opened(frame, { at: well.at, wide: ArenaWell.through(well, high, i === 1)[0], open }, to => {
        for (const { first, many } of all) {
          for (let f = first; f < first + many; f++) { ArenaPlainStoreys.face(to, mesh.all[f]!, eye, frame); }
        }
      });
    }
  }
  private static face(on: CanvasRenderingContext2D, { line, way, ink, panes, beams }: PlainFace, eye: PlainEye,
    { canvas }: Frame): void {
    const at = eye.all(line), off = [0, 1].some(i =>
      at.every(p => p[i]! < 0) || at.every(p => p[i]! > canvas[i]!));
    if (off || !this.seen(line, way, at)) { return; }
    on.fillStyle = on.strokeStyle = ink;
    on.lineWidth = 1;
    on.beginPath();
    this.round(on, at);
    on.fill();
    on.stroke();
    for (const p of panes) {
      on.fillStyle = p.ink;
      on.beginPath();
      for (const l of p.lines) { this.round(on, eye.all(l)); }
      on.fill();
    }
    if (!beams.length) { return; }
    on.strokeStyle = 'rgb(48, 38, 36)';
    on.lineWidth = Math.max(1, 0.13 * Math.hypot(at[1]![0] - at[0]![0], at[1]![1] - at[0]![1])
      / Math.hypot(line[1]![0] - line[0]![0], line[1]![1] - line[0]![1]));
    on.beginPath();
    for (const [a, b] of beams) { on.moveTo(...eye.put(a)); on.lineTo(...eye.put(b)); }
    on.stroke();
  }
  private static round(on: CanvasRenderingContext2D, at: readonly On[]): void {
    for (const [i, p] of at.entries()) { if (i) { on.lineTo(...p); } else { on.moveTo(...p); } }
    on.closePath();
  }
  // Whether it is turned to the eye, by which way round its corners are drawn.
  private static seen([a, b, c]: readonly V[], way: V, at: readonly On[]): boolean {
    const u = [0, 1, 2].map(i => b![i]! - a![i]!), v = [0, 1, 2].map(i => c![i]! - a![i]!);
    const n = (u[1]! * v[2]! - u[2]! * v[1]!) * way[0] + (u[2]! * v[0]! - u[0]! * v[2]!) * way[1]
      + (u[0]! * v[1]! - u[1]! * v[0]!) * way[2];
    return this.turn(at) * n > 0;
  }
  private static turn([p, q, r]: readonly On[]): number {
    return (q![0] - p![0]) * (r![1] - p![1]) - (q![1] - p![1]) * (r![0] - p![0]);
  }
}
