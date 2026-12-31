import type { DeemFunc } from 'deem';
import type { GraphPlace, RoomSize } from './place-graph';

// A way of a form: from one of its places to another, and how it goes, by name (PlaceForms.goings).
export interface FormWay {
  a: string; b: string; goes: string; opens?: 'found' | 'made' | 'unlocked';
  // The role of the place where what unlocks it is had; or outside.
  key?: string;
  // It goes back to where the form was come in by (back).
  back?: true;
  // What has befallen it (PlaceEvents).
  past?: string;
}
// A place of a form. What is said of it stays with it wherever the form is put, so that realms, ports and what has
// befallen it are kept here and not beside: whichever form is made of this one, the place takes them with it.
export interface FormPlace extends Omit<GraphPlace, 'part'> {
  role: string;
  // The names others may join it by (PlaceWords).
  ports?: string[];
}
// What an author says must hold of a form, however it is drawn, and which places it is said of (PlaceChecks).
export interface FormVow { says: 'past' | 'kept' | 'rooms'; role?: string; but?: string; least?: number; most?: number;
  out: string; places: string[] }
// The shape of a place as a value a template computes: its places, called from where the form is come in by (which is
// '' to the form itself), the ways between them, and the place it goes on from. Every form has those two ends, so that
// any of them can stand where one place could (OR-13782). It is plain data, as whatever Deem copies must be.
export interface PlaceForm {
  // What it is called where it stands in another; given, where its author named it (at).
  name: string; given?: true;
  out: string; places: FormPlace[];
  // The short way through it, and the ways off that; how what joins it to the next goes, where not at a walk; and the
  // gate it is gone on from by, whatever comes next.
  run: FormWay[]; off: FormWay[]; enter?: string; leave?: string; gate?: Door;
  vows: FormVow[];
}
type Door = Pick<FormWay, 'goes' | 'opens' | 'key'>;
export type Maybe = PlaceForm | null | undefined;
// A form as it stands in another, its places called as they are there, and which of them it is come in by.
type Laid = PlaceForm & { in: string };
// How a way goes: its kind as a passage's, its minutes, and whether it goes one way alone.
export interface Going { kind: string; minutes: number; oneWay?: true }

// The forms a place is made of, given to Deem's expressions beside the rules' own (PlaceTemplates):
//   place(role, size)            one place: a closet, a room, a great one or a vast one, where it matters which
//   path(a, b, …)                one after another
//   split(a, [x, y, …], b)       parted and met again, a way round; nihil among them is the straight way
//   hub(middle, x, y, …)         arms gone out to and come back from
//   behind(door, a, b, key)      b shut off from a: hidden, barred (opened by work), or locked, its key at a role
//   down(going, a, b, …)         floor over floor, each further down
//   up(going, a, b, …)           floor over floor, each further up
//   back(going, a)               from its end to its beginning: one way (a chute), or opened from its end alone
//   gate(going, a, door, key)    how it is gone on from, whatever comes next: a door as behind's, or none
//   way(going, x, y, a, door, key)  one more way between two of its places, each by its role or by where it stands
//   by(going, a)                 what is come to and gone along otherwise than at a walk
//   at(name, a)                  called by where it stands
//   past(role, a)                nobody goes on from it but by that role's place, or by a way hidden or gone one way
//   kept(role, a, but)           there is a place of that role in it, come to without going further down, nor by but's
//   rooms(least, most, a, but)   how many places it has, those of the role but left out
// and those of PlaceWords: realm, port, join, built and after.
// A place's id is where it stands in the whole (floor2.court.left; in the graph floor2_court_left, a name as Kyr has
// them): each thing in a form by its author's name for it
// (at), by its role, or by which side, arm or floor it is; never by what was drawn beside it, so that a row put in a
// table calls nothing else by another name (DR-013). One that is nihil is left out. A key is the role of the place
// where it is had, the nearest there is; or outside, for one had elsewhere than in what is drawn.
export class PlaceForms {
  static readonly goings: Record<string, Going> = {
    walk: { kind: 'tunnel', minutes: 2 }, long: { kind: 'crawl', minutes: 6 },
    chute: { kind: 'crawl', minutes: 1, oneWay: true }, drop: { kind: 'shaft', minutes: 1, oneWay: true },
    stairs: { kind: 'stair', minutes: 5 }, ladder: { kind: 'ladder', minutes: 5 }, shaft: { kind: 'shaft', minutes: 5 },
    rope: { kind: 'shaft', minutes: 5 }, boat: { kind: 'ferry', minutes: 6 } };
  static readonly doors: Record<string, FormWay['opens']> = { hidden: 'found', barred: 'made', locked: 'unlocked' };
  static readonly sizes: readonly RoomSize[] = ['closet', 'room', 'great', 'vast'];
  // The key of a door that is opened by what is had elsewhere than in what is drawn.
  static readonly outside = 'outside';
  // What was made by these since it was last copied: a form that another template drew is a copy, and in a path wants a
  // name, since what is drawn there is called one thing or another.
  private static readonly fresh = new WeakSet<object>();
  static readonly functions: Record<string, DeemFunc> = this.table();
  private static table(): Record<string, DeemFunc> {
    const forms = { place: this.place, path: this.path, split: this.split, hub: this.hub, behind: this.behind,
      down: this.down, up: this.up, back: this.back, gate: this.gate, way: this.way, by: this.by, at: this.at,
      past: this.past, kept: this.kept, rooms: this.rooms };
    return Object.fromEntries(Object.entries(forms).map(([name, form]) =>
      [name, form.bind(this) as unknown as DeemFunc]));
  }
  static place(role: string, size?: RoomSize): PlaceForm {
    this.word('place', role);
    if (size && !this.sizes.includes(size)) {
      throw new Error(`place() knows no size ${String(size)}: ${this.sizes.join(', ')}`);
    }
    const one: PlaceForm = { name: role, out: '', places: [{ id: '', role, depth: 0, ...size ? { size } : {} }], run: [], off: [], vows: [] };
    this.fresh.add(one);
    return one;
  }
  static path(...parts: Maybe[]): PlaceForm {
    const laid = this.laid(this.called('path', this.there(parts)));
    return this.whole('path', laid, { run: this.along(laid, (a, b) => this.on(a, b, b.enter ?? a.leave)),
      off: laid.flatMap(p => p.off) });
  }
  static split(from: Maybe, sides: Maybe[], to: Maybe): PlaceForm {
    if (!Array.isArray(sides)) { throw new Error('split() wants its sides in a list: split(a, [x, y], b)'); }
    const [a, b] = this.called('split', [from, to]);
    const named = this.slots(sides, sides.length === 2 ? ['left', 'right'] : [], 'side');
    const parts = this.laid([a!, ...named.filter(x => !!x), b!]), first = parts[0]!, last = parts.at(-1)!;
    const between = parts.slice(1, -1), ways = named.map(side => this.side(first, side ? between.shift() : null, last));
    const [run, ...round] = ways;
    return this.whole('split', parts, { run: [...first.run, ...run?.run ?? [], ...last.run],
      off: [...first.off, ...run?.off ?? [], ...round.flatMap(w => [...w.run, ...w.off]), ...last.off] });
  }
  private static side(a: Laid, x: Laid | null | undefined, b: Laid): Pick<PlaceForm, 'run' | 'off'> {
    return x ? { run: [this.on(a, x, x.enter ?? a.leave), ...x.run, this.on(x, b, x.leave ?? b.enter)], off: x.off }
      : { run: [this.on(a, b, a.leave ?? b.enter)], off: [] };
  }
  static hub(middle: Maybe, ...arms: (Maybe | Maybe[])[]): PlaceForm {
    const [m] = this.called('hub', [middle]), there = this.slots(arms.flat(), [], 'arm').filter(x => !!x);
    const [at, ...out] = this.laid([m!, ...there]);
    return this.aside('hub', at!, out, arm => this.off(at!, arm));
  }
  static behind(door: string, a: Maybe, b: Maybe, key?: string): PlaceForm {
    const shutBy = this.door('behind', door, key);
    const [at, shut] = this.laid(this.called('behind', b ? [a, b] : [a]));
    return this.aside('behind', at!, shut ? [shut] : [], x => ({ ...this.off(at!, x), ...shutBy }));
  }
  static down(going: string, ...floors: (Maybe | Maybe[])[]): PlaceForm {
    return this.stack('down', going, floors.flat(), 1);
  }
  static up(going: string, ...floors: (Maybe | Maybe[])[]): PlaceForm {
    return this.stack('up', going, floors.flat(), -1);
  }
  private static stack(form: string, going: string, floors: Maybe[], step: 1 | -1): PlaceForm {
    let depth = 0;
    const laid = this.laid(this.slots(this.there(floors), [], 'floor') as PlaceForm[]).map(f => {
      const at = depth, places = f.places.map(p => ({ ...p, depth: p.depth + at }));
      depth = places.find(p => p.id === f.out)!.depth + step;
      return { ...f, places };
    });
    return this.whole(form, laid, { run: this.along(laid, (a, b) => this.on(a, b, going)),
      off: laid.flatMap(p => p.off) });
  }
  static back(going: string, a: Maybe): Maybe {
    if (a && !a.out) { throw new Error(`back() wants a beginning and an end, and ${a.name} is both`); }
    return a && this.kin(a, { ...a, off: [...a.off, { a: a.out, b: '', goes: going, back: true }] });
  }
  static gate(going: string, a: Maybe, door?: string, key?: string): Maybe {
    return a && this.kin(a, { ...a, gate: { goes: going, ...door ? this.door('gate', door, key) : {} } });
  }
  static way(going: string, ...[from, to, a, door, key]: [string, string, Maybe, string?, string?]): Maybe {
    return a && this.kin(a, { ...a, off: [...a.off, { a: this.standing('way', a, from), b: this.standing('way', a, to),
      goes: going, ...door ? this.door('way', door, key) : {} }] });
  }
  static by(going: string, a: Maybe): Maybe {
    return a && this.kin(a, { ...a, enter: a.enter ?? going, leave: a.leave ?? going, run: this.going(a.run, going),
      off: this.going(a.off, going) });
  }
  static at(name: string, a: Maybe): Maybe {
    this.word('at', name);
    return a && { ...a, name, given: true };
  }
  static past(role: string, a: Maybe): Maybe { return this.vowed(a, { says: 'past', role }); }
  static kept(role: string, a: Maybe, but?: string): Maybe {
    return this.vowed(a, { says: 'kept', role, ...but ? { but } : {} });
  }
  static rooms(least: number, most: number, a: Maybe, but?: string): Maybe {
    return this.vowed(a, { says: 'rooms', least, most, ...but ? { but } : {} });
  }
  // A form as Deem hands one back, refused where it is something else.
  static read(value: unknown, of: string): PlaceForm {
    const form = value as Partial<PlaceForm> | undefined;
    if (!form || !Array.isArray(form.places) || !Array.isArray(form.run)) {
      throw new Error(`${of} draws no form of a place`);
    }
    return form as PlaceForm;
  }

  // A place's id as the graph and its author have it.
  static id(id: string, entry: string): string { return id ? id.replaceAll('.', '_') : entry; }
  static word(form: string, name: unknown): void {
    if (typeof name !== 'string' || !/^[a-z][a-z0-9_]*$/.test(name)) {
      throw new Error(`${form}() wants one word in small letters, not ${String(name)}`);
    }
  }
  private static going(ways: FormWay[], going: string): FormWay[] {
    return ways.map(w => w.goes === 'walk' ? { ...w, goes: going } : w);
  }
  // A form made of one other is as fresh as that was.
  static kin(a: PlaceForm, form: PlaceForm): PlaceForm {
    if (this.fresh.has(a)) { this.fresh.add(form); }
    return form;
  }
  private static vowed(a: Maybe, vow: Omit<FormVow, 'out' | 'places'>): Maybe {
    return a && this.kin(a, { ...a, vows: [...a.vows, { ...vow, out: a.out, places: a.places.map(p => p.id) }] });
  }
  private static there(parts: Maybe[]): PlaceForm[] {
    const there = parts.filter(p => !!p);
    if (!there.length) { throw new Error('A form of no places at all'); }
    return there;
  }
  // The parts of a form whose names their author must know: each fresh, called by its role, or named (at).
  static called(form: string, parts: Maybe[]): PlaceForm[] {
    return parts.map(part => {
      if (!part) { throw new Error(`${form}() wants a place at each end`); }
      if (!part.given && !this.fresh.has(part)) {
        throw new Error(`${form}() has a part another template drew (${part.name}, this time):`
          + ' name where it stands, at(\'…\', it)');
      }
      return part;
    });
  }
  // The parts of a list, each called by which of them it is where its author has not named it.
  private static slots(parts: Maybe[], names: readonly string[], each: string): Maybe[] {
    return parts.map((p, i) => p && (p.given ? p
      : { ...p, name: names[i] ?? `${each}${i + 1}`, given: true as const }));
  }
  // The parts of a form with their places called as they are in it: the first's own way in is the form's, and its other
  // places keep their names, under its own where it was given one; every other part's stand under its name.
  private static laid(parts: PlaceForm[]): Laid[] { return parts.map((p, n) => this.under(p, !n)); }
  private static under(p: PlaceForm, first: boolean): Laid {
    const { name } = p, bare = first && !p.given;
    return { ...p, in: this.within(name, first, bare, ''), out: this.within(name, first, bare, p.out),
      places: p.places.map(x => ({ ...x, id: this.within(name, first, bare, x.id),
        ...x.realms ? { realms: x.realms.map(r => ({ ...r, id: this.realm(name, bare, r.id) })) } : {} })),
      run: this.moved(p.run, name, first, bare), off: this.moved(p.off, name, first, bare),
      vows: p.vows.map(v => ({ ...v, out: this.within(name, first, bare, v.out),
        places: v.places.map(x => this.within(name, first, bare, x)) })) };
  }
  private static within(name: string, first: boolean, bare: boolean, id: string): string {
    if (!id) { return first ? '' : name; }
    return bare ? id : `${name}.${id}`;
  }
  // A realm is called by the part it is, though that be the first, whose way in is the whole's.
  private static realm(name: string, bare: boolean, id: string): string {
    return bare ? id : id ? `${name}.${id}` : name;
  }
  private static moved(ways: FormWay[], name: string, first: boolean, bare: boolean): FormWay[] {
    return ways.map(w => ({ ...w, a: this.within(name, first, bare, w.a), b: this.within(name, first, bare, w.b) }));
  }
  // The way on from one to the next, by the first's gate where it has one.
  private static on(a: Laid, b: Laid, goes = 'walk'): FormWay { return { a: a.out, b: b.in, goes, ...a.gate }; }
  // The way off one to what is aside from it, which its gate does not shut.
  private static off(a: Laid, b: Laid): FormWay { return { a: a.out, b: b.in, goes: b.enter ?? 'walk' }; }
  // A door by its name, with the role of the place its key is at where it is locked.
  static door(form: string, door: string, key?: string): Pick<FormWay, 'opens' | 'key'> {
    const opens = this.doors[door];
    if (!opens) { throw new Error(`${form}() knows no door ${String(door)}: ${Object.keys(this.doors).join(', ')}`); }
    if (key && opens !== 'unlocked') {
      throw new Error(`${form}() has a key to a ${door} door, and only a locked one has`);
    }
    if (!key && opens === 'unlocked') {
      throw new Error(`${form}() has a locked door, and wants the role of the place its key is at, or outside`);
    }
    return { opens, ...key ? { key } : {} };
  }
  // One of a form's places, by where it stands in it or by its role.
  static standing(word: string, a: PlaceForm, name: string): string {
    const found = a.places.filter(p => this.id(p.id, a.name) === name);
    const of = found.length ? found : a.places.filter(p => p.role === name), said = this.told(a, of);
    if (of.length === 1) { return of[0]!.id; }
    throw new Error(of.length ? `${word}() has ${of.length} places it may mean by ${name}: ${said}`
      : `${word}() finds no ${name} in ${this.told(a, a.places)}`);
  }
  static told(a: PlaceForm, places: PlaceForm['places']): string {
    return places.map(p => this.id(p.id, a.name)).join(', ');
  }
  private static along(parts: Laid[], way: (a: Laid, b: Laid) => FormWay): FormWay[] {
    return parts.flatMap((p, i) => [...i ? [way(parts[i - 1]!, p)] : [], ...p.run]);
  }
  // A form gone on from where it was before the others were gone to.
  private static aside(form: string, at: Laid, others: Laid[], way: (to: Laid) => FormWay): PlaceForm {
    const off = [...at.off, ...others.flatMap(x => [way(x), ...x.run, ...x.off])];
    return this.whole(form, [at, ...others], { run: at.run, off }, at);
  }
  // One more part, come to from one of a form's places, on that place's floor and in its realms (PlaceEvents).
  static joined(form: string, a: PlaceForm, to: FormPlace, part: PlaceForm): PlaceForm {
    const { given, ...bare } = a, realms = to.realms ?? [];
    const [at, more] = this.laid([bare, part]) as [Laid, Laid];
    const added: Laid = { ...more, places: more.places.map(p => ({ ...p, depth: p.depth + to.depth,
      ...realms.length ? { realms: [...realms, ...p.realms ?? []] } : {} })) };
    const made = this.aside(form, at, [added], x => ({ ...this.off(at, x), a: to.id }));
    return given ? { ...made, given } : made;
  }
  private static whole(form: string, parts: Laid[], ways: Pick<PlaceForm, 'run' | 'off'>, end = parts.at(-1)!):
  PlaceForm {
    const { name } = parts[0]!, places = parts.flatMap(p => p.places), seen = new Set<string>();
    for (const id of places.map(p => this.id(p.id, name))) {
      if (seen.size === seen.add(id).size) {
        throw new Error(`${form}() has two places called ${id}: name one by where it stands, at('…', it)`);
      }
    }
    const made: PlaceForm = { name, out: end.out, places, ...ways, vows: parts.flatMap(p => p.vows),
      ...parts[0]!.enter ? { enter: parts[0]!.enter } : {}, ...end.leave ? { leave: end.leave } : {},
      ...end.gate ? { gate: end.gate } : {} };
    this.fresh.add(made);
    return made;
  }
}
