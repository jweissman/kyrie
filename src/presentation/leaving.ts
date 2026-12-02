// What ends the present attention or leaves where the company stands (taking your leave, Back, putting away the map,
// going out of a building or a site) is the last of any rows it is among, for every client: the owner's playtest of
// 25 November, "'Take your leave' or 'exit-like' options always need to come at the bottom". One rule, the engine's:
// Doable's rows, the runner's offer and the page's menus are each ordered by it.
export interface Leavable { id: string; label: string; does?: string; command?: string }
// Where the company stands, as much of the screen as says which ways lead out (ExitRow's transition and destination).
interface Here {
  place: { indoors?: boolean };
  exits: { id: string; transition: string; destination: { indoors?: boolean; underground?: boolean } }[];
}
export class Leaving {
  // The ways out of here: out of a building or a site (a way's transition, the world's), or from under a roof to the
  // open (the shop's door onto the green).
  static ways(screen: Here): Set<string> {
    const roofed = !!screen.place.indoors;
    return new Set(screen.exits.filter(e => e.transition === 'leave'
      || (roofed && !e.destination.indoors && !e.destination.underground && e.transition === 'walk')).map(e => e.id));
  }
  // gold: the gold's own step (Leaving.gold): a way out led as the gold is no row to put last, and the four take it
  // (the lead's ruling, 2 December: out of the barrow toward a healer with Wenna down, the way up had stood last of
  // the rest, and the gold-follower's page never offered it).
  static is(row: Leavable, ways: Set<string> = new Set(), gold?: ReadonlySet<string>): boolean {
    const does = row.does ?? row.command ?? '';
    if (does === 'take_leave' || does.startsWith('take_leave(') || /#(leave|back)$/.test(row.id)
      || row.id === 'trade-back') { return true; }
    if (gold?.has(row.id) || (!!does && gold?.has(does))) { return false; }
    if (/^(Back|Put away the map|Take your leave)\b/.test(row.label) || /^Out (to|of|into|onto)\b/.test(row.label)) {
      return true;
    }
    return [...ways].some(w => row.id === w || row.id.startsWith(`${w}/`));
  }
  // The gold's own step, by its choice and its command: what the glance's continuance witnesses as gilded or the step.
  static gold(glance?: { continuance?: { kind: string; witness?: string };
    acts?: readonly { choice: string; command?: string }[] }): ReadonlySet<string> {
    const c = glance?.continuance;
    if (!c?.witness || !['gilded', 'step'].includes(c.kind)) { return new Set(); }
    const act = glance?.acts?.find(a => a.choice === c.witness);
    return new Set([c.witness, ...act?.command ? [act.command] : []]);
  }
  // The rows in their order, what leaves after the rest.
  static last<T>(rows: readonly T[], leaves: (row: T) => boolean): T[] {
    return [...rows.filter(r => !leaves(r)), ...rows.filter(r => leaves(r))];
  }
}
