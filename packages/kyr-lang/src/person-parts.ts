import { PersonFields } from './person-fields';

type Field = { field: string; value: unknown };
// A Person's part as a generator says it (OR-8067): its word and what follows the word, from which both the parser's
// own field for it (PersonFields, as PersonParser's actions make it) and its Kyr are made, so the two never differ.
export type PersonPart = ['Role', string] | ['Ancestry' | 'Profession' | 'Background' | 'Calling' | 'Carries' | 'Pronouns'
  | 'Species' | 'Temperament' | 'Manner' | 'Lair' | 'Refuge' | 'Fears' | 'Variant', string] | ['Peaceable']
  | ['Numbers' | 'Level', number] | ['Offers', string, string, number] | ['Sells', string, number, number]
  | ['Buys', string, number];
export class PersonParts {
  // The part as Kyr (`Sells torch for 1 coin from 3.`).
  static kyr(w: PersonPart): string {
    const q = JSON.stringify;
    switch (w[0]) {
      case 'Role': return `Role ${q(w[1])}.`;
      case 'Peaceable': return 'Peaceable.';
      case 'Offers': return `Offers ${w[1]} ${q(w[2])} for ${w[3]} coin.`;
      case 'Sells': return `Sells ${w[1]} for ${w[2]} coin from ${w[3]}.`;
      case 'Buys': return `Buys ${w[1]} for ${w[2]} coin.`;
      default: return `${w[0]} ${w[1]}.`;
    }
  }
  // The part as the parser's field for it.
  static field(w: PersonPart): Field {
    switch (w[0]) {
      case 'Role': return PersonFields.role(w[1]);
      case 'Peaceable': return PersonFields.peaceable();
      case 'Offers': return { field: 'offers', value: { kind: w[1], text: w[2], fee: w[3] } };
      case 'Sells': return { field: 'sells', value: { what: w[1], fee: w[2], stock: w[3] } };
      case 'Buys': return { field: 'buys', value: { what: w[1], fee: w[2] } };
      case 'Ancestry': return PersonFields.race(w[1]);
      case 'Calling': return PersonFields.calling(w[1]);
      case 'Carries': return PersonFields.carries(w[1]);
      case 'Profession': return { field: 'professionId', value: w[1] };
      case 'Background': return { field: 'backgroundId', value: w[1] };
      case 'Pronouns': return PersonFields.pronouns(w[1]);
      case 'Manner': return PersonFields.manner(w[1]);
      case 'Species': return PersonFields.species(w[1]);
      case 'Temperament': return PersonFields.temperament(w[1]);
      case 'Variant': return PersonFields.variant(w[0], w[1]);
      case 'Numbers': return PersonFields.count(w[1]);
      case 'Level': return PersonFields.level(w[1]);
      default: return PersonFields.haunt(w[0], w[1]);
    }
  }
  // Parts as their Kyr, one after another on a line.
  static said(words: readonly PersonPart[]): string { return words.map(w => PersonParts.kyr(w)).join(' '); }
}
