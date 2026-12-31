import { DeclaredLines } from './declared-lines';
import { KyrText } from './kyr-text';
import { ModuleSource } from './module-source';

// What Kyr reads of a building's record (DR-665): its rooms and the ways between them, by the author's own words for
// them. Whatever else the record has is its drawing's, and is not read here.
interface RecordRoom { id: string; name: string; was: string; use?: string; floor?: number }
interface RecordWay { id: string; name: string; a: string; b?: string; kind: string; state?: string; seen?: string }
export interface BuildingRecord { id: string; kind: string; land: string; rooms: readonly RecordRoom[];
  ways: readonly RecordWay[] }

// A module's source that is no Kyr of its own but a building's record (`"source": ["house.kyr",
// "../../structures/manor.json"]`), read as the places and passages it says: so a building that is drawn and one that
// is walked are one record, and neither has a room or a way the other has not. The module beside it says the rest: it
// declares `house`, the building the rooms are within, and `outside`, where the ways out of the building go, and has
// its people and things in the rooms by the record's words for them.
//   A way found locked, barred or fallen has a thing on it, `<way>_shut`, blocking in the state it is found in, whose
// other state is open: whatever opens it asserts that state, and the way is open to the drawing and the going alike. A
// lock is picked or forced by whoever can; what else opens one is the module's. A hidden way is known by the fact
// `<way>_found`, found by searching the first of its rooms, or taught by the module.
//   Each is handed on as the value its line would be parsed to (ModuleSource), and never as Kyr to be read again.
export class BuildingRecords {
  private static readonly by = { generator: 'building', construct: 'record' };
  static is(path: string): boolean { return path.endsWith('.json'); }
  static kyr(text: string): string {
    const record = JSON.parse(text) as BuildingRecord, floors = new Set(record.rooms.map(r => r.floor ?? 0));
    const many = floors.size > 1;
    return KyrText.module(record.id, record.id, [
      ...many ? [...floors].sort((a, b) => b - a).map(n => ModuleSource.place(this.by,
        { id: this.level(n), name: this.floor(n), kind: 'level', parent: 'house' })) : [],
      ...record.rooms.map(r => this.room(r, record, many ? this.level(r.floor ?? 0) : 'house')),
      ...record.ways.flatMap(w => this.way(w, record))].map(l => DeclaredLines.is(l)
      ? DeclaredLines.padded(l, DeclaredLines.twin(l)) : l));
  }
  private static level(n: number): string { return n < 0 ? `under_${-n}` : `floor_${n}`; }
  private static readonly storeys = ['the ground floor', 'the first floor', 'the second floor', 'the third floor',
    'the fourth floor', 'the fifth floor'];
  private static floor(n: number): string {
    return n === -1 ? 'the cellars' : n < 0 ? `the cellars, ${-n} down` : this.storeys[n] ?? `floor ${n}`;
  }
  // Under a roof, but a garden's; and under the ground, all of what is built there and every floor below the ground's.
  private static room(r: RecordRoom, { land }: BuildingRecord, parent: string): string {
    const under = land === 'under' || (r.floor ?? 0) < 0, open = (r.use ?? r.was) === 'garden';
    const shelter = under ? 'underground' : open ? 'outdoors' : 'indoors';
    return ModuleSource.place(this.by, { id: r.id, name: r.name, kind: 'room', parent, shelter });
  }
  private static way(w: RecordWay, record: BuildingRecord): string[] {
    const { id, name, kind, a, b = 'outside', state } = w, found = `${id}_found`;
    const door = ModuleSource.door(this.by, { id, name, kind, sides: [a, b],
      ...state === 'hidden' ? { hidden: found } : {} });
    return [door, ...!state ? [] : state === 'hidden' ? this.discovered(w, record, found) : this.shut(w, state)];
  }
  private static discovered({ a, b, seen }: RecordWay, { rooms }: BuildingRecord, id: string): string[] {
    const [from, to] = [a, b].map(room => rooms.find(r => r.id === room)?.name ?? 'the open air');
    const text = seen ?? 'There is a way through here that is not meant to be seen.';
    return ModuleSource.discovery(this.by, { id, text: `A hidden way goes between ${from} and ${to}.`,
      found: [{ place: a, text }] });
  }
  private static shut({ id, name }: RecordWay, state: string): string[] {
    const said = name.charAt(0).toUpperCase() + name.slice(1), change = { from: state, to: 'open' };
    // What has fallen in is no door: nobody listens at it, or tries it with a shoulder.
    return ModuleSource.thing(this.by, { id: `${id}_shut`, name, at: id, on: true,
      ...state === 'fallen' ? { kind: 'scenery' } : {},
      states: [{ id: state, flags: ['blocking'], text: `${said} ${this.stands[state]}.` },
        { id: 'open', text: state === 'fallen' ? `${said} is whole again.` : `${said} stands open.` }],
      changes: state !== 'locked' ? [] : [
        { ...change, id: `${id}_pick`, label: `Pick the lock of ${name}`, needs: ['lockwork'] },
        { ...change, id: `${id}_force`, label: `Force ${name}`, needs: ['brawn'] }] });
  }
  private static readonly stands: Record<string, string> = { locked: 'is locked', barred: 'is barred on the other side',
    fallen: 'has fallen in' };
}
