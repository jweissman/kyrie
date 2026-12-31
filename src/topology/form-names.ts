import { PlaceForms, type FormPlace, type PlaceForm } from './place-forms';

// What an author calls the places of a form by, where they stand in other parts: a port's part (PlaceWords), and where
// something befell it (PlaceEvents).
export class FormNames {
  // Every part and realm a place is in, by its name.
  static parts(a: PlaceForm, { id, realms }: FormPlace): string[] {
    return [...new Set([id, ...(realms ?? []).map(r => r.id)].flatMap(at => (at || a.name).split('.')))];
  }
  // The places a name means: those of that role, or that stand by it; or else all of the part or the realm it is.
  static called(a: PlaceForm, name: string): FormPlace[] {
    const rooms = a.places.filter(p => p.role === name || (p.id || a.name).split('.').at(-1) === name
      || PlaceForms.id(p.id, a.name) === name);
    const all = rooms.length ? rooms : this.part(a, name);
    if (all.length) { return all; }
    throw new Error(`Nothing in ${a.name} is called ${name}: ${[...new Set(a.places.map(p => p.role))].join(', ')}`);
  }
  static part(a: PlaceForm, name: string): FormPlace[] {
    return a.places.filter(p => this.parts(a, p).includes(name));
  }
  static one(a: PlaceForm, name: string, among = this.called(a, name)): FormPlace {
    if (among.length > 1) { throw new Error(`${name} may be any of ${PlaceForms.told(a, among)}`); }
    return among[0]!;
  }
}
