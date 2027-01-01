// One way of an arena, by the arena's kind and the way's own name in it.
export interface WayTo { arena: string; way: string }

// Which way of one arena leads to which of another, and back. Whatever is not told of here goes nowhere, and is barred.
export class ArenaLinks {
  private static readonly pairs: readonly (readonly [from: string, to: string])[] = [
    ['hall-of-the-tree gate_2', 'great-hall gate_1'], ['hall-of-the-tree gate_16', 'standing-stones landing_3'],
    ['hall-of-the-tree stair', 'under-the-hall up'],
    ['hall-of-the-tree west_steps', 'over-the-gate west_steps'],
    ['hall-of-the-tree east_steps', 'over-the-gate east_steps'],
    ['great-hall gate_8', 'drowned-wheel landing_4'], ['great-hall gate_3', 'standing-stones landing_9'],
  ];
  private static readonly by: Readonly<Record<string, string>> =
    Object.fromEntries(this.pairs.flatMap(([a, b]) => [[a, b], [b, a]]));
  // Those gone by one way alone. The porters' goes from the tower by the gate to the hall, and is bolted behind whoever
  // comes out of it.
  static readonly out: Readonly<Record<string, string>> = {
    'hall-of-the-tree porters_way': 'hall-of-the-tree gate_7' };
  static to(kind: string, way: string): WayTo | undefined {
    const at = `${kind} ${way}`, [arena, other] = (this.by[at] ?? this.out[at])?.split(' ') ?? [];
    return arena && other ? { arena, way: other } : undefined;
  }
}
