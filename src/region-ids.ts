// The ids a generated country gives what it writes, apart from the writers, so that what only needs to recognise them
// (an itinerary, a journey by a province's name) does not import the generators and their tables (the owner, 14
// November: a session had drawn in 77 files of world generation, 0.9 MB of tables, for these few lines). The runtime's
// (MT-16): a grammar of ids, no setting's words or tables, that the generator writes and the player recognises.
export class RegionIds {
  // The drawn country's own module.
  static readonly region = 'region';
  // Whether something of a world (by its id) is a province's own, its head's or its whole's: its module is the one
  // installed for a room the country is left by. Asked by what is ordered as the world holds it, for what an adventure
  // declared from the start (AdventureHeads) to stand where it did when it came as its country was come to: after.
  static province(id: string, has: (id: string) => boolean): boolean {
    const at = id.indexOf('__');
    return at > 1 && id.startsWith('p') && has(`${this.region}__${this.room(id.slice(1, at))}`);
  }
  // The room a province is entered by, in its country.
  static room(id: string): string { return `gate_${id}`; }
  // A march-stone, where a road goes on into the country beyond, or the way into one of the country's provinces. No
  // fact says so of a place: the ids RegionBorders and Provinces give their rooms (x1y0__edge_east, region__gate_…)
  // are the only handle on them today, as Frontier reads them.
  static outward(id: string): boolean { return this.ends.some(r => r.test(id)); }
  // The way into a province alone, of these.
  static gate(id: string): boolean { return this.entry.test(id); }
  private static readonly entry = new RegExp(`^${RegionIds.region}__${RegionIds.room('')}\\w+$`);
  private static readonly ends = [/__edge_(north|east|south|west)$/, RegionIds.entry];
  // A province's way in within the first town's own hex (OR-8125), apart from its gate out on the country's land.
  static way(id: string): string { return `way_${id}`; }
  // Whether a place of the world is one, by its id; and the fact the town's lead to it, or finding it, tells
  // (RegionGates.leads: data/generation/town/notice.kyrt's returnlead).
  static wayIn(place: string): boolean { return place.startsWith(`${this.region}__${this.way('')}`); }
  static led(place: string): string { return `${place}_known`; }
  // The adventure whose way in within the hex a place is, by its installation; and the one a way goes on into from
  // there (from, to: places of the world), none back out to the wild.
  static door(place: string): string | undefined {
    return this.wayIn(place) ? this.install(place.slice(`${this.region}__${this.way('')}`.length)) : undefined;
  }
  // The installation a place of the world is in, the adventure's where it is its way in.
  static inside(place: string): string { return this.door(place) ?? place.replace(/__.*$/, ''); }
  static into(from: string, to: string): string | undefined {
    const id = this.door(from);
    return id && to.startsWith(`${id}__`) ? id : undefined;
  }
  // The way in within the hex of the adventure a place of the world is in (by its installation),
  // whether the country has one or not; none for a place of the country's own.
  static wayTo(place: string): string | undefined {
    const id = /^p(\w+?)__/.exec(place)?.[1];
    return id && `${this.region}__${this.way(id)}`;
  }
  // A province's place by its adventure's own id for it (plongline__launch is longline__launch, as played alone); any
  // other id as it is.
  static own(place: string): string { return this.wayTo(place) ? place.slice(this.install('').length) : place; }
  // The adventure an aim of the town's leads to, by its installation: whoever knows of it to be asked (…_asking), then
  // the way into it to be gone to (…_aim), as RegionGates.leads writes them. None for any other aim.
  static leadTo(aim: string): string | undefined {
    const id = new RegExp(`^${this.region}__${this.room('(\\w+)')}_lead_(?:asking|aim)$`).exec(aim)?.[1];
    return id && this.install(id);
  }
  // The adventure an aim has the company tell of at home, seen through, by its installation (RegionBorders.back).
  static tellingOf(aim: string): string | undefined {
    const id = new RegExp(`^${this.region}__${this.room('(\\w+?)')}_beyond_back_\\w+_aim$`).exec(aim)?.[1];
    return id && this.install(id);
  }
  // The adventure an aim leads on into from its door, by its installation: that of the road in (Frontier.roadOn).
  static onward(aim: string): string | undefined { return /^link(p\w+?)(?:way)?__onward$/.exec(aim)?.[1]; }
  // What a declared thing is called in the text that declares it: what follows its installation's prefix.
  static bare(id: string): string { return id.split('__').at(-1)!; }
  // The module installed for a province.
  static install(id: string): string { return `p${id}`; }
}
