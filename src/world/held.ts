import { PersonParts, type PersonPart } from 'kyr-lang';
import table from '../../data/generation/scenes/held.json';

interface Kind { said: string; gives: string; or: string[] }
// What a description says someone has in hand or about them, as the catalog's kinds (data/generation/scenes/held.json):
// whoever is described with a thing has it (OR-12802: a woodcutter told of with a coil of rope on her shoulder and an
// axe across her knees had fought with her fists, beside a gap that "needs climbing or a coil of rope"). A likeness
// ("twisting it like a rope") has nothing in it, nor a name (the Lantern Company, a lantern-ranger), nor a thing the
// catalog has no kind for (none).
export class Held {
  private static readonly kinds = (table.held as Kind[]).map(k => ({ ...k,
    words: new RegExp(`(?<![\\w-])(?:${k.said})(?![\\w-])`) }));
  private static readonly none = new RegExp(`\\b(?:${table.none.join('|')})\\b|\\blike an? [\\w-]+`, 'gi');
  static of(text: string): string[] { return this.named(text).map(k => k.gives); }
  // Each thing a description names that somebody with this gear has not got.
  static wanting(text: string, gear: readonly string[]): string[] {
    return this.named(text).filter(k => ![k.gives, ...k.or].some(g => gear.includes(g))).map(k => k.gives);
  }
  // As a Person's own Kyr (" Carries staff."), for whoever is written from a line of a table.
  static carried(...texts: string[]): string {
    return this.parts(...texts).map(w => ` ${PersonParts.kyr(w)}`).join('');
  }
  // As parts of a Person made as a value (ModuleSource.person).
  static parts(...texts: string[]): PersonPart[] {
    return [...new Set(texts.flatMap(t => this.of(t)))].map(k => ['Carries', k]);
  }
  private static named(text: string): Kind[] {
    const said = text.replace(this.none, '');
    return this.kinds.filter(k => k.words.test(said));
  }
}
