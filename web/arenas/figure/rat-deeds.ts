import type { Held } from './rat-rig';

// A moment of what it does: when, from 0 to 1, and how it holds itself then, so far as that is changed.
type Moment = Partial<Held> & { when?: never; at: number };

// What a rat does once from beginning to end, by its moments. Its lunge is a hand's breadth from where it stands and
// back; where the page itself brings it forward, as it springs at somebody, it is only stretched.
export class RatDeeds {
  static readonly all = {
    // Back on its haunches, its breast down, looking up at whom it means to bite.
    gathers: [{ at: 0 }, { at: 0.55, on: -5, up: -1, pitch: -0.16, arch: 0.26, head: 0.2, tail: 9, hind: 5, fore: 6,
      sway: 0.5 }, { at: 1, on: -7, up: -1.5, pitch: -0.2, arch: 0.36, head: 0.26, tail: 12, hind: 7, fore: 8,
      sway: 0.6 }],
    bites: [{ at: 0, on: -7, up: -1.5, pitch: -0.2, arch: 0.36, head: 0.26, tail: 12, hind: 7, fore: 8 },
      { at: 0.12, on: 10, up: 7, pitch: 0.34, arch: -0.2, head: 0.45, tail: 6, hind: -12, hindUp: 2, fore: 9,
        foreUp: 11 },
      { at: 0.3, on: 32, up: 5, pitch: -0.05, arch: -0.16, head: -0.55, tail: 9, hind: -10, hindUp: 6, fore: 6,
        foreUp: 2 },
      { at: 0.38, on: 32, pitch: -0.12, arch: 0.2, head: -0.3, look: 0.5, tail: 12, hind: 4, fore: 2 },
      { at: 0.47, on: 30, pitch: -0.1, arch: 0.24, head: -0.3, look: -0.5, tail: 12, hind: 4, fore: 3 },
      { at: 0.64, on: 15, up: 6, pitch: 0.14, arch: 0.3, head: 0.1, tail: 5, hind: 4, hindUp: 4, fore: 3, foreUp: 7 },
      { at: 0.82, on: 0, pitch: -0.06, arch: 0.16, head: 0.12, tail: 4, hind: 3, fore: 2 }, { at: 1 }],
    springs: [{ at: 0, pitch: -0.2, arch: 0.36, head: 0.26, tail: 12, hind: 7, fore: 8 },
      { at: 0.14, up: 10, pitch: 0.34, arch: -0.24, head: 0.4, tail: 6, hind: -12, hindUp: 4, fore: 10, foreUp: 15 },
      { at: 0.5, up: 13, pitch: 0, arch: -0.26, head: 0.2, tail: 10, hind: -13, hindUp: 13, fore: 12, foreUp: 13 },
      { at: 0.74, up: 4, pitch: -0.22, arch: 0.05, head: -0.5, tail: 14, hind: -4, hindUp: 9, fore: 5 },
      { at: 0.88, pitch: -0.05, arch: 0.3, head: -0.1, tail: 8, hind: 6, fore: 1 }, { at: 1 }],
    // Struck from before it: flung up on its haunches, its forefeet off the floor and its head thrown back.
    front: [{ at: 0 }, { at: 0.16, on: -7, up: 3, pitch: 0.75, arch: -0.16, head: 0.7, tail: 3, hind: 3, fore: -4,
      foreUp: 15, sway: 0.5 }, { at: 0.34, on: -5, pitch: 0.5, arch: 0.1, head: 0.2, look: 0.3, tail: 5, hind: 4,
      fore: -2, foreUp: 9, sway: 0.5 }, { at: 0.62, arch: 0.28, head: -0.3, hind: 5, fore: -3, tail: 2 }, { at: 1 }],
    // From its right: rolled over on its left side, all but down.
    right: [{ at: 0 }, { at: 0.16, aside: -5, up: 5, turn: -0.3, over: 0.95, arch: 0.24, head: 0.2, look: 0.6, tail: 8,
      slack: 0.7, sway: 0.5 }, { at: 0.34, aside: -5, turn: -0.25, over: 0.6, arch: 0.3, head: -0.1, look: 0.35,
      tail: 6, slack: 0.35, spread: 6 }, { at: 0.62, over: 0.08, arch: 0.26, head: -0.25, hind: 4, fore: -3 },
    { at: 1 }],
    // From behind: its haunches thrown up over its head.
    behind: [{ at: 0 }, { at: 0.16, on: 5, up: 7, pitch: -0.62, arch: 0.24, head: -0.2, tail: 16, hind: -5,
      hindUp: 15, fore: 2, sway: 0.5 }, { at: 0.34, on: 5, up: 2, pitch: -0.4, arch: 0.34, head: -0.2, tail: 12,
      hind: 2, hindUp: 7, fore: 3 }, { at: 0.62, arch: 0.28, head: -0.25, hind: 5, fore: -2, tail: 3 }, { at: 1 }],
    // Dead: thrown up and over, once about and on to its side, where it comes down, and up a little, and lies.
    falls: [{ at: 0, sway: 0.3 }, { at: 0.2, up: 13, pitch: 0.3, over: 1.7, arch: 0.1, head: 0.3, slack: 0.7, tail: 12,
      sway: 0.6 }, { at: 0.44, up: 15, pitch: 0.1, over: 4.3, arch: -0.2, head: 0.2, slack: 1, tail: 12, sway: 0.7 },
    { at: 0.68, over: 7.2, arch: 0.1, head: -0.1, slack: 1, tail: 5, sway: 0.5 },
    { at: 0.82, up: 3.5, over: 7.75, arch: 0.14, head: 0.1, slack: 0.9, tail: 2, sway: 0.5 },
    { at: 1, over: 7.72, arch: 0.13, head: -0.1, slack: 0.85, spread: 5, sway: 0.5 }],
  } as const satisfies Readonly<Record<string, readonly Moment[]>>;
  // So far through one, from its beginning and its end at rest.
  static at(deed: RatDeed, part: number, stands: Held): Held {
    const all: readonly Moment[] = RatDeeds.all[deed], i = Math.max(1, all.findIndex(({ at }) => at >= part));
    const [one, two] = [all[i - 1]!, all[i]!], t = Math.max(0, Math.min(1, (part - one.at) / (two.at - one.at)));
    const ease = t * t * (3 - 2 * t), names = Object.keys(stands) as (keyof Held)[];
    return Object.fromEntries(names.map(name => {
      const [a, b] = [one[name] ?? stands[name], two[name] ?? stands[name]];
      return [name, a + (b - a) * ease];
    })) as unknown as Held;
  }
}
export type RatDeed = keyof typeof RatDeeds.all;
