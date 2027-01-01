import type { Point } from 'kyr-cartographer';
import type { Effect } from '../../effects/effect-types';
import type { Happening } from '../../../src/survival/hall-types';
import type { Thing } from '../arena-painter';
import type { Box } from '../arena-types';

type Draws = (on: CanvasRenderingContext2D) => void;
// What one is coloured with, of the two kinds that there are more than one of.
interface Inks { of: string; edge: string; more?: string }
// A thing of the catalogue that lies on the floor: where, which, how far its light goes, in squares, and how many
// milliseconds it has lain there.
interface Lies { at: Point; of: string; far: number; since: number }

// The things that the fallen leave, as the page shows them (OR-14318): each by a picture of what it is, large enough to
// be known from across the floor, in a light of its own that is seen from across the hall. A thing that has no picture
// here lies there as a sack.
export class HallFound {
  readonly all = new Map<number, Lies>();
  // The pictures are made once, side by side: so many points to each, and to a square; and below each its shadow.
  private static readonly is = { one: 128, unit: 118 } as const;
  // How long one takes to be there, in milliseconds.
  private static readonly grows = 220;
  private sheet?: HTMLCanvasElement;
  clear(): void { this.all.clear(); }
  told(r: Happening): void {
    if (r.kind === 'lies') { this.all.set(r.thing, { at: r.at, of: r.of, far: HallFound.far(r.value), since: 0 }); }
    if (r.kind === 'finds') { this.all.delete(r.thing); }
  }
  // The more it is worth the further it is seen from: a potion lights three squares, and boots six.
  static far(value: number): number { return 2 + 1.3 * Math.log10(Math.max(1, value)); }
  on(ms: number): void { for (const one of this.all.values()) { one.since += ms; } }
  things(): Thing[] {
    const { one, unit } = HallFound.is, sheet = this.sheet ??= HallFound.drawn();
    return Array.from(this.all.values(), ({ at, of, since }) => {
      const n = HallFound.place(of), cut: Box = [n * one, 0, one, one], shade: Box = [n * one, one, one, one];
      return { key: 'hall/found', picture: sheet, cut, shade, foot: [one / 2, one * 0.82],
        unit: unit / Math.min(1, 0.3 + since / HallFound.grows), at, up: 0.06, wide: 0.4, glows: true };
    });
  }
  get places(): Point[] { return Array.from(this.all.values(), ({ at }) => [at[0], at[1] - 0.05]); }
  // What each throws on the floor about it, for a painter that has lights.
  marks(): Effect[] {
    return Array.from(this.all, ([id, { at, far }]): Effect => ({ key: `found/${id}`, at, substance: 'gold', shape: 'none',
      size: 1, reach: far, bright: 2 }));
  }
  private static place(of: string): number { return Math.max(0, Object.keys(this.pictures).indexOf(of)); }
  private static drawn(): HTMLCanvasElement {
    const { one } = this.is, all = Object.values(this.pictures), canvas = Object.assign(document.createElement('canvas'),
      { width: one * all.length, height: one * 2 }), on = canvas.getContext('2d', { willReadFrequently: true })!;
    for (const [n, draws] of all.entries()) {
      on.save();
      on.translate((n + 0.5) * one, one / 2);
      Object.assign(on, { lineJoin: 'round', lineCap: 'round', strokeStyle: '#1a1210', lineWidth: 4 });
      draws(on);
      on.restore();
      const dark = on.createRadialGradient(0, 0, 0, 0, 0, 46);
      for (const [at, ink] of [[0, 'rgba(4, 4, 8, .6)'], [1, 'rgba(4, 4, 8, 0)']] as const) { dark.addColorStop(at, ink); }
      on.save();
      on.translate((n + 0.5) * one, one * 1.82);
      on.scale(1, 0.4);
      on.fillStyle = dark;
      on.fillRect(-46, -46, 92, 92);
      on.restore();
    }
    return canvas;
  }
  // A shape by its path, filled and then lined.
  private static shape(on: CanvasRenderingContext2D, path: string, ink: string, line = true): void {
    const shape = new Path2D(path);
    on.fillStyle = ink;
    on.fill(shape);
    if (line) { on.stroke(shape); }
  }
  private static line(on: CanvasRenderingContext2D, path: string, ink: string, wide: number): void {
    Object.assign(on, { strokeStyle: ink, lineWidth: wide });
    on.stroke(new Path2D(path));
    Object.assign(on, { strokeStyle: '#1a1210', lineWidth: 4 });
  }
  private static sack(on: CanvasRenderingContext2D): void {
    HallFound.shape(on, 'M-12 -22 C-40 0 -38 42 0 42 C38 42 40 0 12 -22 Z', '#a5814f');
    HallFound.shape(on, 'M-16 -36 L16 -36 L10 -22 L-10 -22 Z', '#c09a62');
    HallFound.line(on, 'M-12 -22 L12 -22', '#5d3d1c', 5);
  }
  // Two of them, side by side, with a cuff; the better have a wing at the heel.
  private static boots({ of, edge, more }: Inks, on: CanvasRenderingContext2D): void {
    for (const x of [-22, 20]) {
      on.save();
      on.translate(x, x < 0 ? -4 : 4);
      HallFound.shape(on, 'M-14 -38 L10 -38 L10 12 C22 14 30 22 30 34 L-14 34 Z', of);
      HallFound.shape(on, 'M-17 -42 L13 -42 L13 -28 L-17 -28 Z', edge);
      HallFound.line(on, 'M-12 38 L30 38', '#3b2415', 5);
      if (more) { HallFound.shape(on, 'M-12 10 C-30 4 -36 -10 -34 -22 C-24 -12 -18 -12 -10 -8 Z', more); }
      on.restore();
    }
  }
  private static shield(on: CanvasRenderingContext2D): void {
    HallFound.shape(on, 'M0 -44 A44 44 0 1 0 0.01 -44 Z', '#9aa2ad');
    HallFound.shape(on, 'M0 -35 A35 35 0 1 0 0.01 -35 Z', '#8a4b2e');
    HallFound.line(on, 'M-12 -32 L-12 32 M12 -32 L12 32', '#5f3220', 3);
    HallFound.shape(on, 'M0 -12 A12 12 0 1 0 0.01 -12 Z', '#c7ced8');
    HallFound.line(on, 'M-30 -25 A39 39 0 0 1 4 -39', '#e7edf5', 4);
  }
  private static suit(on: CanvasRenderingContext2D): void {
    for (const x of [-26, 0, 26]) {
      HallFound.shape(on, `M${x - 12} -32 L${x + 12} -32 L${x + 11} 40 L${x - 11} 40 Z`, x ? '#c89a5c' : '#dcb274');
    }
    HallFound.line(on, 'M-36 -16 L36 -16 M-36 24 L36 24', '#6a4422', 5);
    HallFound.line(on, 'M-26 -34 C-22 -48 -12 -48 -8 -34 M26 -34 C22 -48 12 -48 8 -34', '#6a4422', 5);
  }
  private static ring(on: CanvasRenderingContext2D): void {
    HallFound.line(on, 'M0 -14 A29 29 0 1 0 0.01 -14 Z', '#1a1210', 17);
    HallFound.line(on, 'M0 -14 A29 29 0 1 0 0.01 -14 Z', '#e2b04a', 10);
    HallFound.line(on, 'M-24 2 A29 29 0 0 0 -12 41', '#fff0b8', 3);
    HallFound.shape(on, 'M-15 -24 L-8 -40 L8 -40 L15 -24 L0 -6 Z', '#6fb6ff');
    HallFound.shape(on, 'M-8 -40 L8 -40 L4 -26 L-4 -26 Z', '#d6ecff', false);
  }
  private static bracers(on: CanvasRenderingContext2D): void {
    for (const x of [-23, 23]) {
      on.save();
      on.translate(x, 0);
      on.rotate(x / 180);
      HallFound.shape(on, 'M-20 -36 L20 -36 L14 38 L-14 38 Z', '#b87a36');
      HallFound.line(on, 'M-18 -24 L18 -24 M-14 26 L14 26', '#f0c67e', 5);
      HallFound.line(on, 'M0 -14 L9 1 L0 16 L-9 1 Z', '#f0c67e', 3);
      on.restore();
    }
  }
  private static cloak({ of, edge, more = edge }: Inks, on: CanvasRenderingContext2D): void {
    HallFound.shape(on, 'M-12 -40 C-22 -22 -40 20 -44 40 C-20 48 20 48 44 40 C40 20 22 -22 12 -40 Z', of);
    HallFound.line(on, 'M-12 -18 C-16 6 -20 24 -24 40 M12 -18 C16 6 20 24 24 40 M0 -10 L0 42', edge, 4);
    HallFound.shape(on, 'M-16 -42 C-10 -50 10 -50 16 -42 C12 -24 -12 -24 -16 -42 Z', edge);
    HallFound.shape(on, 'M0 -30 A7 7 0 1 0 0.01 -30 Z', more);
  }
  private static horn(on: CanvasRenderingContext2D): void {
    HallFound.shape(on, 'M-40 -22 C-20 -44 30 -42 40 -4 C46 22 24 42 2 34 C20 28 26 10 14 -2 C2 -12 -18 -8 -28 4 Z', '#e4d3a8');
    HallFound.line(on, 'M-8 -32 L-8 -8 M14 -30 L6 -6 M32 -14 L17 4 M38 10 L20 14', '#a88a58', 4);
    HallFound.shape(on, 'M-44 -24 L-34 -32 L-20 2 L-30 8 Z', '#cfd6e0');
  }
  private static needle(on: CanvasRenderingContext2D): void {
    HallFound.line(on, 'M-34 34 L36 -36', '#1a1210', 13);
    HallFound.line(on, 'M-36 36 L36 -36', '#dfe6ef', 7);
    HallFound.line(on, 'M26 -26 L33 -33', '#1a1210', 3);
    HallFound.line(on, 'M30 -30 C6 -52 -40 -30 -22 -6 C-8 12 24 4 30 22 C34 34 20 42 8 40', '#d6342c', 5);
  }
  private static glass(on: CanvasRenderingContext2D): void {
    HallFound.shape(on, 'M-6 16 L6 16 L8 46 L-8 46 Z', '#c8913a');
    HallFound.shape(on, 'M0 -46 C36 -46 36 20 0 20 C-36 20 -36 -46 0 -46 Z', '#e2b04a');
    HallFound.shape(on, 'M0 -37 C25 -37 25 11 0 11 C-25 11 -25 -37 0 -37 Z', '#9fd0e8');
    HallFound.line(on, 'M-10 -10 L8 -28 M-4 2 L13 -16', '#f4fcff', 4);
  }
  private static potion(on: CanvasRenderingContext2D): void {
    HallFound.shape(on, 'M-9 -30 L-9 -12 C-36 -4 -36 42 0 42 C36 42 36 -4 9 -12 L9 -30 Z', '#f3dfe0');
    HallFound.shape(on, 'M-25 8 C-28 44 28 44 25 8 C12 2 -10 14 -25 8 Z', '#d8232b', false);
    HallFound.shape(on, 'M-11 -44 L11 -44 L9 -30 L-9 -30 Z', '#9a6a3a');
    HallFound.line(on, 'M-17 4 C-20 14 -18 24 -12 30', '#ffc9c6', 4);
  }
  // By the name of each in the catalogue; the first is for whatever has none.
  private static readonly pictures: Readonly<Record<string, Draws>> = { '': this.sack.bind(this),
    boots_of_speed: this.boots.bind(this, { of: '#8a5630', edge: '#c79a5e' }),
    greater_boots_of_speed: this.boots.bind(this, { of: '#e6dcc6', edge: '#e2b04a', more: '#f6f8ff' }),
    round_shield: this.shield.bind(this), suit_of_wood: this.suit.bind(this), ring_of_protection: this.ring.bind(this),
    bracers_of_defense: this.bracers.bind(this),
    cloak_of_protection: this.cloak.bind(this, { of: '#3565b0', edge: '#1f3f78', more: '#e2b04a' }),
    cloak_of_swiftness: this.cloak.bind(this, { of: '#a3adba', edge: '#667080', more: '#8fe0ff' }),
    rams_horn: this.horn.bind(this), long_needle: this.needle.bind(this), looking_glass: this.glass.bind(this),
    healing_potion: this.potion.bind(this) };
}
