import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SheetContrast } from '../../scripts/contact-sheet-contrast';
import { ColourCensus } from './colour-census';

// How far apart two of the page's colours look (the distance between them in OKLab, where equal steps look equal), and
// how one stands out on another (WCAG 2's ratio), by the hex the foundations give a token.
export class Oklab {
  static token(name: string): string {
    const css = readFileSync(join(ColourCensus.dir, 'foundations.css'), 'utf8');
    const hex = new RegExp(`--${name}: (#[0-9A-Fa-f]{6})`).exec(css)?.[1];
    if (!hex) { throw new Error(`the foundations have no colour --${name}`); }
    return hex;
  }
  static apart(a: string, b: string): number {
    const [p, q] = [Oklab.of(a), Oklab.of(b)];
    return Math.hypot(...p.map((x, i) => x - q[i]!));
  }
  // How much colour is in it: how far from the grey of its own lightness.
  static chroma(hex: string): number { return Math.hypot(...Oklab.of(hex).slice(1)); }
  static contrast(a: string, b: string): number {
    const [p, q] = [a, b].map(h => SheetContrast.luminance(...Oklab.rgb(h))) as [number, number];
    return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05);
  }
  private static rgb(hex: string): [number, number, number] {
    return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
  }
  private static of(hex: string): number[] {
    const rgb = Oklab.rgb(hex).map(c => c / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    const by = (rows: number[][], of: number[]) => rows.map(r => r.reduce((n, x, i) => n + x * of[i]!, 0));
    const lms = by([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566],
      [0.0883024619, 0.2817188376, 0.6299787005]], rgb).map(Math.cbrt);
    return by([[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099],
      [0.0259040371, 0.7827717662, -0.808675766]], lms);
  }
}
