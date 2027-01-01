import type { V } from './solid-types';
import type { Solids } from './solids';

// A lamp of iron about a flame, which is at its middle; whatever it hangs from is put by whoever hangs it.
export class SolidLamp {
  constructor(private readonly of: Solids) {}
  iron(from: V, to: V, wide: number): void {
    this.of.beam(from, to, [wide, wide], { stuff: 'iron', round: 0, cast: false });
  }
  put([x, y, z]: V): void {
    const { of } = this, look = { sides: 12, cast: false };
    this.iron([x, y, z + 0.62], [x, y, z + 0.42], 0.025);
    of.turned([x, y, z + 0.2], [[0.2, 0], [0.19, 0.03], [0.12, 0.12], [0.05, 0.17], [0.03, 0.24], [0, 0.24]], 'iron',
      look);
    of.turned([x, y, z - 0.26], [[0, 0], [0.13, 0], [0.16, 0.02], [0.16, 0.05], [0.05, 0.06]], 'iron', look);
    for (let i = 0; i < 4; i++) {
      const turn = (i + 0.5) * Math.PI / 2, [c, s] = [Math.cos(turn) * 0.15, Math.sin(turn) * 0.15];
      this.iron([x + c, y + s, z - 0.22], [x + c * 1.15, y + s * 1.15, z + 0.22], 0.022);
    }
    of.turned([x, y, z - 0.2], [[0.035, 0], [0.1, 0.08], [0.115, 0.17], [0.08, 0.28], [0.03, 0.37], [0, 0.4]], 'flame',
      look);
  }
}
