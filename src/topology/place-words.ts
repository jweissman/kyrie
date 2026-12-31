import type { DeemFunc } from 'deem';
import { FormNames } from './form-names';
import { PlaceEvents, type EventSaid } from './place-events';
import { PlaceForms, type FormPlace, type Maybe, type PlaceForm } from './place-forms';
import type { Access } from './place-graph';
import { PlaceRealms } from './place-realms';
import { PlaceTraditions } from './place-traditions';

// The words by which great places are written from lesser ones (OR-13990; DR-670 to DR-672), each a function of Deem's
// expressions beside PlaceForms':
//   realm(name, access, a)                 these places are one, and for these people: PlaceRealms.access
//   port(name, where, a)                   others may join it here, where being a role or where it stands
//   join(going, x, y, a, door, key)        one more way, from one part's port to another's: 'hall.serve', by the part's
//                                          name and the port's, so that nobody outside a part need know its rooms
//   built(tradition, a, heart)             refused where a room goes without what the tradition says it must have; the
//                                          heart, by its role or where it stands, being the room the rest is for
//   after(event, a, {at, reach, …})        the same place when this has befallen it (PlaceEvents)
// A name that is not one is refused, with those there are.
export class PlaceWords {
  readonly functions: Record<string, DeemFunc>;
  private readonly events: PlaceEvents;
  constructor(private readonly traditions = new PlaceTraditions()) {
    this.events = new PlaceEvents(traditions);
    const words = { realm: this.realm, port: this.port, join: this.join, built: this.built, after: this.after };
    this.functions = Object.fromEntries(Object.entries(words).map(([name, word]) =>
      [name, word.bind(this) as unknown as DeemFunc]));
  }
  realm(name: string, access: Access, a: Maybe): Maybe {
    PlaceForms.word('realm', name);
    const all = PlaceRealms.access, shut = all.indexOf(access);
    if (shut < 0) { throw new Error(`realm() knows no access ${String(access)}: ${all.join(', ')}`); }
    const within = (a?.places ?? []).flatMap(p => p.realms ?? []).find(r => all.indexOf(r.access) < shut);
    if (within) { throw new Error(`${name} is ${access}, and has ${within.id || a!.name} in it, which is ${within.access}`); }
    return a && PlaceForms.at(name, { ...a,
      places: a.places.map(p => ({ ...p, realms: [{ id: '', access }, ...p.realms ?? []] })) });
  }
  port(name: string, where: string, a: Maybe): Maybe {
    PlaceForms.word('port', name);
    if (!a) { return a; }
    const at = PlaceForms.standing('port', a, where);
    return PlaceForms.kin(a, { ...a,
      places: a.places.map(p => p.id === at ? { ...p, ports: [...p.ports ?? [], name] } : p) });
  }
  join(going: string, ...[from, to, a, door, key]: [string, string, Maybe, string?, string?]): Maybe {
    return a && PlaceForms.kin(a, { ...a, off: [...a.off, { a: this.ported(a, from), b: this.ported(a, to),
      goes: going, ...door ? PlaceForms.door('join', door, key) : {} }] });
  }
  // The place that has a port, by the name of a part it is in.
  private ported(a: PlaceForm, name: string): string {
    const [part, port, more] = String(name).split('.');
    if (!port || more) { throw new Error(`join() wants a part and its port, 'hall.serve', not ${String(name)}`); }
    const all = a.places.filter(p => p.ports), of = all.filter(p =>
      p.ports!.includes(port) && FormNames.parts(a, p).includes(part!));
    if (of.length === 1) { return of[0]!.id; }
    throw new Error(of.length ? `join() has ${of.length} ports it may mean by ${name}: ${this.told(a, of)}`
      : `join() finds no ${name}: the ports there are, by the parts they are in, are ${this.told(a, all)}`);
  }
  private told(a: PlaceForm, ported: readonly FormPlace[]): string {
    return ported.flatMap(p => p.ports!.map(q => `${FormNames.parts(a, p).join(' ')}.${q}`)).join(', ') || 'none';
  }
  // Those of a part built in another tradition, or before something befell it, were held to their own.
  built(tradition: string, a: Maybe, heart?: string): Maybe {
    const { names } = this.traditions;
    if (!names.includes(tradition)) {
      throw new Error(`built() knows no tradition ${String(tradition)}: ${names.join(', ') || 'there are none'}`);
    }
    if (!a) { return a; }
    const middle = heart && FormNames.one(a, heart).id;
    const theirs = new Set(a.places.filter(p => !p.tradition).map(p => p.id));
    const places = a.places.map(p => theirs.has(p.id)
      ? { ...p, tradition, ...p.id === middle ? { heart: true as const } : {} } : p);
    const missing = this.traditions.missing({ entry: '', places, ways: [...a.run, ...a.off] })
      .filter(w => theirs.has(w.by));
    if (missing.length) {
      throw new Error(missing.map(w => `${PlaceForms.id(w.by, a.name)} (${w.role}) ${PlaceTraditions.said(w)}`)
        .join('; '));
    }
    return PlaceForms.kin(a, { ...a, places });
  }
  after(event: string, a: Maybe, said: EventSaid = {}): Maybe {
    return a && PlaceForms.kin(a, this.events.after(event, a, said));
  }
}
