import type { Entry } from '../creation/protocol';
import { Words } from '../presentation/words';

// The log of a game, as every dress reads it (OR-11917: the Spectrum's had been the last six lines told, with no word
// of where, of the company's own acts, or of what was got and spent, which the log alone still tells): entry by entry,
// headed by its place where that changes; what the company did, unless the telling begins with it; what was told, a
// long line told already not set down twice; and what was got and spent.
export type StoryKind = 'heading' | 'you' | 'told' | 'again' | 'note';
export interface StoryPart { kind: StoryKind; text: string }
export interface StoryEntry { id: number; parts: StoryPart[] }
export class StoryTold {
  static readonly again = 'The same as before.';
  static readonly none = 'Nothing has happened yet.';
  // A line of fewer letters than this (time passes, a door opens) is said again as often as it happens.
  static readonly brief = 60;
  // The story as asked for, and whatever has happened since it came.
  static whole(story: Entry[] | undefined, recent: Entry[]): Entry[] {
    const last = story?.at(-1)?.id ?? -1;
    return story ? [...story, ...recent.filter(e => e.id > last)] : recent;
  }
  static entries(all: readonly Entry[]): StoryEntry[] {
    const told = new Set<string>();
    return all.map((e, i) => {
      const fresh = e.lines.filter(l => l.length < this.brief || !told.has(l)), did = this.did(e);
      e.lines.forEach(l => told.add(l));
      const lines = e.lines.length && !fresh.length ? [{ kind: 'again' as const, text: this.again }]
        : fresh.map(text => ({ kind: 'told' as const, text }));
      return { id: e.id, parts: [
        ...e.place !== all[i - 1]?.place ? [{ kind: 'heading' as const, text: Words.upper(e.placeName) }] : [],
        ...did ? [{ kind: 'you' as const, text: did }] : [], ...lines,
        ...e.notes.map(text => ({ kind: 'note' as const, text }))] };
    });
  }
  private static did(e: Entry): string | undefined {
    const did = e.said && Words.echo(Words.lastSaid(e.said));
    return did && !Words.restates(did, e.lines[0]) ? did : undefined;
  }
}
