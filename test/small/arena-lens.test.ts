import { describe, expect, test } from 'bun:test';
import { ArenaLens } from '../../web/arenas/arena-lens';

// The lens an arena is looked at through (OR-14119): the place under the hand stays under it, and nothing jumps.
class Looking {
  static readonly box = [4, -1, 116, 97] as const;
  static readonly hand: [number, number] = [870, 336];
  static of(still = false): ArenaLens {
    const lens = new ArenaLens(still);
    lens.of(this.box, [1280, 800]);
    return lens;
  }
  // Every frame until it comes to rest, its size and how far the place first under the hand has slipped from it.
  static run(lens: ArenaLens, each = (): void => { /* nothing asked */ }): { sizes: number[]; slip: number } {
    const was = lens.square(this.hand), sizes = [lens.scale];
    let slip = 0;
    for (let i = 0; i < 400; i++) {
      if (i < 20) { each(); }
      if (!lens.step(16.7)) { break; }
      sizes.push(lens.scale);
      const [x, y] = lens.view(was);
      slip = Math.max(slip, Math.hypot(x - this.hand[0], y - this.hand[1]));
    }
    return { sizes, slip };
  }
}

describe('an arena looked at', () => {
  test('from the whole of it to the nearest, about the hand, by even steps, and back to the whole', () => {
    const lens = Looking.of(), near = Looking.run(lens, () => { lens.nearer(1.2, Looking.hand); });
    expect(lens.scale).toBe(lens.greatest);
    expect(near.slip).toBeLessThan(0.5);
    expect(Math.max(...near.sizes.slice(1).map((s, i) => s / near.sizes[i]!))).toBeLessThan(1.25);
    Looking.run(lens, () => { lens.nearer(1 / 1.2, [100, 700]); });
    expect([lens.scale, ...lens.at]).toEqual([lens.least, 62, 47.5]);
  });
  test('asked the other way, it turns at once', () => {
    const lens = Looking.of();
    lens.nearer(4, Looking.hand); lens.step(16.7); lens.step(16.7);
    const was = lens.scale;
    lens.nearer(0.9, Looking.hand); lens.step(16.7);
    expect(lens.scale).toBeLessThan(was);
  });
  test('dragged past its edge it gives less, and is drawn back when let go', () => {
    const lens = Looking.of();
    lens.nearer(4, [640, 400]); Looking.run(lens);
    for (let i = 0; i < 100; i++) { lens.drag([600, 400], [640, 400]); }
    const past = lens.at[0];
    lens.let([0, 0]); Looking.run(lens);
    expect(lens.at[0]).toBeGreaterThan(past);
    expect(lens.view([4, 0])[0]).toBeLessThan(645);
  });
  test('drawn near to somebody, it comes to where they have walked by then, by even steps', () => {
    const lens = Looking.of(), ends = lens.least * 4;
    lens.glide([40, 40], ends, 1000, true);
    let most = 0;
    for (let i = 0; i < 75; i++) {
      const was = lens.scale;
      lens.follow = [40 + i / 10, 40];
      lens.step(16.7);
      most = Math.max(most, lens.scale / was);
    }
    expect([lens.scale, most < 1.1]).toEqual([ends, true]);
    expect(Math.abs(lens.at[0] - 47.4)).toBeLessThan(4);
  });
  // "Feels very soupy" (the owner, 1 January): one went 91 points before the view stirred.
  test('whoever walks has the view with them from the first frame, and at every turn', () => {
    const lens = Looking.of(), off: number[] = [];
    lens.scale *= 4;
    lens.at = [50, 40];
    for (let i = 0; i < 60; i++) {
      const was = lens.at[0], x = 50 + (i < 30 ? i : 60 - i) * 0.11;
      lens.follow = [x, 40];
      lens.step(16.7);
      if (i) { off.push(Math.abs(lens.at[0] - was - (i < 31 ? 0.11 : -0.11))); }
    }
    expect(Math.max(...off)).toBeLessThan(1e-6);
  });
  test('for whoever asks for less motion it is there in one frame', () => {
    const lens = Looking.of(true);
    lens.nearer(2, Looking.hand); lens.step(16.7);
    expect([lens.scale / lens.least, lens.moving]).toEqual([2, false]);
  });
});
// The hall's own view has no box, and was for a moment twenty times as near after every level (OR-14388).
test('a view that says how near it is stays so near, whatever was seen by its lens before', () => {
  const lens = new ArenaLens();
  lens.given([300, 200], 20);
  lens.given([1622, 1138], 57);
  expect([lens.scale, lens.square([811, 569])]).toEqual([57, lens.at]);
});
// Whoever left a place while it was still being come near to had the next one from as far off (OR-14429).
test('it is told how near it is going to be from the first of its way there, and not how near it is yet', () => {
  const lens = Looking.of(), to = lens.scale * 3;
  lens.glide([20, 20], to, 1500);
  lens.step(16.7);
  expect([lens.scale < to / 2, lens.nearing]).toEqual([true, to]);
});
