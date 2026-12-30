import type { Module, Predicate } from 'kyr-lang';
import { Agenda } from './agenda';

// Everything a module says to the company, each with where it is said, where that is known: what a line, a rule or an
// act tells, what a choice is called, what an aim or a piece of knowledge says.
interface Said { by: string; text: string; places: readonly string[] }

export class Spoken {
  private readonly all: Said[];
  constructor(module: Module, private readonly player: string) {
    this.all = [
      ...(module.observations ?? []).map(o => ({ by: o.id, text: o.text, places: [o.place] })),
      ...(module.rules ?? []).map(r => ({ by: r.id, places: [...r.place ? [r.place] : [], ...this.at(r.when)],
        text: this.told([r.say, r.again, r.then, r.lines]) })),
      ...module.actions.map(a => ({ by: a.id, places: this.at(a.requires),
        text: this.told([a.name, a.description, a.report, a.told, a.otherwise]) })),
      ...(module.objectives ?? []).map(o => ({ by: o.id, text: o.text, places: [] })),
      ...module.entities.filter(e => e.type === 'fact').map(e => ({ by: e.id, text: e.name, places: [] }))]
      .map(s => ({ ...s, text: s.text.toLowerCase() }));
  }
  // Whether anything said elsewhere than there names a thing or its place: by its id or its name whole; or, in an
  // adventure's own module, which is of few things, with every word of its name somewhere in it.
  names(thing: string, place: string, called: readonly string[]): boolean {
    const names = called.map(c => c.toLowerCase().replace(/^(the|an?) /, '')).filter(c => c.length > 4);
    const words = thing.startsWith('region__') ? [] : names.map(Spoken.words).filter(all => all.length);
    const whole = [`{${place}}`.toLowerCase(), `{${thing}}`.toLowerCase(), ...names], own = thing.replace(/__.*/, '__');
    return this.all.some(s => !s.by.startsWith(thing) && !s.places.includes(place) && !s.places.includes(thing)
      && (whole.some(w => s.text.includes(w))
        || (s.by.startsWith(own) && words.some(all => all.every(w => s.text.includes(w))))));
  }
  private static words(name: string): string[] {
    return name.replace(/[’']s\b/g, '').split(/[^\p{L}]+/u).filter(w => w.length > 2 && w !== 'the');
  }
  private at(when: Predicate): string[] {
    return Agenda.conjuncts(when).flatMap(p => p.kind === 'call' && p.name === 'at'
      && (p.args[0] === this.player || p.args[0] === 'actor') ? [p.args[1]!] : []);
  }
  private told(said: unknown): string { return said === undefined ? '' : JSON.stringify(said); }
}
