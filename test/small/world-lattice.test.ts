import { describe, expect, it } from 'bun:test';
import { Lattice, type Hex } from '../../src/world/land/lattice';

// The world as an infinite lattice of hexes, sketched on demand from the seed and where a hex lies alone
// (doc/architecture/world-beyond-1201.md; the owner, 1 December: "an infinite universe you can hexcrawl through ...
// no hard barriers (other than oceans and mountains, organic in-universe barriers)"). A prototype, wired into nothing.
const seeds = ['kite', 'thorn', 's0', 'a1', 'iscoed'];
// Six countries west of the first and one east, six north and five south: past the Great Desert to the Southern Sea,
// and over the first country's eastern march into the Eastern Ocean (data/imbar/shape.json).
const box = { x0: -120, x1: 40, y0: -84, y1: 70 };
const key = ([x, y]: Hex) => `${x},${y}`;
const inside = ([x, y]: Hex) => x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1;

// The hexes a company can walk to from the nearest open hex to the first country's heart, within the box.
function walked(lattice: Lattice): { reached: Hex[]; shore: boolean } {
  const start = ring(lattice);
  const seen = new Set([key(start)]), queue: Hex[] = [start], reached: Hex[] = [];
  let shore = false;
  while (queue.length) {
    const hex = queue.pop()!;
    reached.push(hex);
    for (const next of Lattice.beside(hex).filter(inside)) {
      if (seen.has(key(next))) { continue; }
      seen.add(key(next));
      const sketch = lattice.at(next);
      if (sketch.passable) { queue.push(next); } else if (sketch.cover === 'sea') { shore = true; }
    }
  }
  return { reached, shore };
}
function ring(lattice: Lattice): Hex {
  for (let r = 0; r < 40; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (const dy of [-r, r]) { if (lattice.at([10 + dx, 7 + dy]).passable) { return [10 + dx, 7 + dy]; } }
    }
  }
  throw new Error('no open hex near the first country');
}

describe('the world lattice', () => {
  it('sketches a hex the same whoever comes there first, from whichever side', () => {
    const hexes: Hex[] = Array.from({ length: 400 }, (_, i) => [(i * 37) % 300 - 150, (i * 53) % 200 - 100]);
    const one = new Lattice('kite'), other = new Lattice('kite');
    const forward = hexes.map(h => one.at(h)), backward = [...hexes].reverse().map(h => other.at(h)).reverse();
    expect(backward).toEqual(forward);
    expect(hexes.map(h => new Lattice('thorn').at(h).height)).not.toEqual(forward.map(s => s.height));
  });

  it('lays land that agrees across a march, as it does within a country', () => {
    const lattice = new Lattice('kite'), { width, height } = Lattice.size;
    let seam = 0, seams = 0, within = 0, withins = 0;
    for (let y = -42; y < 42; y++) {
      for (let x = -60; x < 40; x++) {
        const d = Math.abs(lattice.height([x, y]) - lattice.height([x + 1, y]));
        if ((x + 1) % width === 0 || (y % height === 0 && y)) { seam += d; seams++; } else { within += d; withins++; }
      }
    }
    expect(seam / seams).toBeLessThan(1.5 * within / withins);
  });

  it('is walked from the first country to the far west and north, through the passes of its ranges, to the seas',
    () => {
      for (const seed of seeds) {
        const lattice = new Lattice(seed), { reached, shore } = walked(lattice);
        expect({ seed, west: reached.some(([x]) => x === box.x0), north: reached.some(([, y]) => y === box.y0) })
          .toEqual({ seed, west: true, north: true });
        expect(shore).toBe(true);
        expect(reached.some(h => lattice.at(h).cover === 'pass')).toBe(true);
      }
    });

  it('draws the march between countries where the land falls, not down the grid', () => {
    const lattice = new Lattice('kite'), { width, height } = Lattice.size;
    let other = 0;
    for (let y = 0; y < 3 * height; y++) {
      for (let x = -width; x < 2 * width; x++) {
        const [cx, cy] = Lattice.cell([x, y]), [rx, ry] = lattice.realm([x, y]);
        if (rx !== cx || ry !== cy) { other++; }
      }
    }
    expect(other).toBeGreaterThan(0);
    // Each country's heart is its own.
    const [hx, hy] = lattice.heart(-2, 1);
    expect(lattice.realm([Math.round(hx), Math.round(hy / 0.866)])).toEqual([-2, 1]);
  });

  it('runs the Eastern Ocean\'s shore in and out across the march of its cells', () => {
    const lattice = new Lattice('kite'), shores = new Set<number>();
    for (let y = -84; y < 0; y++) {
      for (let x = 0; x < 40; x++) { if (lattice.great([x, y])?.kind === 'sea') { shores.add(x); break; } }
    }
    expect(shores.size).toBeGreaterThan(3);
    expect(Math.min(...shores)).toBeGreaterThanOrEqual(Lattice.size.width - 8);
  });

  it('sketches ten countries\' hexes within a frame', () => {
    const lattice = new Lattice('budget'), t = performance.now();
    for (let i = 0; i < 2800; i++) { lattice.at([i % 200 - 300, Math.floor(i / 200) - 300]); }
    expect(performance.now() - t).toBeLessThan(50);
  });
});
