import { Likeness, type Wanted } from './likeness';

// A country's people each have a painting of their own: a portrait is given to one person in a country, never to a
// second; where none is left of their sex, none, and they are met in words. One the world's people hold already (a
// country away: `held`) is given only where nothing else fits as well.
export class Portraits {
  private readonly taken = new Set<string>();
  private readonly held: ReadonlySet<string>;
  constructor(held: Iterable<string> = []) { this.held = new Set(held); }
  take(who: Wanted, key: string): string | undefined {
    const id = Likeness.choose(who, key, this.taken, this.held);
    if (id) { this.taken.add(id); }
    return id;
  }
  // As kept on disk with a country's lines (CountryWritings, OR-7774), and read back.
  toJSON(): { held: string[]; taken: string[] } { return { held: [...this.held], taken: [...this.taken] }; }
  static from(kept: { held: string[]; taken: string[] }): Portraits {
    const portraits = new Portraits(kept.held);
    for (const id of kept.taken) { portraits.taken.add(id); }
    return portraits;
  }
  // The same paintings given, to give on from apart (a country's lines kept, and written again: RegionWriter.body).
  copy(): Portraits {
    const copy = new Portraits(this.held);
    for (const id of this.taken) { copy.taken.add(id); }
    return copy;
  }
}
