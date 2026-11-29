// What one work of the corpus holds, counted from its compiled module (`kyrie stats`, the owner, 29 November: "count
// adventures, characters, lines of prose, lines of dialogue and then some derived stats"): its places, people, acts,
// topics and endings, and its words as two kinds. Prose is the narration: what is seen (observations), what rules and
// events say (their first words, again and then), what an act tells (its Result, Otherwise and the words told in their
// place). Dialogue is what people say: a topic's answer, or an act said by someone (Speaker). Each text is a line, a
// page as the player meets it, counted by its words and its sentences (Sentences, as the page splits them). Only the
// work's own declarations count (its modules' ids), never the shared rules or the canon every world holds.
import type { Module, Operator } from 'kyr-lang';
import { Sentences } from '../presentation/sentences';

export interface Texts { lines: number; words: number; sentences: number; worst: number }
export interface Counts {
  places: number; people: number; acts: number; topics: number; endings: number; observations: number;
  prose: Texts; dialogue: Texts;
  // Texts said word for word more than once in the work (beyond the first).
  repeated: number;
}
export class CorpusCounts {
  static of(m: Module, prefixes: string[]): Counts {
    const entities = m.entities.filter(e => this.own(e.id, prefixes)), ids = new Set(entities.map(e => e.id));
    const endings = new Set(entities.filter(e => e.type === 'ending').map(e => e.id));
    const actions = m.actions.filter(a => this.own(a.id, prefixes));
    const rules = (m.rules ?? []).filter(r => this.own(r.id, prefixes));
    const observations = (m.observations ?? []).filter(o => this.own(o.id, prefixes));
    const prose = [...observations.map(o => o.text), ...rules.flatMap(r => [r.say, r.again, ...r.then ?? []]),
      ...actions.filter(a => !a.speaker).flatMap(a => this.told(a))];
    const dialogue = actions.filter(a => a.speaker).flatMap(a => this.told(a));
    const all = [...prose, ...dialogue].filter((t): t is string => !!t?.trim());
    return { places: entities.filter(e => e.type === 'place').length,
      people: entities.filter(e => e.type === 'group' && ids.has(this.person(e.id))).length,
      acts: actions.filter(a => !a.topic).length, topics: actions.filter(a => a.topic).length,
      endings: endings.size, observations: observations.length, prose: this.texts(prose),
      dialogue: this.texts(dialogue), repeated: all.length - new Set(all.map(t => t.trim())).size };
  }
  static own(id: string, prefixes: string[]): boolean { return prefixes.some(p => id.startsWith(`${p}__`)); }
  // A Person's group is known by the member its declaration makes for it (eelbell__member_sount_person).
  static person(id: string): string {
    const at = id.indexOf('__');
    return `${id.slice(0, at)}__member_${id.slice(at + 2)}_person`;
  }
  static told(a: Operator): (string | undefined)[] {
    return [a.report, a.otherwise, ...(a.told ?? []).map(t => t.text)];
  }
  static texts(texts: (string | undefined)[]): Texts {
    const read = texts.filter((t): t is string => !!t?.trim()), counts = read.map(t => Sentences.split(t).length);
    return { lines: read.length, words: read.reduce((n, t) => n + this.words(t), 0),
      sentences: counts.reduce((n, x) => n + x, 0), worst: Math.max(0, ...counts) };
  }
  static words(text: string): number { return text.split(/\s+/).filter(w => /\p{L}/u.test(w)).length; }
  static sum(a: Texts, b: Texts): Texts {
    return { lines: a.lines + b.lines, words: a.words + b.words, sentences: a.sentences + b.sentences,
      worst: Math.max(a.worst, b.worst) };
  }
}
