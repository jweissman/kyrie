import { afterEach, describe, expect, it } from 'bun:test';
// The campaign's tick first: Kyr's entry, loaded first, meets the language's inner cycle half-made (OR-542).
import '../../src/campaign/campaign-tick';
import { ModuleParser, ModuleWriter, ObservationText, World, WorldMemo, WorldReads, type Change } from 'kyr-lang';
import { KeptParts } from '../../src/presentation/kept-parts';

// A part of the page is kept by the names it asks of things, not by what naming them read (OR-1362, AskedEntities):
// who someone is now turns on their roles, which read where everyone is (and in Ombra the hour), and a part that read
// the names through those reads had been worked out again every hour of a wait though no name it gave had changed.
// Here the hen is "the hen in the yard" while she is there: a part that names only the tower is kept as she walks in;
// one that names her is worked out again, and gives her new name; a part kept inside another asks its names again of
// the other's, so the outer one is worked out again too; and a reading kept once a world (WorldMemo) is the same.
const call = ModuleWriter.call;
const move = (who: string, to: string): Change => ({ kind: 'assert', call: call('at', who, to) });
const yard = ModuleParser.parse(`Module n "N" { Kind thing. Kind place.
  Relation at(thing, place) exclusive. Relation company(thing).
  Entity party: thing "you". Entity hen: thing "the hen". Entity keeper: thing "the keeper".
  Entity tower: thing "the tower". Entity yard: place "the yard". Entity lane: place "the lane".
  Initially Assert company(party). Initially Assert at(party, lane). Initially Assert at(hen, lane).
  Initially Assert at(keeper, lane). Goal false. }`);
yard.entities.find(e => e.id === 'hen')!.roles = [{ name: 'the hen in the yard', when: ModuleParser.predicate('at(hen, yard)') }];
const named = (w: World, id: string) => ObservationText.presented(w).get(id)!.name;
let worked = 0;
const part = (w: World, key: string, id: string) => KeptParts.of(w, key, '', () => { worked++; return named(w, id); });
afterEach(() => { worked = 0; KeptParts.keeping = true; });

describe('a part of the page, kept by the names it asks', () => {
  it('is kept while the names it asked are as they were, whatever naming them read', () => {
    const w = new World(yard).apply(yard.initial);
    expect(part(w, 'tower', 'tower')).toBe('the tower');
    // What naming read is written (the hen walks into the yard): the tower is still the tower.
    const there = w.apply([move('hen', 'yard')]);
    expect(named(there, 'hen')).toBe('the hen in the yard');
    expect(part(there, 'tower', 'tower')).toBe('the tower');
    expect(worked).toBe(1);
  });
  it('is worked out again where a name it asked has changed', () => {
    const w = new World(yard).apply(yard.initial);
    expect(part(w, 'hen', 'hen')).toBe('the hen');
    expect(part(w.apply([move('keeper', 'yard')]), 'hen', 'hen')).toBe('the hen');
    expect(worked).toBe(1);
    expect(part(w.apply([move('hen', 'yard')]), 'hen', 'hen')).toBe('the hen in the yard');
    expect(worked).toBe(2);
  });
  it('is held without asking each name again, the names presented the very ones it asked of (OR-8450)', () => {
    const w = new World(yard).apply(yard.initial);
    part(w, 'tower', 'tower');
    // The keeper walks into the yard: no name turns on it, the world presents the same names, and none is asked.
    const there = w.apply([move('keeper', 'yard')]), names = ObservationText.presented(there);
    expect(names).toBe(ObservationText.presented(w));
    const get = names.get.bind(names);
    let asked = 0;
    names.get = (id: string) => { asked++; return get(id); };
    try { expect(part(there, 'tower', 'tower')).toBe('the tower'); } finally { delete (names as { get?: unknown }).get; }
    expect([worked, asked]).toEqual([1, 0]);
  });
  it('asks the names a part kept inside it asked, so that it is worked out again with them', () => {
    const w = new World(yard).apply(yard.initial), outer = (at: World) => KeptParts.of(at, 'outer', '', () => {
      worked++; return `${part(at, 'inner', 'hen')} and ${named(at, 'tower')}`;
    });
    // The inner part kept first, alone; then asked inside the outer one, kept, its names asked again of the outer's.
    part(w, 'inner', 'hen');
    expect(outer(w)).toBe('the hen and the tower');
    expect(worked).toBe(2);
    expect(outer(w.apply([move('hen', 'yard')]))).toBe('the hen in the yard and the tower');
  });
  it('asks again the names a reading kept once a world asked, wherever it is used again', () => {
    const memo = new WorldMemo<string>(), w = new World(yard).apply(yard.initial);
    const hen = (at: World) => memo.of(at, 'hen', () => named(at, 'hen'));
    hen(w);
    // Used again inside a part of the same world: the part asked the hen's name through it.
    expect(KeptParts.of(w, 'memo', '', () => { worked++; return hen(w); })).toBe('the hen');
    const there = w.apply([move('hen', 'yard')]);
    expect(KeptParts.of(there, 'memo', '', () => { worked++; return hen(there); })).toBe('the hen in the yard');
    expect(worked).toBe(2);
  });
  it('is held by the names as a whole where it went through them all', () => {
    const w = new World(yard).apply(yard.initial), all = (at: World) => KeptParts.of(at, 'all', '', () => {
      worked++; return [...ObservationText.presented(at).values()].map(e => e.name).join(', ');
    });
    all(w);
    // The world presents the same names while none has changed, and the part is kept; once one has, it is not.
    expect(all(w.apply([move('keeper', 'yard')]))).toBe(all(w));
    expect(worked).toBe(1);
    expect(all(w.apply([move('hen', 'yard')]))).toContain('the hen in the yard');
    expect(worked).toBe(2);
  });
  it('notes what naming read in a reading under way outside every part', () => {
    const w = new World(yard).apply(yard.initial);
    part(w, 'hen', 'hen');
    const read = WorldReads.of(() => part(w, 'hen', 'hen'));
    expect(read.reads).toContain('at');
  });
  it('is the part worked out afresh, kept or not', () => {
    const worlds = [new World(yard).apply(yard.initial)];
    for (const step of [move('keeper', 'yard'), move('hen', 'yard'), move('party', 'yard'), move('hen', 'lane')]) {
      worlds.push(worlds.at(-1)!.apply([step]));
    }
    const kept = worlds.map(at => ['hen', 'tower', 'keeper'].map(id => part(at, id, id)));
    KeptParts.keeping = false;
    expect(worlds.map(at => ['hen', 'tower', 'keeper'].map(id => part(at, id, id)))).toEqual(kept);
  });
});
