import type { HallDraws } from '../survival/hall-draws';

// One who waits in a room: by the catalogue's name, and that of how it varies, if it does; and what it is called here.
export interface Foe { kind: string; varies?: string; one: string }
// Who waits in a room. wants: whom they go for (Quarry), as somebody who knows them would say it before the door is
// opened.
export interface Foes { name: string; who: readonly Foe[]; wants: string }
// A stone that is found between two fights, and what it has whoever bears it do.
export interface Find { virtue: string; name: string; does: string }

// The first floor of the dive: what waits in its rooms, and what is found between them (OR-14300). The last room's is
// always the same; what comes before it is drawn from the dive's own key. Each can bring one of the four down: a fight
// where nobody could fall has nothing to ask of whoever plays, and is not here.
export class DiveRooms {
  private static readonly foes = {
    ogre: { name: 'an ogre and its kobolds', who: [{ kind: 'ogre_guard', one: 'ogre' },
      ...Array<Foe>(2).fill({ kind: 'kobold', one: 'kobold' })],
    wants: 'The ogre goes for whoever struck it last, and the kobolds for whoever has hurt them most' },
    wolves: { name: 'a dire wolf and its mate', who: [{ kind: 'wolf', varies: 'dire_wolf', one: 'dire wolf' },
      { kind: 'wolf', one: 'wolf' }],
    wants: 'They go for whoever struck them last, and for the weakest once the strong are down' },
    dead: { name: 'a dead ogre', who: [{ kind: 'ogre_zombie', one: 'dead ogre' },
      { kind: 'kobold_zombie', one: 'dead kobold' }],
    wants: 'It goes for whoever struck it last, and strikes hard' },
  } satisfies Record<string, Foes>;
  private static readonly all: readonly Find[] = [
    { virtue: 'tree', name: 'A stone cut with a tree', does: 'stands in front of whoever is pressed, and is harder to bring down' },
    { virtue: 'sun', name: 'A stone cut with a sun', does: 'mends whoever is hurt, and strikes less' },
    { virtue: 'sword', name: 'A stone cut with a sword', does: 'strikes hard in the first rounds, at whoever is nearest falling' },
    { virtue: 'eye', name: 'A stone cut with an eye', does: 'reads whoever it strikes, who then takes more harm from everyone' },
    { virtue: 'moon', name: 'A stone cut with a moon', does: 'puts the worst of them out of its stride, and is hard to strike later on' },
  ];
  static rooms(draws: HallDraws): readonly Foes[] {
    const { ogre, wolves, dead } = this.foes;
    return draws.of('rooms') < 0.5 ? [ogre, wolves, dead] : [wolves, ogre, dead];
  }
  // Two that lie together after each room but the last, of which one is taken; no two alike.
  static finds(draws: HallDraws): readonly (readonly [Find, Find])[] {
    const [a, b, c, d] = [...this.all].sort((a, b) => draws.of('find', a.virtue) - draws.of('find', b.virtue));
    return [[a!, b!], [c!, d!]];
  }
}
