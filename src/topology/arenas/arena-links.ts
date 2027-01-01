// One way of an arena, by the arena's kind and the way's own name in it.
export interface WayTo { arena: string; way: string }

// Which way of one arena leads to which of another, and back. Whatever is not told of here goes nowhere, and is barred.
export class ArenaLinks {
  private static readonly pairs: readonly (readonly [from: string, to: string])[] = [
    ['hall-of-the-tree gate_2', 'great-hall gate_1'], ['hall-of-the-tree gate_16', 'standing-stones landing_3'],
    ['hall-of-the-tree stair', 'under-the-hall up'],
    ['hall-of-the-tree west_steps', 'over-the-gate west_steps'],
    ['hall-of-the-tree east_steps', 'over-the-gate east_steps'],
    ['hall-of-the-tree great_gate', 'the-kings-road great_gate'],
    ['great-hall gate_8', 'drowned-wheel landing_4'], ['great-hall gate_3', 'standing-stones landing_9'],
  ];
  private static readonly by: Readonly<Record<string, string>> =
    Object.fromEntries(this.pairs.flatMap(([a, b]) => [[a, b], [b, a]]));
  // Those gone by one way alone. The porters' goes from the tower by the gate to the hall, and is bolted behind whoever
  // comes out of it.
  static readonly out: Readonly<Record<string, string>> = {
    'hall-of-the-tree porters_way': 'hall-of-the-tree gate_7' };
  // Those that are barred to everybody but whoever carries a thing, by what that is called (Errands).
  private static readonly keys: Readonly<Record<string, string>> = { 'hall-of-the-tree great_gate': 'kings_letter' };
  static key(kind: string, way: string): string | undefined { return this.keys[`${kind} ${way}`]; }
  // Whether a place is come to only by one of those.
  static beyond(kind: string): boolean {
    return Object.keys(this.keys).some(way => this.by[way]?.split(' ')[0] === kind);
  }
  static to(kind: string, way: string): WayTo | undefined {
    const at = `${kind} ${way}`, [arena, other] = (this.by[at] ?? this.out[at])?.split(' ') ?? [];
    return arena && other ? { arena, way: other } : undefined;
  }
}
