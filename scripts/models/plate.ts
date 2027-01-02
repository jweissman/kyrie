import { Bone } from '../../web/arenas/figure/bones';
import { Stature } from '../../web/arenas/figure/stature';
import { Scan } from '../../web/arenas/figure/scan';
import { Space, type V } from '../../web/arenas/figure/space';
import type { Focus, Point, Study } from './sitter';

export interface View { yaw: number; pitch: number; focus: Focus; mode: string; zoom: number; bust?: boolean;
  roll?: number; ruler?: { crown: number; sole: number } }
interface Vertex { x: number; y: number; z: number; rgb: V; bone: number }

// An orthographic inspection light. Depth is in model space even at the closest crop.
export class Plate {
  private readonly depth: Float32Array;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
  constructor(private readonly width: number, private readonly height: number) {
    this.depth = new Float32Array(width * height).fill(-Infinity);
    this.pixels = new Uint8ClampedArray(width * height * 4);
  }
  static paint(canvas: HTMLCanvasElement, study: Study, view: View, size?: [number, number]): void {
    const dpr = Math.min(2, Math.max(1.25, devicePixelRatio));
    const [w, h] = size ?? [Math.round(canvas.clientWidth * dpr), Math.round(canvas.clientHeight * dpr)];
    if (!w || !h) { return; }
    const { pixels } = new Plate(w, h).draw(study, view);
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d')!.putImageData(new ImageData(pixels, w, h), 0, 0);
  }
  private static project({ at, normal, ink, bone, grip }: Point, { yaw, pitch, mode }: View): Vertex {
    const { f, r, u } = Space.turned(yaw, -pitch);
    const n = Space.dot(normal, f), light = 0.64 + Space.dot(normal, u) * 0.46
      + Space.dot(normal, r) * 0.36 + Math.max(0, n) * 0.25 + 0.22 * (1 - Math.abs(n)) ** 4;
    const k = Math.max(0.32, light);
    if (mode === 'Clay') { ink = [199, 176, 148]; }
    return { x: -Space.dot(at, r), y: -Space.dot(at, u), z: Space.dot(at, f), bone: grip ? Bone.hand + 1 : bone,
      rgb: mode === 'Silhouette' ? [28, 31, 32] : [ink[0] * k, ink[1] * k, ink[2] * k] };
  }
  private frame(pts: Vertex[], { focus, zoom }: View, head: number): void {
    const bone = { head, whole: -1, chest: Bone.chest, feet: Bone.foot, left: Bone.hand, right: Bone.hand + 1 }[focus];
    const crop = pts.filter(p => bone < 0 || p.bone === bone || (focus === 'feet' && p.bone === Bone.foot + 1));
    const list = crop.length ? crop : pts.filter(Boolean);
    const xs = list.map(p => p.x), ys = list.map(p => p.y);
    const l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys);
    const scale = zoom * (bone < 0 ? 0.89 : 0.56) * Math.min(this.width / (r - l), this.height / (b - t));
    pts.forEach(p => {
      p.x = (p.x - (l + r) / 2) * scale + this.width / 2;
      p.y = (p.y - (t + b) / 2) * scale + this.height / 2;
    });
  }
  draw({ points, faces, head }: Study, view: View): this {
    const pts = points.map(p => Plate.project(p, view));
    if (view.ruler) {
      const { crown, sole } = view.ruler, scale = this.height * 0.86 / (crown - sole);
      pts.forEach(p => {
        p.x = this.width / 2 + p.x * scale;
        p.y = this.height * 0.93 + (p.y + sole) * scale;
      });
    } else if (view.bust) {
      const { r, u } = Space.turned(view.yaw, -view.pitch);
      const scale = Math.min(this.height, this.width) * view.zoom / (35 * Stature.head);
      const x = Space.dot(Stature.centre, r), y = Space.dot(Stature.centre, u);
      const c = Math.cos(view.roll ?? 0), s = Math.sin(view.roll ?? 0);
      pts.forEach(p => {
        const dx = p.x + x, dy = p.y + y;
        p.x = (dx * c - dy * s) * scale + this.width / 2;
        p.y = (dy * c + dx * s) * scale + this.height * 0.48;
      });
    } else { this.frame(pts, view, head); }
    for (const [a, b, c] of faces) { this.face(pts[a!]!, pts[b!]!, pts[c!]!, view.mode === 'Edges'); }
    return this;
  }
  private face(a: Vertex, b: Vertex, c: Vertex, edges: boolean): void {
    Scan.at.set([a.x, a.y, b.x, b.y, c.x, c.y]);
    const { pixels, depth } = this;
    Scan.over(this.width, this.height, (i, v, w) => {
      const u = 1 - v - w, z = a.z * u + b.z * v + c.z * w;
      if (depth[i]! >= z) { return; }
      depth[i] = z;
      const line = edges && Math.min(u, v, w) < 0.028;
      for (let k = 0; k < 3; k++) {
        pixels[i * 4 + k] = line ? 229 : a.rgb[k]! * u + b.rgb[k]! * v + c.rgb[k]! * w;
      }
      pixels[i * 4 + 3] = 255;
    });
  }
}
