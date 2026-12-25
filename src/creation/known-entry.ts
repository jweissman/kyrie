import { AimNamed } from '../presentation/aim-named';
import type { Named, Screen } from '../presentation/screen-types';
import { Words } from '../presentation/words';
import { BookPages } from './book-pages';
import type { CreationEntry } from './creation-flow';
import type { EnginePage, Settings } from './opening-pages';

// The page of the encyclopedia of someone or somewhere the company knows of (OR-11378; the owner, 25 December: the
// places and faces an aim names "should be underlined and made hyperlinks into the encyclopedia"), opened from the
// words that name them and put away to the place it was opened over: who or what they are, where that is and whether
// the company has been there, what it has learned of them and how, and the aim that names them. Made of the rows the
// screen holds already, as the notes are (Notebook), and of nothing the company does not know; it waits on no journal,
// since the aim itself has told of them. On the books' parchment in either client, as the encyclopedia itself opens.
export class KnownEntry {
  // The page a link of the aim's leads to (AimNamed.href), or none where the screen knows no such name any longer.
  static page(screen: Screen, href: string, now: Settings): EnginePage | undefined {
    const id = AimNamed.id(href), named = id && this.named(screen, id);
    if (!named) { return undefined; }
    const [name = '', ...calling] = named.name.split(', ');
    const what = calling.length ? Words.upper(calling.join(', '))
      : named.kind === 'person' ? 'Someone you know of' : 'Somewhere you know of';
    return { id: 'book', ask: Words.upper(name), chosen: 'out', back: 'out',
      hints: { ...BookPages.hints(now), theme: 'books' },
      leaf: { kind: what, entry: this.entry(screen, named) },
      rows: [{ id: 'out', label: `Back to ${screen.place.name}`, act: { kind: 'play' } }] };
  }
  private static named(screen: Screen, id: string): Named | undefined {
    return [...(screen.aims ?? []).flatMap(a => a.names ?? []), ...screen.knowledge.flatMap(k => k.about ?? [])]
      .find(n => n.id === id);
  }
  private static entry(screen: Screen, n: Named): CreationEntry {
    const learned = screen.knowledge
      .filter(k => k.about?.some(a => a.id === n.id) && !screen.objectives.includes(k.text))
      .map((k, i) => ({ ...i ? {} : { heading: 'What you know' }, text: this.learned(k) }));
    const aims = (screen.aims ?? []).filter(a => a.names?.some(x => x.id === n.id))
      .map(a => ({ heading: 'Your aim', text: a.text }));
    return { facts: n.kind === 'place' ? this.place(screen, n.id) : this.person(screen, n.id), rules: [],
      text: [...learned, ...aims] };
  }
  // What was learned, a sentence, and how.
  private static learned(k: { text: string; how?: string }): string {
    const text = /[.!?]$/.test(k.text) ? k.text : `${k.text}.`;
    return k.how ? `${text} (${Words.upper(k.how)}.)` : text;
  }
  // Where a place is and whether the company has been there, where the map has it.
  private static place(screen: Screen, id: string): [string, string][] {
    const at = screen.map.find(p => p.id === id);
    if (screen.path.some(p => p.id === id) || screen.place.id === id) { return [['You', 'are here now']]; }
    if (!at) { return []; }
    return [...at.zone && at.zone !== at.name ? [['Where', Words.upper(at.zone)] as [string, string]] : [],
      ['You', at.here ? 'are here now' : at.visited ? 'have been here' : 'have not been here yet']];
  }
  // Whether they are where the company stands.
  private static person(screen: Screen, id: string): [string, string][] {
    return screen.people.some(p => p.id === id && p.state !== 'dead') ? [['Where', 'Here, with you']] : [];
  }
}
