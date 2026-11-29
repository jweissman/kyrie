import type { Frame } from '../creation/protocol';

// A moment's mood (the owner, 29 November: the Spectrum's music drawn by a seed and a mood, OR-2553): the engine's
// hint, so that every client that plays music asks for the same piece. Before play, by the page: the title (its
// Options and New Game too), the making of a life, and the opening's dark. In play, by the frame: a fight, a fight
// won (the release), a rest; and else by the place (the owner, 29 November: "diegetic/procgen music tied to the
// region/level/environment"), diegetic where it can be:
// - the inn with people in it (a fiddle at its fire), an empty inn's hearth; a shrine (its bell); a band of foes
//   mustered at a site or below (a drum); the Stone-Singers' hall (its choir);
// - under the ground by its depth, darker as it goes down (the first level, the second, the third and deeper);
// - a town; the wild by its region's terrain (the woods, a marsh, a hold's mountains, else the open wild).
// The piece is keyed by the place as well (Atmosphere.where): the same seed and place, the same piece.
export type Mood = 'title' | 'creation' | 'dark' | 'release' | 'inn' | 'fight' | 'rest' | 'hearth' | 'shrine' | 'muster'
  | 'hall' | 'deep1' | 'deep2' | 'deep3' | 'town' | 'woods' | 'marsh' | 'hold' | 'wild';
type Framed = Pick<Frame, 'combat' | 'screen'> & { atmosphere?: Frame['atmosphere'] };
export class Moods {
  static readonly all: readonly Mood[] = ['title', 'creation', 'dark', 'release', 'inn', 'fight', 'rest', 'hearth',
    'shrine', 'muster', 'hall', 'deep1', 'deep2', 'deep3', 'town', 'woods', 'marsh', 'hold', 'wild'];
  // The moods of places, each rendered by the safety census as the rest are.
  static readonly places: readonly Mood[] = ['inn', 'hearth', 'shrine', 'muster', 'hall', 'deep1', 'deep2', 'deep3',
    'town', 'woods', 'marsh', 'hold', 'wild'];
  static page(page: 'title' | 'creation' | 'opening'): Mood {
    return page === 'opening' ? 'dark' : page;
  }
  static frame(frame: Framed): Mood {
    const combat = frame.combat;
    if (combat) { return combat.outcome ? 'release' : 'fight'; }
    if (frame.screen.party.some(m => m.conditions.some(c => /asleep|resting/i.test(c)))) { return 'rest'; }
    return Moods.place(frame);
  }
  static place(frame: Framed): Mood {
    const screen = frame.screen, place = screen.place, path = screen.path ?? [];
    const words = `${place.id} ${place.name}`.toLowerCase(), along = path.map(p => p.name).join(' ').toLowerCase();
    const people = (screen.people ?? []).filter(p => !p.state);
    if (/inn\b|tavern|taproom|alehouse/.test(words)) { return people.some(p => p.kind === 'person') ? 'inn' : 'hearth'; }
    if (/shrine|temple|chapel|church|sanctuary/.test(words)) { return 'shrine'; }
    const below = !!place.underground || !!place.depth, site = path.some(p => p.kind === 'site');
    if ((below || site) && people.some(p => p.many && p.kind === 'creature')) { return 'muster'; }
    if (below && /sing/.test(along)) { return 'hall'; }
    if (below) { return (place.depth ?? 1) >= 3 ? 'deep3' : place.depth === 2 ? 'deep2' : 'deep1'; }
    if (path.some(p => p.kind === 'settlement')) { return 'town'; }
    const terrain = frame.atmosphere?.terrain ?? '';
    return /forest|wood/.test(terrain) ? 'woods' : /marsh|swamp|fen|bog/.test(terrain) ? 'marsh'
      : /mountain|hill|hold|peak/.test(terrain) ? 'hold' : 'wild';
  }
}
