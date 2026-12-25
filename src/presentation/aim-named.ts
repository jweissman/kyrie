import { EntityIndex, ObservationText, type Objective, type World } from 'kyr-lang';
import { AimWords } from './aim-words';
import type { Named } from './screen-types';
import { Typography } from './typography';

// The aim followed, its words with whom and where it names linked, and who and where they are (OR-11378; the owner, 25
// December: "it's rather the specific _elements_ (places, faces, important events) that should be underlined and made
// hyperlinks into the encyclopedia"). Each is linked where it is first named, by what the aim refers to, never by
// looking its words over for names: a place or a person its text names by reference; and one it is known by reference
// to be about, where the text has their name written out (the town the fen lies north-west of), at that name as it
// stands. A page draws the links and finds none of them itself (DR-005, DR-008).
export class AimNamed {
  // Where a link of the aim's leads: the page of someone or somewhere the company knows of (KnownEntry).
  static readonly link = '#known:';
  static href(id: string): string { return `${AimNamed.link}${id}`; }
  static id(href: string): string | undefined {
    return href.startsWith(AimNamed.link) ? href.slice(AimNamed.link.length) : undefined;
  }
  // text: the aim as it is told; self: the company, which is no name to look up; about: what it is about by reference,
  // besides what its text names; told: what is done to every aim's words as they are told (FictionalTime.prose). None
  // where nothing in it is named, or where the words would not read the same with their links as without.
  static of(world: World, o: Objective, at: { text: string; self: string | undefined; about: readonly string[];
    told: (s: string) => string }): { linked: string; names: Named[] } | undefined {
    const named = new AimNamed(world, at.self);
    let linked = at.told(AimWords.render(world, o, named.first.bind(named)));
    for (const id of new Set(at.about)) { linked = named.written(linked, id); }
    const names = [...named.names.values()];
    return names.length && Typography.plain(linked) === Typography.plain(at.text) ? { linked, names } : undefined;
  }
  private readonly names = new Map<string, Named>();
  private constructor(private readonly world: World, private readonly self: string | undefined) {}
  // Whoever or wherever is named, linked the first time and by name alone after it.
  private first(id: string, label: string): string {
    const n = this.names.has(id) || id === this.self ? undefined : this.known(id, label);
    if (!n) { return label; }
    this.names.set(id, n);
    return `[[${label}|${AimNamed.href(id)}]]`;
  }
  // Someone or somewhere, by the name the company has for them: a whole name with what they are, where it has no other.
  private known(id: string, label: string): Named | undefined {
    const e = EntityIndex.of(this.world.module.entities).byId.get(id);
    const kind = e?.type === 'place' ? 'place' : e?.type === 'group' ? 'person' : undefined;
    if (!e || !kind || /[[\]|]/.test(label)) { return undefined; }
    const whole = kind === 'person' && !ObservationText.knownAs(this.world, e) && !e.name.includes('{');
    return { id, kind, name: whole ? e.name : label };
  }
  // A name written out in the aim's text, linked where it first stands whole in words not linked already.
  private written(text: string, id: string): string {
    const label = this.names.has(id) ? '' : ObservationText.label(this.world, id);
    if (!label) { return text; }
    const word = new RegExp(`(?<![\\p{L}\\p{N}])${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u');
    const parts = text.split(/(\[\[[^\]]*\]\])/), at = parts.findIndex(p => !p.startsWith('[[') && word.test(p));
    return at < 0 ? text : parts.with(at, parts[at]!.replace(word, this.first.bind(this, id, label))).join('');
  }
}
