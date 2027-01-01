import type { Point } from '../../effects/effect-types';

// The pictures of the stage where spells are seen: three figures of no one, and a floor of slabs. Each is plain on
// purpose, since it is the spell that is looked at.
export class SpellPeople {
  private static canvas(wide: number, tall: number): readonly [HTMLCanvasElement, CanvasRenderingContext2D] {
    const canvas = Object.assign(document.createElement('canvas'), { width: wide, height: tall });
    return [canvas, canvas.getContext('2d')!];
  }
  // A shape by its path, lit from over its left shoulder.
  private static cloth(on: CanvasRenderingContext2D, path: string, [light, dark]: readonly [string, string]): void {
    const shade = on.createLinearGradient(60, 20, 170, 270);
    shade.addColorStop(0, light); shade.addColorStop(1, dark);
    on.fillStyle = shade;
    on.fill(new Path2D(path));
  }
  // Two hundred and twenty points across, to one and a tenth squares; the feet are at 300 down.
  private static person(robe: readonly [string, string],
    more: (on: CanvasRenderingContext2D) => void): HTMLCanvasElement {
    const [canvas, on] = this.canvas(220, 330);
    this.cloth(on, 'M84 122 Q110 104 136 122 L150 190 L158 296 Q110 312 62 296 L70 190 Z', robe);
    this.cloth(on, 'M84 122 Q66 140 64 196 L80 200 L92 150 Z M136 122 Q154 140 156 196 L140 200 L128 150 Z', robe);
    this.cloth(on, 'M110 62 Q134 62 134 90 Q132 116 110 120 Q88 116 86 90 Q86 62 110 62 Z', ['#b99a80', '#5d4a40']);
    more(on);
    return canvas;
  }
  static mage(): HTMLCanvasElement {
    return this.person(['#6d7691', '#2b3048'], on => {
      this.cloth(on, 'M110 56 Q142 58 140 100 L150 128 Q128 116 126 92 Q118 76 102 78 Q92 92 94 116 L72 128 L82 96 Q82 58 110 56 Z',
        ['#7d86a2', '#343a54']);
      this.cloth(on, 'M166 60 L172 60 L170 300 L164 300 Z', ['#a58a62', '#4a3a28']);
    });
  }
  static friend(): HTMLCanvasElement {
    return this.person(['#8d7a5e', '#3d3226'], on => {
      this.cloth(on, 'M88 84 Q90 58 110 58 Q132 58 132 84 Q120 72 88 84 Z', ['#6a5238', '#33271b']);
    });
  }
  static foe(): HTMLCanvasElement {
    return this.person(['#6f6660', '#2a2524'], on => {
      this.cloth(on, 'M88 78 L72 46 L96 64 Z M132 78 L148 46 L124 64 Z', ['#9a8f84', '#4a433e']);
      this.cloth(on, 'M58 300 L66 230 L154 230 L162 300 Q110 314 58 300 Z', ['#4e4642', '#1f1b1a']);
    });
  }
  // Slabs two squares wide, laid as a wall is, no two quite alike; each by its own place.
  static floor([across, down]: Point): HTMLCanvasElement {
    const k = 96, [canvas, on] = this.canvas(across * k, down * k);
    for (let y = -1; y < down; y++) {
      for (let x = -2; x < across; x += 2) {
        const own = Math.abs(Math.sin((x + 3) * 12.9898 + (y + 3) * 78.233) * 43758.5453) % 1, tone = 84 + own * 18;
        const at = (x + (y & 1 ? 1 : 0)) * k;
        on.fillStyle = `rgb(${tone} ${tone * 0.98} ${tone * 0.97})`;
        on.fillRect(at, y * k, 2 * k, k);
        on.fillStyle = 'rgb(255 255 255 / 5%)'; on.fillRect(at, y * k, 2 * k, 2);
        on.fillStyle = 'rgb(0 0 0 / 34%)'; on.fillRect(at, y * k + k - 2, 2 * k, 2); on.fillRect(at + 2 * k - 2, y * k, 2, k);
      }
    }
    return canvas;
  }
}
