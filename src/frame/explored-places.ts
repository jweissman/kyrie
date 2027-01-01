// Which arena a place of a life is drawn as, and where in it each of its people stands: by the module the place is of,
// the place's own name there, and the names the arena gives its standing places (Stand, OR-14352). No square is told
// here, so that an arena drawn again breaks nothing. A place that is not here is the storybook's page.
// looks: what the explorer clothes them as, a name of its peoples' and which of those (web/arenas/beasts/peoples.json).
export interface Stood { stand: string; looks: readonly [string, number] }
// ashore: the stand of it where a life first comes on to it, where that is not where the arena itself begins.
export interface Drawn { arena: string; ashore?: string; stands: Readonly<Record<string, Stood>> }

export class ExploredPlaces {
  private static readonly all: Readonly<Record<string, Readonly<Record<string, Drawn>>>> = {
    pentrice: { salt_quay: { arena: 'harbour-bay', ashore: 'before_the_slab',
      stands: { herring_wife: { stand: 'at_the_slab', looks: ['herring-wife', 4] } } } } };
  static of(place: string): Drawn | undefined {
    const [module, name] = this.apart(place);
    return name === undefined ? undefined : this.all[module]?.[name];
  }
  static stand(place: string, who: string): Stood | undefined { return this.of(place)?.stands[this.local(who)]; }
  // What something is called within its own module, as an arena's ways are.
  static local(id: string): string { return this.apart(id)[1] ?? id; }
  private static apart(id: string): [string, string?] {
    const at = id.indexOf('__');
    return at < 0 ? [id] : [id.slice(0, at), id.slice(at + 2)];
  }
}
