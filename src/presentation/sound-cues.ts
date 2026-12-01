import type { Frame } from '../creation/protocol';
import type { Mood } from './moods';

// The sound of what happens, apart from the music (the owner, 1 December: "a sound bed, sound effects and attack
// sounds even with 'music' off, so the toggles are separate"): the engine's reading of a frame against the one before
// it, so that every client that sounds anything sounds the same moments, and none reads the words.
// - The bed: the place's own foley, by its mood (Moods.place): a fire's crackle at the inn's hearth, footsteps and a
//   murmur in a town's streets, drips and stone under the ground, water in a marsh, leaves in the woods, the wind's air
//   in the open; none in a fight (its blows are its own) nor on the pages before play.
// - The effects, each once for its moment: a door where the company passes between the open and a roof (the sky
//   judged as the painting is: Atmospheres.sky); steps where it moves and no door is passed; coin where the purse
//   changes; a page where the character's book is opened.
// - A fight's: each exchange new since the last frame, by what the engine says of it (Frame.combat's struck, felled,
//   missed: OR-3052), never its words: a blow that struck a foe, a hurt that struck one of the company, a fall where a
//   blow felled someone, a miss.
export type Cue = 'door' | 'steps' | 'coin' | 'page' | 'blow' | 'hurt' | 'fall' | 'miss';
export type Bed = 'hearth' | 'street' | 'stone' | 'water' | 'leaves' | 'air';
export interface Cued { cue: Cue; key: string }
// A scene's line for the music (AyCells.line), where the music plays: coming to a new place (a town, a wild area, a
// level), a find (the purse risen), a fight won (every foe down, someone of the company standing).
export type Sung = 'arrival' | 'find' | 'won';
type Heard = Pick<Frame, 'screen' | 'combat'> & { atmosphere?: Frame['atmosphere']; leaf?: Pick<Frame['leaf'], 'moved'> };
export class SoundCues {
  static readonly cues: readonly Cue[] = ['door', 'steps', 'coin', 'page', 'blow', 'hurt', 'fall', 'miss'];
  static readonly beds: readonly Bed[] = ['hearth', 'street', 'stone', 'water', 'leaves', 'air'];
  // The bed a mood's place is heard by; none for a fight, its release, the pages before play and a rest's quiet.
  static bed(mood: Mood): Bed | undefined {
    const by: Partial<Record<Mood, Bed>> = { inn: 'hearth', hearth: 'hearth', rest: 'hearth', shrine: 'stone',
      muster: 'stone', hall: 'stone', deep1: 'stone', deep2: 'stone', deep3: 'stone', town: 'street', woods: 'leaves',
      marsh: 'water', hold: 'air', wild: 'air' };
    return by[mood];
  }
  // What sounds of a frame, against the one before it (none before: nothing is heard as having happened). book: the
  // character's book is open now and was not before (the client's page, which the engine hints by its focus).
  static between(before: Heard | undefined, now: Heard, book?: { was: boolean; is: boolean }): Cued[] {
    if (!before) { return []; }
    const at = now.screen.elapsed, out: Cued[] = [];
    const was = before.atmosphere?.sky, is = now.atmosphere?.sky;
    const moved = before.screen.place.id !== now.screen.place.id;
    if (moved && !now.combat) {
      const threshold = !!was && !!is && was !== is && (was === 'roofed' || is === 'roofed');
      out.push({ cue: threshold ? 'door' : 'steps', key: `${threshold ? 'door' : 'steps'}:${at}:${now.screen.place.id}` });
    }
    const coin = now.screen.purse?.coin, had = before.screen.purse?.coin;
    if (coin !== undefined && had !== undefined && coin !== had) { out.push({ cue: 'coin', key: `coin:${at}:${had}>${coin}` }); }
    if (book && book.is && !book.was) { out.push({ cue: 'page', key: `page:${at}` }); }
    return [...out, ...SoundCues.fight(before, now)];
  }
  // A fight's exchanges new since the frame before, each by what it did.
  private static fight(before: Heard, now: Heard): Cued[] {
    const combat = now.combat;
    if (!combat) { return []; }
    const seen = before.combat && before.combat.turn <= combat.turn ? before.combat.exchanges.length : 0;
    const ours = new Set(combat.allies.map(a => a.id)), out: Cued[] = [];
    for (const x of combat.exchanges.slice(seen)) {
      const key = `${combat.turn}:${x.n}`;
      for (const s of x.struck ?? []) {
        out.push({ cue: ours.has(s.id) ? 'hurt' : 'blow', key: `${ours.has(s.id) ? 'hurt' : 'blow'}:${key}:${s.id}` });
        if (s.felled) { out.push({ cue: 'fall', key: `fall:${key}:${s.id}` }); }
      }
      for (const id of x.missed ?? []) { out.push({ cue: 'miss', key: `miss:${key}:${id}` }); }
    }
    // A handful at most at once (a round of many blows heard as its first few, never a clatter).
    return out.slice(0, SoundCues.most);
  }
  static readonly most = 4;
  // The line a frame asks of the music, against the one before, if any; a fight won first, then a find, then an
  // arrival.
  static line(before: Heard | undefined, now: Heard): { kind: Sung; key: string } | undefined {
    if (!before) { return undefined; }
    const at = now.screen.elapsed, c = now.combat;
    const won = !!c?.outcome && !before.combat?.outcome && c.foes.every(f => f.down) && c.allies.some(a => !a.down);
    if (won) { return { kind: 'won', key: `won:${at}:${c.turn}` }; }
    const coin = now.screen.purse?.coin ?? 0, had = before.screen.purse?.coin ?? coin;
    if (coin > had) { return { kind: 'find', key: `find:${at}:${had}>${coin}` }; }
    const where = now.atmosphere?.where, was = before.atmosphere?.where;
    return where && was && where !== was && !c ? { kind: 'arrival', key: `arrival:${at}:${where}` } : undefined;
  }
}
