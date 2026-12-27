import { describe, expect, it, spyOn } from 'bun:test';
// The parser first: Kyr's entry, loaded first, meets the language's inner cycle half-made (OR-542).
import { ModuleParser, KeptReading, ModuleWriter, World, type Change, type Module, type Operator } from 'kyr-lang';
import { WorldCaches } from '../../scripts/world-caches';
import { Ratchets } from '../../scripts/ratchet-ledger';
import type { Campaign } from '../../src/campaign/campaign';
import { Telling } from '../../src/presentation/telling';
import { Outcome } from '../../src/presentation/outcome';
import { Shut } from '../../src/presentation/shut';
import { Companions } from '../../src/presentation/companions';
import { Undertakings } from '../../src/presentation/undertakings';
import { CampaignReading } from '../../src/presentation/campaign-reading';

// A value kept for a world, found by a reading kept by the world's reads (KeptParts, a node of the presenter graph,
// WorldMemo), is read there as what it read, or the keeper holds past a change to it (OR-8596: KnownCountry, the map's
// places told of; Agency.plan, a walker idle past a gate opened). Each pin: the value asked first outside any reading,
// then asked again inside one; that reading must not hold once what the value read is written.
const call = ModuleWriter.call;
const assert = (name: string, ...args: string[]): Change => ({ kind: 'assert', call: call(name, ...args) });
const retract = (name: string, ...args: string[]): Change => ({ kind: 'retract', call: call(name, ...args) });
const start = (kyr: string) => { const m = ModuleParser.parse(kyr); return { m, w: new World(m).apply(m.initial) }; };
// Asked outside first, and then inside a reading: what that reading kept, held or not in the later world.
const held = <T>(w0: World, w1: World, ask: (w: World) => T): { before: T; after: T; holds: boolean } => {
  const before = ask(w0), inside = KeptReading.read(w0, () => ask(w0));
  expect(inside.value).toEqual(before);
  return { before, after: ask(w1), holds: !!inside.kept && KeptReading.holds(w1, inside.kept) };
};
const act = (o: Partial<Operator> & Pick<Operator, 'id'>): Operator => ({ name: o.id, description: '', failure: [],
  cost: 0, time: 0, requires: { kind: 'boolean', value: true }, success: [], ...o });

describe('the caches kept for a world', () => {
  it('hide none of what they read (scripts/world-caches.ts)', () => {
    expect(WorldCaches.hidden()).toEqual([]);
  });
  it('are kept by hand no more than they were, and the count kept falls with them', () => {
    const kept = Ratchets.group('world-caches'), now = WorldCaches.count();
    expect(now.byHand).toBeLessThanOrEqual(kept.byHand ?? 0);
    expect(now.hidden).toBeLessThanOrEqual(kept.hidden ?? 0);
    expect(kept.byHand).toBe(now.byHand);
  });
});

describe('a value kept for a world, used again inside a reading', () => {
  it('a telling: what it would move someone to do (Telling)', () => {
    const { m, w } = start(`Module t "T" { Kind thing. Kind group. Relation knows(thing, thing). Relation told(thing, thing).
      Relation has(thing, thing). Entity party: group "the company". Entity reeve: group "the reeve".
      Entity mardle: group "Mardle". Entity forged: thing "the forgery". Entity book: thing "the book".
      Initially Assert has(mardle, book).
      Rule takes when told(reeve, forged) { Retract has(mardle, book). Assert has(reeve, book). } }`);
    expect(m.rules?.length).toBe(1);
    const tell = act({ id: 'tell_forged', speaker: 'reeve', topic: true, bindings: { actor: 'party' },
      requires: call('knows', 'party', 'forged'), success: [assert('told', 'reeve', 'forged')] });
    const company = { actor: 'party', foresees: () => true };
    const r = held(w, w.apply([assert('knows', 'party', 'forged')]), x => Telling.moved(x, tell, company));
    expect(r.before).toBeUndefined();
    expect(r.after?.kind).toBe('consequence');
    expect(r.holds).toBe(false);
  });
  it('what an act would teach (Outcome)', () => {
    const { w } = start(`Module o "O" { Kind thing. Relation knows(thing, thing). Entity party: thing "the company".
      Entity letter: thing "the letter". }`);
    const read = act({ id: 'read_letter', bindings: { actor: 'party' }, success: [assert('knows', 'party', 'letter')] });
    const company = { actor: 'party', foresees: () => true };
    const r = held(w, w.apply([assert('knows', 'party', 'letter')]), x => Outcome.foreseen(x, read, company));
    expect([r.before, r.after]).toEqual([['letter'], []]);
    expect(r.holds).toBe(false);
  });
  it('whether anything bars a way (Shut)', () => {
    const { w } = start(`Module s "S" { Kind thing. Relation state(thing, thing). Relation blocksWhen(thing, thing).
      Entity door: thing "the door". Entity shut: thing "shut". Entity open: thing "open".
      Initially Assert state(door, shut). Initially Assert blocksWhen(door, shut). }`);
    const r = held(w, w.apply([retract('state', 'door', 'shut'), assert('state', 'door', 'open')]),
      x => Shut.barring({ world: x } as Campaign));
    expect([r.before, r.after]).toEqual([true, false]);
    expect(r.holds).toBe(false);
  });
  it('who might join the company (Companions)', () => {
    const { m, w } = start(`Module c "C" { Kind thing. Relation willing(thing, thing). Relation travelsWith(thing, thing).
      Relation able(thing). Entity party: thing "the company". Entity wenna: thing "Wenna".
      Initially Assert willing(wenna, party). Initially Assert able(wenna). }`);
    const r = held(w, w.apply([retract('able', 'wenna')]),
      x => [...Companions.possible({ world: x, module: m, playerActor: 'party', partyIds: [] } as unknown as Campaign)]);
    expect([r.before, r.after]).toEqual([['wenna'], []]);
    expect(r.holds).toBe(false);
  });
  it('the aims held (Undertakings)', () => {
    const { w } = start(`Module u "U" { Kind thing. Relation sent(thing). Entity reeve: thing "the reeve". }`);
    const module = { objectives: [{ id: 'fetch', text: 'Fetch the reeve', when: call('sent', 'reeve') }] } as unknown as
      Module;
    const r = held(w, w.apply([assert('sent', 'reeve')]),
      x => Undertakings.held({ world: x, module, installations: [] } as unknown as Campaign).map(o => o.id));
    expect([r.before, r.after]).toEqual([[], ['fetch']]);
    expect(r.holds).toBe(false);
  });
  // Asked some eighty times a turn, it had gone through every aim of the world each time (OR-12622).
  it('the aims held, worked out once for a world, to each asker a list of its own (Undertakings)', () => {
    const { w } = start(`Module u "U" { Kind thing. Relation sent(thing). Entity reeve: thing "the reeve". }`);
    const objectives = ['first', 'second'].map(id => ({ id, text: id, when: call('sent', 'reeve') }));
    const all = spyOn(objectives, 'filter'), sent = w.apply([assert('sent', 'reeve')]);
    const campaign = { world: sent, module: { objectives }, installations: [] } as unknown as Campaign;
    const asked = [1, 2, 3].map(() => Undertakings.held(campaign));
    expect(all).toHaveBeenCalledTimes(1);
    asked[0]!.pop();
    expect(asked.map(a => a.map(o => o.id))).toEqual([['first'], ['first', 'second'], ['first', 'second']]);
  });
  it('a reading of the campaign as it stands, read as everything is (CampaignReading)', () => {
    const { w } = start(`Module r "R" { Kind thing. Relation sent(thing). Entity reeve: thing "the reeve". }`);
    const campaign = { world: w, offered: () => [], history: [], installations: [], running: true,
      elapsed: 0, creatureStore: { version: 0 } } as unknown as Campaign;
    const reading = CampaignReading.of(campaign, true), sent = () => w.test(call('sent', 'reeve'));
    expect(reading.reading('sent', sent)).toBe(false);
    expect(KeptReading.read(w, () => reading.reading('sent', sent)).kept).toBeUndefined();
  });
});
