import { FormNames } from './form-names';
import { GraphReach } from './graph-reach';
import { PlaceForms, type FormPlace, type FormWay, type PlaceForm } from './place-forms';
import type { PlaceTraditions } from './place-traditions';

// What an author says of an event: where it was, by a role, a part or a realm; how many ways it reached; and what else
// is its own (PlaceEvents.takes).
export interface EventSaid { at?: string; reach?: number; from?: string; to?: string; part?: PlaceForm; ways?: number }
type Event = (a: PlaceForm, said: EventSaid) => PlaceForm;
interface Known { needs: readonly (keyof EventSaid)[]; may: readonly (keyof EventSaid)[]; event: Event }

// What befalls a place (DR-672): each event takes its form and gives another, so that one may follow another, and the
// graph is drawn from what is left. A room keeps its name through all of it. One that is lost is there still, and
// every way to it must be made (PlaceTemplates.graph); the way in to the whole is never lost.
//   abandoned                 the locks fail
//   burned {at, reach}        what is of wood is lost, and open ground is spared (the traditions' table)
//   drowned {at, reach}       gone about by boat, and what lies beneath is lost
//   fallen {at, reach}        lost, and a crack opens between two rooms beside it
//   turned {from, to}         put to another use: every room called from is now a to
//   held {at}                 every way into a part is walled but one, and that is watched
//   added {at, part}          another place, joined to this by a way from there
//   parted {at}               one room made two, its ways shared between them, and a wall between
//   dug {at, reach}           what was lost or walled is come to again
//   overgrown {ways}          abandoned, its gate shut, and so many other ways in open
export class PlaceEvents {
  private readonly events: Record<string, Known>;
  constructor(private readonly traditions: PlaceTraditions) {
    this.events = {
      abandoned: { needs: [], may: [], event: this.abandoned.bind(this) },
      burned: { needs: ['at'], may: ['reach'], event: this.burned.bind(this) },
      drowned: { needs: ['at'], may: ['reach'], event: this.drowned.bind(this) },
      fallen: { needs: ['at'], may: ['reach'], event: this.fallen.bind(this) },
      turned: { needs: ['from', 'to'], may: [], event: this.turned.bind(this) },
      held: { needs: ['at'], may: [], event: this.held.bind(this) },
      added: { needs: ['at', 'part'], may: [], event: this.added.bind(this) },
      parted: { needs: ['at'], may: [], event: this.parted.bind(this) },
      dug: { needs: ['at'], may: ['reach'], event: this.dug.bind(this) },
      overgrown: { needs: [], may: ['ways'], event: this.overgrown.bind(this) } };
  }
  after(name: string, a: PlaceForm, said: EventSaid): PlaceForm {
    const known = Object.hasOwn(this.events, name) ? this.events[name]! : undefined;
    if (!known) {
      throw new Error(`after() knows no event ${String(name)}: ${Object.keys(this.events).join(', ')}`);
    }
    const { needs, may, event } = known, takes: string[] = [...needs, ...may];
    const odd = Object.keys(said).find(k => !takes.includes(k)), wanted = needs.find(k => !said[k]);
    if (odd) { throw new Error(`${name} takes no ${odd}: ${takes.join(', ') || 'it takes nothing'}`); }
    if (wanted) { throw new Error(`${name} wants ${wanted} said`); }
    for (const n of [said.reach, said.ways].filter(x => x !== undefined)) {
      if (!Number.isInteger(n) || n < 0) { throw new Error(`${name} wants a whole number, not ${String(n)}`); }
    }
    return event(a, said);
  }
  private abandoned(a: PlaceForm): PlaceForm {
    return { ...this.marked(a, this.standing(a.places), 'abandoned'), ...this.each(a, w => w.opens !== 'unlocked' ? w
      : { a: w.a, b: w.b, goes: w.goes, past: 'abandoned' }) };
  }
  private burned(a: PlaceForm, { at, reach = 2 }: EventSaid): PlaceForm {
    const hot = this.about(a, at!, reach).filter(p => !this.traditions.open(p.role));
    const burnt = this.marked(a, hot, 'burned');
    return this.lost(burnt, hot.filter(p => this.traditions.burns(p.role)));
  }
  private drowned(a: PlaceForm, { at, reach = 1 }: EventSaid): PlaceForm {
    const wet = this.about(a, at!, reach), under = new Set(wet.map(p => p.id));
    const depth = wet.reduce((least, p) => Math.min(least, p.depth), Infinity);
    const deeper = this.standing(a.places).filter(p => p.depth > depth && !under.has(p.id));
    const down = new Set([...deeper.map(p => p.id), ...under]);
    const below = GraphReach.near(this.ways(a).filter(w => down.has(w.a) && down.has(w.b)), under);
    const beneath = deeper.filter(p => below.has(p.id));
    const g = this.marked(this.marked(a, wet, 'drowned', { now: 'wet' }), beneath, 'drowned');
    return this.lost({ ...g, ...this.each(g, w => under.has(w.a) && under.has(w.b) && !w.opens
      ? { ...w, goes: 'boat', past: 'drowned' } : w) }, beneath);
  }
  private fallen(a: PlaceForm, { at, reach = 0 }: EventSaid): PlaceForm {
    const down = this.about(a, at!, reach).filter(p => p.id), gone = new Set(down.map(p => p.id));
    if (!down.length) { throw new Error(`fallen at ${at} would lose the way in`); }
    const g = this.lost(this.marked(a, down, 'fallen'), down), crack = this.crack(a, gone);
    return crack ? { ...g, off: [...g.off, { ...crack, goes: 'long', past: 'fallen' }] } : g;
  }
  // Two rooms beside what fell, on one floor, that no way joined.
  private crack(a: PlaceForm, gone: ReadonlySet<string>): Pick<FormWay, 'a' | 'b'> | undefined {
    const ways = this.ways(a), depth = new Map(this.standing(a.places).map(p => [p.id, p.depth]));
    const beside = [...new Set(ways.filter(w => gone.has(w.a) !== gone.has(w.b)).map(w => gone.has(w.a) ? w.b : w.a))]
      .filter(id => id && depth.has(id));
    return beside.flatMap((x, i) => beside.slice(i + 1).map(y => ({ a: x, b: y }))).find(({ a: x, b: y }) =>
      depth.get(x) === depth.get(y) && !ways.some(w => [w.a, w.b].includes(x) && [w.a, w.b].includes(y)));
  }
  private turned(a: PlaceForm, { from, to }: EventSaid): PlaceForm {
    PlaceForms.word('turned', to);
    const rooms = new Set(this.named(a, from!).map(p => p.id));
    return { ...a, places: a.places.map(p => !rooms.has(p.id) ? p
      : { ...p, role: to!, was: p.was ?? p.role, since: [...p.since ?? [], 'turned'] }) };
  }
  private held(a: PlaceForm, { at }: EventSaid): PlaceForm {
    const part = this.standing(FormNames.part(a, at!)), held = part.length ? part : this.named(a, at!);
    const within = new Set(held.map(p => p.id));
    const lost = new Set(a.places.filter(p => p.now === 'lost').map(p => p.id));
    const into = this.ways(a).filter(w => within.has(w.a) !== within.has(w.b) && !lost.has(w.a) && !lost.has(w.b));
    const watched = into.find(w => !w.opens) ?? into[0];
    return { ...this.marked(a, held, 'held'), ...this.each(a, w => !into.includes(w) ? w
      : w === watched ? { ...w, past: 'held' } : { a: w.a, b: w.b, goes: w.goes, opens: 'made', past: 'held' }) };
  }
  private added(a: PlaceForm, { at, part }: EventSaid): PlaceForm {
    if (!Array.isArray(part?.places)) { throw new Error('added wants a part that is a form of a place'); }
    const to = this.one(a, at!), [named] = PlaceForms.called('added', [part!]);
    const since = { ...named!, places: named!.places.map(p => ({ ...p, since: [...p.since ?? [], 'added'] })) };
    return PlaceForms.joined('added', a, to, since);
  }
  private parted(a: PlaceForm, { at }: EventSaid): PlaceForm {
    const room = this.one(a, at!), other = room.id ? `${room.id}.other` : 'other';
    const mine = this.ways(a).filter(w => w.a === room.id || w.b === room.id);
    const theirs = new Set(mine.slice(Math.ceil(mine.length / 2)));
    const g = this.marked(a, [room], 'parted'), half = g.places.find(p => p.id === room.id)!;
    const moved = this.each(a, w => !theirs.has(w) ? w
      : { ...w, a: w.a === room.id ? other : w.a, b: w.b === room.id ? other : w.b });
    return { ...g, places: [...g.places, ...[half].map(({ ports: _ports, ...p }) => ({ ...p, id: other }))],
      run: moved.run,
      off: [...moved.off, { a: room.id, b: other, goes: 'walk', opens: 'made', past: 'parted' }] };
  }
  private dug(a: PlaceForm, { at, reach = 2 }: EventSaid): PlaceForm {
    const near = GraphReach.near(this.ways(a), FormNames.called(a, at!).map(p => p.id), reach);
    const walled = new Set(this.ways(a).filter(w => w.past && w.opens === 'made' && near.has(w.a) && near.has(w.b)));
    const found = new Set(a.places.filter(p => p.now === 'lost' && near.has(p.id)));
    if (!found.size && !walled.size) { throw new Error(`Nothing is lost within ${reach} of ${at}`); }
    const open = a.places.map(({ now, ...p }, i) => found.has(a.places[i]!)
      ? { ...p, since: [...p.since ?? [], 'dug'] } : { ...p, ...now ? { now } : {} });
    return { ...a, places: open,
      ...this.each(a, w => walled.has(w) ? { a: w.a, b: w.b, goes: w.goes, past: 'dug' } : w) };
  }
  private overgrown(a: PlaceForm, { ways: many = 2 }: EventSaid): PlaceForm {
    const g = this.abandoned(a), gate = this.ways(g).find(w => w.a === '');
    if (!gate) { throw new Error(`${a.name} is one place, and has no gate to be overgrown`); }
    const beside = new Set(this.ways(g).filter(w => !w.a).map(w => w.b));
    const ground = this.standing(g.places).filter(p => p.id && !p.depth && !beside.has(p.id));
    const open = ground.filter(p => this.traditions.open(p.role)), from = open.length ? open : ground;
    const each = Math.max(1, Math.floor(from.length / Math.max(1, many)));
    const ins = from.filter((_, i) => i % each === 0).slice(0, many);
    const shut = this.each(g, w => w === gate ? { a: w.a, b: w.b, goes: w.goes, opens: 'made', past: 'overgrown' } : w);
    return { ...this.marked(g, this.standing(g.places), 'overgrown'), run: shut.run,
      off: [...shut.off, ...ins.map(p => ({ a: '', b: p.id, goes: 'long', past: 'overgrown' }))] };
  }

  private ways(a: PlaceForm): FormWay[] { return [...a.run, ...a.off]; }
  private each(a: PlaceForm, to: (w: FormWay) => FormWay): Pick<PlaceForm, 'run' | 'off'> {
    return { run: a.run.map(to), off: a.off.map(to) };
  }
  private standing(rooms: readonly FormPlace[]): FormPlace[] { return rooms.filter(p => p.now !== 'lost'); }
  // Those of a name that stand.
  private named(a: PlaceForm, name: string): FormPlace[] {
    const all = this.standing(FormNames.called(a, name));
    if (!all.length) { throw new Error(`Every ${name} is lost already`); }
    return all;
  }
  private marked(a: PlaceForm, rooms: readonly FormPlace[], event: string, also: Partial<FormPlace> = {}): PlaceForm {
    const ids = new Set(rooms.map(p => p.id));
    return { ...a, places: a.places.map(p => ids.has(p.id) ? { ...p, since: [...p.since ?? [], event], ...also } : p) };
  }
  private lost(a: PlaceForm, rooms: readonly FormPlace[]): PlaceForm {
    const ids = new Set(rooms.map(p => p.id).filter(id => id));
    return { ...a, places: a.places.map(p => ids.has(p.id) ? { ...p, now: 'lost' as const } : p) };
  }
  // The rooms that stand within so many ways of what an author names, by ways that are open or can be opened.
  private about(a: PlaceForm, name: string, reach: number): FormPlace[] {
    const standing = this.standing(a.places), here = new Set(standing.map(p => p.id));
    const near = GraphReach.near(this.ways(a).filter(w => here.has(w.a) && here.has(w.b)),
      this.named(a, name).map(p => p.id), reach);
    return standing.filter(p => near.has(p.id));
  }
  private one(a: PlaceForm, name: string): FormPlace {
    const all = this.named(a, name);
    if (all.length > 1) { throw new Error(`${name} may be any of ${PlaceForms.told(a, all)}`); }
    return all[0]!;
  }
}
