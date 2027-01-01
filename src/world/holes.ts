// A hole that something loose may be pushed before, and what is said of it open and stopped (OR-14143); and of the
// thing that stops it, by whoever looks at that.
export interface HoleTold { title: string; says: string; stopped: string; by: string }

export class Holes {
  // By the place, the room and the kind of thing it is.
  private static readonly all: Readonly<Record<string, HoleTold>> = {
    'hall-of-the-tree grain_store/rathole': { title: 'A hole in the wall',
      says: 'It has been gnawed through the mortar from behind, and a track of meal goes in at it. '
        + 'A crate pushed up to it would stop it.',
      stopped: 'It is stopped. Something scratches behind, and after a while leaves off.',
      by: 'It stands against the hole in the wall. Something scratches behind it.' } };
  static of(place: string, kind: string, room = ''): HoleTold | undefined {
    return this.all[`${place} ${room}/${kind}`];
  }
}
