import type { HallDraws } from '../../../src/survival/hall-draws';

// Who waits in a room, by the catalogue's names, and what they are called here. wants: whom such foes go for
// (Quarry), as somebody who knows them would say it before the door is opened.
export interface Foes { name: string; one: string; who: readonly string[]; wants: string }
// A thing that is found between two fights, and what it has whoever bears it do.
export interface Find { virtue: string; name: string; does: string }

// The first floor of the dive: what waits in its rooms, and what is found between them (OR-14300). The last room's is
// always the same; what comes before it is drawn from the dive's own key.
export class DiveRooms {
  private static readonly foes = {
    rats: { name: 'rats', one: 'rat', who: Array<string>(6).fill('great_rat'),
      wants: 'They go for whoever struck them last, or else for whoever stands foremost' },
    kobolds: { name: 'kobolds', one: 'kobold', who: Array<string>(5).fill('kobold'),
      wants: 'They go for whoever has hurt them most' },
    ogre: { name: 'one dead ogre', one: 'dead ogre', who: ['ogre_zombie'],
      wants: 'It goes for whoever struck it last, and strikes hard' },
  } satisfies Record<string, Foes>;
  private static readonly all: readonly Find[] = [
    { virtue: 'tree', name: 'A stone cut with a tree', does: 'stands in front of whoever is pressed, and is harder to bring down' },
    { virtue: 'sun', name: 'A stone cut with a sun', does: 'mends whoever is hurt, and strikes less' },
    { virtue: 'sword', name: 'A stone cut with a sword', does: 'strikes hard in the first rounds, at whoever is nearest falling' },
  ];
  static rooms(draws: HallDraws): readonly Foes[] {
    const { rats, kobolds, ogre } = this.foes;
    return draws.of('rooms') < 0.5 ? [rats, kobolds, ogre] : [kobolds, rats, ogre];
  }
  // One after each room but the last, no two alike.
  static finds(draws: HallDraws): readonly Find[] {
    return [...this.all].sort((a, b) => draws.of('find', a.virtue) - draws.of('find', b.virtue)).slice(0, 2);
  }
}
