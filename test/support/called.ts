import type { Module } from 'kyr-lang';

// What somebody is called in the world that a spec plays, by who they are there: the keeper of a country's first
// town is region__s1_innkeeper in every country, and is named by the draw (OR-13929). A spec that wrote the name down
// was red whenever a name was added to a people's, though nothing that it holds had changed; it says who is meant, and
// reads the name where it plays.
export class Called {
  private constructor(private readonly module: Module, private readonly place: string) {}
  // place: the key that the ids asked of it begin with, where they are of one town.
  static of({ campaign: { module } }: { campaign: { module: Module } }, place = ''): Called { return new Called(module, place); }
  // Of a country's first town, its people by what each is there: "{innkeeper}", "{merchant}", "{traveller}".
  static town(s: Parameters<typeof Called.of>[0]): Called { return this.of(s, 'region__s1_'); }
  // The name by itself, with no trade after it: Finnan, and not "Finnan, a herb-wife".
  name(who: string): string {
    const id = `${this.place}${who}`, one = this.module.entities.find(e => e.id === id);
    if (!one) { throw new Error(`Nobody in this world is ${id}`); }
    return one.name.split(', ')[0]!;
  }
  // Words with everybody in them named: "Ask {innkeeper} about the old woods".
  say(words: string): string { return words.replace(/\{(\w+)\}/g, (_, who: string) => this.name(who)); }
  // Each of several: a walk by the labels a player sees.
  all(...words: string[]): string[] { return words.map(w => this.say(w)); }
  // The same as a pattern, its names taken as they are written.
  like(words: RegExp): RegExp {
    return new RegExp(words.source.replace(/\{([a-z]\w*)\}/gi, (_, who: string) => this.name(who)
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), words.flags);
  }
}
