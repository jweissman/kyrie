import { describe, expect, it } from 'bun:test';
import { EngineOwned, KyrInterpreter, Reads, Spreading, World, type Call, type Change } from 'kyr-lang';

// What is let loose goes along its ways, weaker by each and less through what is shut, and dies away (OR-13580): the
// construct alone, on the language's own prelude, with no rule of Kyrie's. Five rooms in a row (a to e), a door that
// can be shut between b and c, and a long road from a.
const row = `Module m "Five rooms" {
  Kind element. Kind passage. Kind thing.
  Place a "a" is room. Place b "b" is room. Place c "c" is room. Place d "d" is room. Place e "e" is room.
  Place town "the town" is room.
  Company party "You" of 1 at c.
  Entity ab: passage "ab". Entity bc: passage "bc". Entity cd: passage "cd". Entity de: passage "de".
  Entity road: passage "the road". Entity hob: thing "a hob".
  Entity boom: element "a boom". Entity hum: element "a hum". Entity smoke: element "smoke".
  Entity beam: thing "a beam". Relation on(thing, passage).
  Relation connects(passage, place, place). Relation closed(passage). Measure travelTime(passage).
  Relation gives(entity, element). Relation exposedTo(place, element). Measure watch(clock).
  Measure goesFar(element). Measure givesFrom(entity, element). Measure givesUntil(entity, element).
  Measure strongAt(entity, element, place).
  Kind clock. Entity clock: clock "the clock".
  Query barred(w: passage) means closed(w).
  Initially Assert connects(ab, a, b). Initially Assert connects(ab, b, a). Initially Assert connects(bc, b, c).
  Initially Assert connects(bc, c, b). Initially Assert connects(cd, c, d). Initially Assert connects(cd, d, c).
  Initially Assert connects(de, d, e). Initially Assert connects(road, a, town). Initially Set travelTime(road) to 4.
  Initially Set goesFar(boom) to 4. Initially Set goesFar(smoke) to 3. Initially Assert at(hob, a).
  Goal false.
}`;
class Row {
  static call(text: string): Call {
    const [, name, args] = /^(\w+)\((.*)\)$/.exec(text)!;
    return { kind: 'call', name: name!, args: args!.split(', ') };
  }
  static world(...facts: string[]): World {
    const checked = KyrInterpreter.check(row);
    if ('error' in checked) { throw new Error(checked.error); }
    return this.with(KyrInterpreter.start(checked.module).world, ...facts);
  }
  static with(world: World, ...facts: string[]): World {
    return world.apply(facts.map((f): Change => {
      const [text, value] = f.split(' = ');
      return value ? { kind: 'set', call: this.call(text!), value: { kind: 'number', value: Number(value) } }
        : f.startsWith('-') ? { kind: 'retract', call: this.call(f.slice(1)) } : { kind: 'assert', call: this.call(f) };
    }));
  }
  // How many places are looked out from to say how strong something is in the town.
  static looked(world: World, of: string): number {
    const was = Spreading.looked; this.strong(world, of, ['town']); return Spreading.looked - was;
  }
  static strong(world: World, of: string, places = ['a', 'b', 'c', 'd', 'e']): number[] {
    return places.map(p => world.number(this.call(`strongAt(${of}, ${p})`)));
  }
}
describe('what is let loose', () => {
  it('is weaker by each way it goes, from wherever it was let loose', () => {
    const w = Row.world('exposedTo(a, boom)', 'exposedTo(c, boom)');
    expect([Row.strong(w, 'a, boom'), Row.strong(w, 'c, boom')]).toEqual([[4, 3, 2, 1, 0], [2, 3, 4, 3, 2]]);
  });
  it('goes less through what is shut, as a way that counts two', () => {
    expect(Row.strong(Row.world('exposedTo(a, boom)', 'closed(bc)'), 'a, boom')).toEqual([4, 3, 1, 0, 0]);
  });
  it('comes from who gives it off, where they are now, and to the next place where no more is said of it', () => {
    const w = Row.world('gives(hob, hum)');
    expect(Row.strong(w, 'hob, hum')).toEqual([2, 1, 0, 0, 0]);
    expect(Row.strong(Row.with(w, '-at(hob, a)', 'at(hob, d)'), 'hob, hum')).toEqual([0, 0, 1, 2, 1]);
    expect(Row.strong(Row.with(w, '-at(hob, a)'), 'hob, hum')).toEqual([0, 0, 0, 0, 0]);
  });
  it('comes from what is on a way at both its ends alike', () => {
    expect(Row.strong(Row.world('gives(beam, smoke)', 'on(beam, cd)'), 'beam, smoke')).toEqual([1, 2, 3, 3, 2]);
  });
  // The fifth room is under a drop from the fourth: nobody goes up it, and what is under it is heard at its head.
  it('goes by no way that takes longer than half an hour, and up a drop as well as down it', () => {
    const w = Row.world('exposedTo(a, boom)', 'exposedTo(e, boom)');
    expect([Row.strong(w, 'a, boom', ['town']), Row.strong(w, 'e, boom')]).toEqual([[0], [0, 1, 2, 3, 4]]);
  });
  it('creeps a way a watch where it is said since when, and thins and is gone when it is spent', () => {
    let w = Row.world('gives(hob, smoke)', 'givesFrom(hob, smoke) = 11', 'givesUntil(hob, smoke) = 16');
    const seen = [10, 11, 12, 13, 14, 15, 16].map(n => Row.strong(w = Row.with(w, `watch(clock) = ${n}`), 'hob, smoke').join(''));
    expect(seen).toEqual(['30000', '32000', '32100', '32100', '21000', '10000', '00000']);
  });
  // Nothing of where it has come is kept, so there is nothing to come out otherwise: the same facts, the same answer.
  it('is read the same again from the same facts, whatever was read before', () => {
    const w = Row.world('gives(hob, smoke)', 'exposedTo(c, boom)'), read = Row.strong(w, 'hob, smoke');
    const again = new World(w.module, w.snapshot);
    expect(Row.strong(again, 'c, boom')).toEqual(Row.strong(w, 'c, boom'));
    expect([Row.strong(again, 'hob, smoke'), Object.keys(again.snapshot)]).toEqual([read, Object.keys(w.snapshot)]);
  });
  it('costs nothing where nothing is loose, and no more than the places it reaches where something is', () => {
    expect([Row.looked(Row.world(), 'hob, hum'), Row.looked(Row.world('gives(hob, hum)'), 'hob, smoke')]).toEqual([0, 0]);
    expect(Row.looked(Row.world('gives(hob, hum)'), 'hob, hum')).toBe(1);
    expect(Row.looked(Row.world('exposedTo(a, boom)'), 'a, boom')).toBe(3);
  });
  it('turns on who gives it off, the ways and what shuts them, and is nobody\'s to write', () => {
    const module = Row.world().module;
    expect(Reads.names(module, [Row.call('strongAt(hob, smoke, a)')])).toEqual(['at', 'barred', 'closed', 'connects',
      'exposedTo', 'gives', 'givesFrom', 'givesUntil', 'goesFar', 'on', 'strongAt', 'travelTime', 'watch']);
    expect(EngineOwned.rules.has('strongAt') && EngineOwned.actions.has('strongAt') && EngineOwned.initial.has('strongAt'))
      .toBe(true);
  });
});
