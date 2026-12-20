// What ends the present attention or leaves where the company stands (taking your leave, Back, putting away the map,
// going out of a building or a site) is the last of any rows it is among, for every client: the owner's playtest of
// 25 November, "'Take your leave' or 'exit-like' options always need to come at the bottom". One rule, the engine's:
// Doable's rows, the runner's offer and the page's menus are each ordered by it.
// leaves: a row that is a way out of its own (a site's way out as the compass gives it, DoableJourneys.more).
export interface Leavable { id: string; does?: string; command?: string; leaves?: boolean }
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
  // keptLead: a way out led as the gold is no row to put last, and the four take it
  // (the lead's ruling, 2 December: out of the barrow toward a healer with Wenna down, the way up had stood last of
  // the rest, and the gold-follower's page never offered it).
  static is(row: Leavable, ways: Set<string> = new Set(), keptLead?: ReadonlySet<string>): boolean {
    const does = row.does ?? row.command ?? '';
    // Back and Take your leave by their ids (an attention's #leave and #back, a question's :back), never their words.
    if (does === 'take_leave' || does.startsWith('take_leave(') || /[#:](leave|back)$/.test(row.id)
      || row.id === 'trade-back') { return true; }
    if (keptLead?.has(row.id) || (!!does && keptLead?.has(does))) { return false; }
    // A site's way out added as a journey (Leavable.leaves), never known by its words, "Out to the sea-bank" (OR-5201):
    // the same route offered by the scene in its own words stays where it is.
    if (row.leaves) { return true; }
    return [...ways].some(w => row.id === w || row.id.startsWith(`${w}/`));
  }
  // Keep the aim's step, or the sole lead out of a spent site (OR-10295). With no aim at the forecourt, sending
  // that lead behind every other row sent the company back into the barrow instead of out to the waiting companion.
  // The way out stays plain. Ordinary exits beside other leads still come last.
  static keptLead(glance?: { continuance?: { kind: string; witness?: string };
    acts?: readonly { choice: string; why?: string; command?: string }[] }): ReadonlySet<string> {
    const c = glance?.continuance;
    const only = glance?.acts?.length === 1 ? glance.acts[0] : undefined;
    if (!c && only?.why === 'out') { return new Set([only.choice, ...only.command ? [only.command] : []]); }
    if (!c?.witness || !['gilded', 'step'].includes(c.kind)) { return new Set(); }
    const act = glance?.acts?.find(a => a.choice === c.witness);
    return new Set([c.witness, ...act?.command ? [act.command] : []]);
  }
  // The rows in their order, what leaves after the rest.
  static last<T>(rows: readonly T[], leaves: (row: T) => boolean): T[] {
    return [...rows.filter(r => !leaves(r)), ...rows.filter(r => leaves(r))];
  }
}
