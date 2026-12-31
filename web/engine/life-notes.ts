import type { Entry, Message, SaveSummary } from '../../src/creation/protocol';
import { PlaySession, type Transcript } from '../../src/session/play-session';
import { BuildStamp } from '../../src/session/build-stamp';
import type { Starting } from './engine-starts';
import { KeptGame, type KeptState } from './kept-game';

type Steps = Transcript['steps'];
// What was done in a life since the game kept beside it: the life it is of; how many steps that game has (from), and
// those done after them; and the page's telling from the entry the game has last (told). start, luck: what the life
// was begun with, where no game of it is kept yet.
export interface LifeNote {
  build?: string | undefined; life: string; start?: Starting; luck?: string; from: number; steps: Steps;
  told: number; log: Entry[]; bound?: string;
}
// Where a life stands that a note goes on from: a game's steps, and as much of its telling as is whole.
interface Kept { steps: number; told: number }

// A press is kept before its page is drawn (OR-13896). A game new to keep, or grown by what the press took up, is some
// sixteen megabytes of world to write out, a second and more after the frame, and longer while what the world held
// back is taken up first: whoever closed the page in that time lost the press, and in a new life the whole of it, the
// title having no Continue. So a note goes to the page with the frame, a few kilobytes: the steps done since the game
// last kept, or since the life was begun. A game opened with one does them again from there (PlaySession.replay), each
// held to its digest, and is then kept whole as any is.
export class LifeNotes {
  life = '';
  private start?: Starting;
  private at?: Kept; private before?: Kept;
  constructor(private readonly post: (message: Message) => void) {}
  // A life begun, by what it was begun with (none where nothing would begin it again: a session given whole).
  // life: the one it goes on, where it was begun again from a note.
  begun(start?: Starting, life: string = crypto.randomUUID()): void {
    this.life = life; this.start = start && structuredClone(start);
    this.at = this.before = start && { steps: 0, told: 0 };
  }
  // A kept game opened: its own life goes on, noted from where it stood.
  opened(session: PlaySession, log: readonly Entry[], life: string | undefined): void {
    this.begun();
    if (life !== undefined) { this.life = life; this.at = this.before = LifeNotes.stands(session, log); }
  }
  static stands(session: PlaySession, log: readonly Entry[]): Kept {
    return { steps: session.since(0).length, told: Math.max(0, log.length - 1) };
  }
  // A game sent to be kept, by where it stood; refused, where the page could not keep it, and has the one before.
  sent(at: Kept): void { this.before = this.at; this.at = at; }
  refused(): void { this.at = this.before; }
  // What was done since, sent to the page to be kept; nothing where no one has done anything (a taking up is no one's).
  write(session: PlaySession, log: readonly Entry[], summary: SaveSummary, bound?: string): void {
    const { at, start } = this, steps = at ? session.since(at.steps) : [];
    if (!at || !steps.some(s => !PlaySession.taking(s.command))) { return; }
    const luck = session.luck, begun = at.steps === 0 && start ? { start, ...luck ? { luck } : {} } : {};
    const note: LifeNote = { build: BuildStamp.current, life: this.life, ...begun, from: at.steps, steps: [...steps],
      told: at.told, log: log.slice(at.told), ...bound ? { bound } : {} };
    this.post({ kind: 'noted', note: JSON.stringify(note), summary });
  }
  // A note as the page kept it, if this build wrote it: another's steps may come out otherwise.
  static read(text?: string): LifeNote | undefined {
    try {
      const note = text ? JSON.parse(text) as LifeNote : undefined;
      return note && note.build === BuildStamp.current && Array.isArray(note.steps) ? note : undefined;
    } catch { return undefined; }
  }
  // What to open: the kept game; or the note, where it is of a life begun since, no game of which was kept, whatever
  // became of the one before.
  static async beside(text: string, world: string | undefined, note: LifeNote | undefined):
    Promise<Awaited<ReturnType<typeof KeptGame.opened>> | LifeNote & { start: Starting }> {
    const anew = note?.start ? { ...note, start: note.start } : undefined;
    // A note alone, and another build's: there is nothing to open.
    if (!text && !anew) {
      throw new Error('This game was begun in an earlier edition of Kyr and closed before it was kept whole, and this '
        + 'one cannot open it. A new game can be begun from the title page.');
    }
    try {
      const opened = await KeptGame.opened(text, world);
      return anew && anew.life !== (KeptGame.state(opened.parsed) ? opened.parsed.life : undefined) ? anew : opened;
    } catch (error) { if (anew) { return anew; } throw error; }
  }
  // What it has to do after the game kept beside it: the steps that game has not; none of another life's.
  static after(note: LifeNote | undefined, state: KeptState | undefined): Steps {
    const has = state?.checkpoint.transcript.steps.length ?? 0;
    return note && state && note.life === (state.life ?? '') && note.from <= has ? note.steps.slice(has - note.from) : [];
  }
  // The telling, where it goes on from the game's own.
  static told(note: LifeNote, log: readonly Entry[] = []): Entry[] { return [...log.slice(0, note.told), ...note.log]; }
}
