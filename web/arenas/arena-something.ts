import type { Point } from 'kyr-cartographer';
import type { Arena, Something, Standing } from './arena-types';
import type { Use } from './arena-uses';

// The things of a life that is walked, where the arena has them (OR-14448): each is stood before at a stand of its own
// (before_, and its name), and answers there to the rows that the life has for it and to no others.
export class ArenaSomething {
  // How far from its stand a thing is still stood before.
  private static readonly near = 1.3;
  static of({ things = [] }: Arena, at: Standing): Something | undefined {
    return things.find(t => t.id === at.of || t.id === at.name);
  }
  // What is stood before, and it is the thing of the record where that has it; else its stand is where it is.
  static by(arena: Arena, pointed: readonly Standing[], [x, y]: Point): Standing | undefined {
    const { things = [], stands = [] } = arena;
    for (const { id } of things) {
      const stand = stands.find(s => s.id === `before_${id}`)?.at;
      if (!stand || Math.hypot(stand[0] - x, stand[1] - y) > this.near) { continue; }
      return pointed.find(p => p.of === id) ?? { name: id, kind: 'thing', what: 'thing', of: id,
        at: [stand[0] - 0.5, stand[1] - 0.5, 1, 1], outline: [] };
    }
    return undefined;
  }
  // The first of its rows is its use, and any more are told after it.
  static use({ name, says, rows: [first, ...more] }: Something, thing: string): Use {
    const title = name.charAt(0).toUpperCase() + name.slice(1), of = { thing, title };
    return { title, lines: says, ...first && { verb: first.label, act: { does: 'speaks', row: first.row, of } },
      more: more.map(({ row, label }) => ({ verb: label, act: { does: 'speaks', row, of } })) };
  }
  // The part of it that a place is in.
  static part({ parts = [] }: Arena, [x, y]: Point): string | undefined {
    return parts.find(({ at: [l, t, w, h] }) => x >= l && y >= t && x < l + w && y < t + h)?.id;
  }
}
