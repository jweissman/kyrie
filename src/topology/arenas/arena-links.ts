// One way of an arena, by the arena's kind and the way's own name in it.
export interface WayTo { arena: string; way: string }

// Which way of one arena leads to which of another, and back. Whatever is not told of here goes nowhere, and is barred.
export class ArenaLinks {
  private static readonly pairs: readonly (readonly [from: string, to: string])[] = [
    ['hall-of-the-tree gate_2', 'great-hall gate_1'], ['hall-of-the-tree gate_16', 'standing-stones landing_3'],
    ['hall-of-the-tree near_stair', 'the-undercroft up'], ['hall-of-the-tree stair', 'under-the-hall up'],
    ['hall-of-the-tree west_steps', 'over-the-gate west_steps'],
    ['hall-of-the-tree east_steps', 'over-the-gate east_steps'],
    ['hall-of-the-tree great_gate', 'the-kings-road great_gate'],
    ['the-kings-road city_road', 'palace-court to_fortress'],
    ['palace-court house_front', 'gatehouse way_to_the_hall'],
    ['gatehouse road_to_the_city', 'kings-court-gardens court_tower'], ['kings-court postern', 'kings-gardens court'],
    ['kings-court to_court', 'great-ward-steps to_court'],
    ['gatehouse court_stair', 'gatehouse-over court_stair'], ['gatehouse tower_stair', 'gatehouse-over tower_stair'],
    ['gatehouse cellar_stair', 'gatehouse-under cellar_stair'],
    ['gatehouse lock_up_stair', 'gatehouse-under lock_up_stair'],
    ['ward-street quay_stair', 'ward-canal quay_stair'], ['ward-street basin_stair', 'ward-canal basin_stair'],
    ['ward-walk west_walk_stair', 'ward-street west_walk_stair'],
    ['ward-walk east_walk_stair', 'ward-street east_walk_stair'],
    ['ward-high west_high_stair', 'ward-walk west_high_stair'],
    ['ward-high east_high_stair', 'ward-walk east_high_stair'],
    ['ward-roofs west_roof_stair', 'ward-high west_roof_stair'],
    ['ward-roofs east_roof_stair', 'ward-high east_roof_stair'],
    ['great-hall gate_8', 'drowned-wheel landing_4'], ['great-hall gate_3', 'standing-stones landing_9'],
  ];
  private static readonly by: Readonly<Record<string, string>> =
    Object.fromEntries(this.pairs.flatMap(([a, b]) => [[a, b], [b, a]]));
  // Those gone by one way alone, each bolted behind whoever comes out of it: the porters', from the tower by the gate
  // to the hall, the door of the old library, and the buttery's.
  static readonly out: Readonly<Record<string, string>> = {
    'hall-of-the-tree porters_way': 'hall-of-the-tree gate_7',
    'hall-of-the-tree old_door': 'hall-of-the-tree gate_20',
    'hall-of-the-tree buttery_door': 'hall-of-the-tree gate_3' };
  // Those that are barred to everybody but whoever carries a thing, by what that is called (Errands).
  private static readonly keys: Readonly<Record<string, string>> = { 'hall-of-the-tree great_gate': 'kings_letter',
    'the-kings-road city_road': 'captains_letter' };
  static key(kind: string, way: string): string | undefined { return this.keys[`${kind} ${way}`]; }
  // Every place that is come to from the king's throne by no such way.
  private static readonly open: ReadonlySet<string> = this.reached('hall-of-the-tree');
  private static reached(from: string): Set<string> {
    const all = new Set([from]);
    for (const at of all) {
      for (const [way, to] of Object.entries(this.by)) {
        if (way.startsWith(`${at} `) && !this.keys[way]) { all.add(to.split(' ')[0]!); }
      }
    }
    return all;
  }
  // Whether a place is come to only past one of those.
  static beyond(kind: string): boolean {
    return !this.open.has(kind) && Object.keys(this.by).some(way => way.startsWith(`${kind} `));
  }
  static to(kind: string, way: string): WayTo | undefined {
    const at = `${kind} ${way}`, [arena, other] = (this.by[at] ?? this.out[at])?.split(' ') ?? [];
    return arena && other ? { arena, way: other } : undefined;
  }
}
