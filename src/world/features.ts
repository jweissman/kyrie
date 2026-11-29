import { KyrTemplates } from './kyr-template';
import text from '../../data/generation/scenes/features.kyrt' with { type: 'text' };

// Something at a place of a generated world to look at closely, as a generation table gives it (a founding's own
// place, a landmark of wild country): seen there; looked at closely, what it shows; to one with the knowledge for it
// (the lore of old scripts, woodcraft, the rites of a stone), what it means, known from then on; sometimes something
// found there by looking, to take; sometimes a custom of the place to keep (a stone added to the cairn).
export interface Feature {
  id: string; name: string; seen: string; closer: string;
  // What one with the knowledge for it makes of it: by lore, unless it says what knowledge.
  known?: string; by?: string;
  // Something seen there only by looking closely, of a kind of item the catalog holds, and where it lies (told while
  // it is there to take).
  find?: { kind: string; name: string; seen: string };
  // A custom of the place, kept once: what doing it is called, and how the thing is after.
  do?: { name: string; done: string };
  // Of a founding's place: down its stair, not at its top.
  below?: boolean;
}

export class Features {
  static readonly template = KyrTemplates.parse(text);
  // The thing at a place, in Kyr (the author's, in data/generation/scenes/features.kyrt).
  static lines(id: string, at: string, f: Feature): string[] {
    const q = JSON.stringify, on = this.on;
    return KyrTemplates.declaredWhere(this.template, 'thing', { id, at, name: q(f.name), seen: q(f.seen),
      closer: q(f.closer), marked: on(f.do), custom: q(f.do?.name ?? ''), done: q(f.do?.done ?? ''), find: on(f.find),
      found: q(f.find?.name ?? ''), kind: f.find?.kind ?? '', lying: q(f.find?.seen ?? ''), known: f.known ? q(f.known) : '',
      by: f.by ?? 'lore' }, 'features');
  }
  // A condition a section is written on: met or not.
  private static on(b: unknown): string { return b ? 'yes' : ''; }
  // A feature in the words of where it is ({zone}, {river}, {name}).
  static filled(f: Feature, fill: (text: string) => string): Feature {
    return { ...f, name: fill(f.name), seen: fill(f.seen), closer: fill(f.closer),
      ...f.known ? { known: fill(f.known) } : {},
      ...f.find ? { find: { ...f.find, name: fill(f.find.name), seen: fill(f.find.seen) } } : {},
      ...f.do ? { do: { name: fill(f.do.name), done: fill(f.do.done) } } : {} };
  }
}
