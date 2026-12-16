// The ids a generated country gives what it writes, apart from the writers, so that what only needs to recognise them
// (an itinerary, a journey by a province's name) does not import the generators and their tables (the owner, 14
// November: a session had drawn in 77 files of world generation, 0.9 MB of tables, for these few lines). The runtime's
// (MT-16): a grammar of ids, no setting's words or tables, that the generator writes and the player recognises.
export class RegionIds {
  // The drawn country's own module.
  static readonly region = 'region';
  // The room a province is entered by, in its country; the module installed for it.
  static room(id: string): string { return `gate_${id}`; }
  static install(id: string): string { return `p${id}`; }
  // A province's way in within the first town's own hex (OR-8125), apart from its gate out on the country's land.
  static way(id: string): string { return `way_${id}`; }
}
