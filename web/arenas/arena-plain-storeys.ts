import type { V } from '../built/built-mesh';
import { PlainFaces, type PlainFace } from '../built/plain-faces';
import { WardBuilt } from '../built/ward-built';
import { ArenaCanvas } from './arena-canvas';
import type { Frame, Storey, Tile } from './arena-painter';
import type { Storeyed } from './arena-types';
import { type On, PlainEye } from './plain-eye';

interface Made { built: WardBuilt<PlainFaces>; of: Storeyed }

// The storeys about the one that is stood on, for a plain canvas: still pictures at their heights, the buildings
// between them in flat colours, and over each storey a thin even veil, so that what lies deep is dim. Nothing of it
// moves by itself.
export class ArenaPlainStoreys {
  // How much of a storey is gone under the veil of the next one over it.
  private static readonly veil = 'rgba(43, 51, 74, 0.27)';
  // How much of a building that stands before somebody is left.
  private static readonly thin = 0.14;
  private made?: Made;
  private readonly spare = document.createElement('canvas');
  constructor(private readonly on: CanvasRenderingContext2D) {}
  private of(of: Storeyed): WardBuilt<PlainFaces> {
    if (this.made?.of.masses !== of.masses || this.made?.of.all.length !== of.all.length) {
      this.made = { of, built: new WardBuilt(of.masses ?? [], of.all, new PlainFaces()) };
    }
    return this.made!.built;
  }
  under(frame: Frame): void {
    const { on } = this, [wide, tall] = frame.canvas;
    for (const s of frame.storeys!.under) {
      ArenaPlainStoreys.tiles(on, s);
      this.between(frame, s.at);
      on.fillStyle = ArenaPlainStoreys.veil;
      on.fillRect(0, 0, wide, tall);
    }
  }
  // thinned: what stands before somebody, once they are drawn; before that, all the rest of its own storey.
  own(frame: Frame, thinned: boolean): void { this.between(frame, frame.storeys!.own, thinned); }
  over(frame: Frame): void {
    for (const s of frame.storeys!.over) {
      if (s.hole?.[3]) { this.holed(frame, s, s.hole); } else { ArenaPlainStoreys.tiles(this.on, s); }
      this.between(frame, s.at);
    }
  }
  private static tiles(on: CanvasRenderingContext2D, s: Storey): void {
    for (const t of s.tiles) { this.tile(on, s, t); }
  }
  private static tile(on: CanvasRenderingContext2D, { view: { x, y, scale, wide, tall } }: Storey,
    { picture, at: [l, t, w, h], part }: Tile): void {
    const [left, top] = [x + l * scale, y + t * scale];
    if (left > wide || top > tall || left + w * scale < 0 || top + h * scale < 0) { return; }
    on.globalAlpha = part;
    on.drawImage(picture, left, top, w * scale, h * scale);
    on.globalAlpha = 1;
  }
  // Laid by itself, opened about whoever is beneath it, and then laid on the rest.
  private holed({ canvas }: Frame, s: Storey, [x, y, wide, part]: NonNullable<Storey['hole']>): void {
    const { spare } = this, on = spare.getContext('2d')!;
    ArenaCanvas.sized(spare, canvas);
    on.clearRect(0, 0, ...canvas);
    ArenaPlainStoreys.tiles(on, s);
    const open = on.createRadialGradient(x, y, wide * 0.6, x, y, wide);
    open.addColorStop(0, `rgba(0, 0, 0, ${part})`);
    open.addColorStop(1, 'rgba(0, 0, 0, 0)');
    on.globalCompositeOperation = 'destination-out';
    on.fillStyle = open;
    on.fillRect(0, 0, ...canvas);
    on.globalCompositeOperation = 'source-over';
    this.on.drawImage(spare, 0, 0);
    this.solid(s, [x, y, wide]);
  }
  // What of it lies on the ground is not opened.
  private solid(s: Storey, [x, y, wide]: readonly number[]): void {
    const { on } = this, near = (s.solid ?? []).filter(([l, t, w, h]) =>
      l < x! + wide! && l + w > x! - wide! && t < y! + wide! && t + h > y! - wide!);
    if (!near.length) { return; }
    on.save();
    on.beginPath();
    for (const box of near) { on.rect(...box); }
    on.clip();
    ArenaPlainStoreys.tiles(on, s);
    on.restore();
  }
  private between(frame: Frame, at: number, thinned?: boolean): void {
    const { storeyed: of } = frame.arena, { storeys } = frame;
    if (!of?.masses?.length || !storeys) { return; }
    const { parts, mesh } = this.of(of), { on } = this, eye = new PlainEye(frame, storeys.focal, of.up);
    for (const { mass, storey, first, many } of parts) {
      const part = storeys.left.get(mass);
      if (storey !== at || thinned !== undefined && (part !== undefined) !== thinned) { continue; }
      on.save();
      if (part !== undefined) { this.thins(frame, part, !!of.masses[mass]!.ground); }
      for (let i = first; i < first + many; i++) { this.face(mesh.all[i]!, eye, frame, part); }
      on.restore();
    }
  }
  // The ground is opened about them, and a building is thinned as it is.
  private thins({ canvas, storeys }: Frame, part: number, ground: boolean): void {
    const { on } = this, [x, y, wide] = storeys!.about;
    if (!ground) { on.globalAlpha = part + (1 - part) * ArenaPlainStoreys.thin; return; }
    on.beginPath();
    on.rect(0, 0, ...canvas);
    on.arc(x, y, wide * 0.4 * (1 - part), 0, Math.PI * 2);
    on.clip('evenodd');
  }
  private face({ line, way, ink, panes, beams }: PlainFace, eye: PlainEye, { canvas }: Frame, part = 1): void {
    const { on } = this, at = eye.all(line), off = [0, 1].some(i =>
      at.every(p => p[i]! < 0) || at.every(p => p[i]! > canvas[i]!));
    if (off || !ArenaPlainStoreys.seen(line, way, at)) { return; }
    on.fillStyle = on.strokeStyle = ink;
    on.lineWidth = 1;
    on.beginPath();
    this.round(at);
    on.fill();
    // Its edges stay, whatever is left of it.
    const was = on.globalAlpha;
    if (part < 1) { on.globalAlpha = Math.max(was, 0.5); }
    on.stroke();
    on.globalAlpha = was;
    for (const p of panes) {
      on.fillStyle = p.ink;
      on.beginPath();
      for (const l of p.lines) { this.round(eye.all(l)); }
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
  private round(at: readonly On[]): void {
    const { on } = this;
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
