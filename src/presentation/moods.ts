import type { Frame } from '../creation/protocol';

// A moment's mood (the owner, 29 November: the Spectrum's music drawn by a seed and a mood, OR-2553): the engine's
// hint, so that every client that plays music asks for the same piece. Before play, by the page: the title (its
// Options and New Game too), the making of a life, and the opening's dark. In play, by the frame: a fight, a fight
// won (the release), the inn's room, a rest, else none (the place is quiet).
export type Mood = 'title' | 'creation' | 'dark' | 'release' | 'inn' | 'fight' | 'rest';
export class Moods {
  static readonly all: readonly Mood[] = ['title', 'creation', 'dark', 'release', 'inn', 'fight', 'rest'];
  static page(page: 'title' | 'creation' | 'opening'): Mood {
    return page === 'opening' ? 'dark' : page;
  }
  static frame(frame: Pick<Frame, 'combat' | 'screen'>): Mood | undefined {
    const combat = frame.combat;
    if (combat) { return combat.outcome ? 'release' : 'fight'; }
    const place = frame.screen.place, words = `${place.id} ${place.name}`.toLowerCase();
    if (/inn\b|tavern|taproom|alehouse/.test(words)) { return 'inn'; }
    return frame.screen.party.some(m => m.conditions.some(c => /asleep|resting/i.test(c))) ? 'rest' : undefined;
  }
}
