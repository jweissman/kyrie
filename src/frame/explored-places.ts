// Which arena a place of a life is drawn as, and where in it each of its people stands: by the module the place is of,
// the place's own name there, and the names the arena gives its standing places (Stand, OR-14352). No square is told
// here, so that an arena drawn again breaks nothing. A place that is not here is the storybook's page.
// looks: what the explorer clothes them as, a name of its peoples' and which of those (web/arenas/beasts/peoples.json).
export interface Stood { stand: string; looks: readonly [string, number] }
// Somebody of an arena that is walked with no life: there is nothing yet to be had of them but their name.
export interface Folk extends Stood { id: string; name: string; note: string }
type Placed = Stood & Pick<Folk, 'name' | 'note'>;
// ashore: the stand of it where a life first comes on to it, where that is not where the arena itself begins.
// ways: what the arena calls a way of the life's, where that is not the way's own name.
export interface Drawn { arena: string; ashore?: string; ways?: Readonly<Record<string, string>>;
  stands: Readonly<Record<string, Stood>> }

export class ExploredPlaces {
  // Wending Cross is one arena, and the life has it in six places.
  private static readonly green: Drawn['stands'] = {
    gosse: this.stood('on_the_tailboard', ['player', 0], 'Absalom Gosse', 'the actor-manager of Gosse\'s Company'),
    hepzibah: this.stood('mending_the_cloak', ['dame', 0], 'Hepzibah Dimmock', 'the players\' prompter'),
    pudding: this.stood('by_the_bear', ['player', 1], 'Jem Pudding', 'the players\' clown'),
    the_bear: this.stood('the_bears_ring', ['bear', 0], 'Patience', 'the players\' bear'),
    marl: this.stood('before_cottage_1', ['elder', 0], 'Marl Coddle', 'an old hurdle-maker, at his door'),
    menna: this.stood('before_cottage_2', ['goodwife', 1], 'Menna Pask', 'a young mother, at her door'),
    perrin: this.stood('at_the_trough', ['child', 0], 'Perrin', 'a boy of seven') };
  private static stood(stand: string, looks: Stood['looks'], name: string, note: string): Placed {
    return { stand, looks, name, note };
  }
  private static readonly all: Readonly<Record<string, Readonly<Record<string, Drawn>>>> = {
    pentrice: { salt_quay: { arena: 'harbour-bay', ashore: 'before_the_slab',
      stands: { herring_wife: { stand: 'at_the_slab', looks: ['herring-wife', 4] } } },
      road_head: { arena: 'forest-road', stands: {}, ways: { river_gate_way: 'to_the_city' } },
      river_gate: { arena: 'gatehouse', stands: {},
        ways: { river_gate_way: 'road_to_the_city', gate_concourse: 'way_to_the_hall' } } },
    forest: { forest_road: { arena: 'forest-road', stands: {}, ways: { east_road: 'to_the_village' } } },
    wending: {
      cross_green: { arena: 'wending-cross', stands: this.green },
      sheaf_taproom: { arena: 'wending-cross', stands: {
        thackeray: this.stood('at_the_bar', ['goodwife', 0], 'Mistress Thackeray', 'who keeps the Wheatsheaf') } },
      chapel_room: { arena: 'wending-cross', stands: {
        ivy: this.stood('by_the_chapel_door', ['dame', 2], 'Mother Ivy', 'who keeps the chapel') } },
      cobbet_room: { arena: 'wending-cross', stands: {
        cobbet: this.stood('behind_the_counter', ['villager', 2], 'Cobbet', 'who keeps the shop') } },
      mill_room: { arena: 'wending-cross', stands: {
        bettrys: this.stood('in_the_mill', ['wright', 0], 'Bettrys Isgar', 'a wright') } },
      road_out: { arena: 'wending-cross', stands: {} } } };
  // What stands out of doors there, and is seen however it stands from every place of the arena: the mill's wheel, from
  // the bridge (OR-14448).
  private static readonly open: Readonly<Record<string, readonly string[]>> = { 'wending-cross': ['met__mill_wheel'] };
  static abroad(place: string): readonly string[] { return this.open[this.of(place)?.arena ?? ''] ?? []; }
  // Whoever is named as of an arena, wherever in it the life has them.
  static folk(arena: string): Folk[] {
    const places = Object.values(this.all).flatMap(p => Object.values(p)).filter(p => p.arena === arena);
    return places.flatMap(p => Object.entries(p.stands)).flatMap(([id, one]) => 'name' in one
      ? [{ id, ...one as Placed }] : []);
  }
  static of(place: string): Drawn | undefined {
    const [module, name] = this.apart(place);
    return name === undefined ? undefined : this.all[module]?.[name];
  }
  static stand(place: string, who: string): Stood | undefined { return this.of(place)?.stands[this.local(who)]; }
  // What the explorer clothes somebody as who goes along: as where they are found; or plainly, where nobody has said.
  private static readonly found: Readonly<Record<string, Stood['looks']>> = { lem: ['player', 2] };
  static looks(who: string): Stood['looks'] {
    const id = this.local(who), all = Object.values(this.all).flatMap(p => Object.values(p));
    return this.found[id] ?? all.find(p => p.stands[id])?.stands[id]?.looks ?? ['villager', 0];
  }
  // What something is called within its own module, as an arena's ways are.
  static local(id: string): string { return this.apart(id)[1] ?? id; }
  private static apart(id: string): [string, string?] {
    const at = id.indexOf('__');
    return at < 0 ? [id] : [id.slice(0, at), id.slice(at + 2)];
  }
}
