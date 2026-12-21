import type { Predicate, EventLine } from './module';

type Field = { field: string; value: unknown };
// A Person's parts as the parser makes them (PersonParser's actions call these), and as a scene's cast and its PERSON
// pages hand them over as values (OR-8413): one making of each, whichever reads it.
export class PersonFields {
  static race(id: string): Field { return { field: 'raceId', value: id }; }
  static calling(id: string): Field { return { field: 'classId', value: id }; }
  static level(n: number): Field { return { field: 'level', value: n }; }
  static species(id: string, device = false): Field { return { field: device ? 'device' : 'species', value: id }; }
  static variant(word: string, id: string): Field {
    return { field: { Aspect: 'aspect', Undead: 'template', Variant: 'variations' }[word]!, value: id };
  }
  static count(n: number): Field { return { field: 'count', value: n }; }
  static carries(id: string): Field { return { field: 'gear', value: id }; }
  static peaceable(): Field { return { field: 'peaceable', value: true }; }
  static temperament(id: string): Field { return { field: 'temperament', value: id }; }
  // How they carry themselves (proud, grim, cheerful…), and the words they are spoken of in (he, she, they, it): what
  // the vocabulary holds of each is read where the Person is declared (PersonParser.declare), as for a parse.
  static manner(id: string): Field { return { field: 'haunt', value: { kind: 'Manner', text: `manner_${id}` } }; }
  static pronouns(id: string): Field { return { field: 'haunt', value: { kind: 'Pronouns', text: `pron_${id}` } }; }
  static haunt(word: string, id: string): Field { return { field: 'haunt', value: { kind: word, text: id } }; }
  static role(text: string, when?: Predicate): Field {
    return when ? { field: 'roles', value: { role: text, when } } : { field: 'role', value: text };
  }
  static words(kind: string, text: string, when?: Predicate, lines?: EventLine[]): Field {
    return { field: 'words', value: { kind, text, ...when ? { when } : {}, ...lines ? { lines } : {} } };
  }
  static arrival(place: string, when: Predicate): Field { return { field: 'arrival', value: { place, when } }; }
  static persona(grades: [string, number][]): Field { return { field: 'persona', value: grades }; }
}
