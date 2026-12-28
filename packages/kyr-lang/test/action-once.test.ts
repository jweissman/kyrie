import { describe, expect, it } from 'bun:test';
import { ModuleParser, ModuleSource, ModuleWriter, SymbolTable, Transitions, VocabularyContext, World, WorldReceipts,
  KyrInterpreter, type Declared } from 'kyr-lang';

// `Action … once` and `done(<act>)` (DIRECTION's instruments item; OR-700/1370/1371's lift): an act written once is
// offered until it succeeds, and its success is the world's receipt, a fact kept as any other (saved, resumed and
// replayed with the world), read by `done(<act>)` wherever a condition is written. Lowered to the transition model an
// act already has (WorldReceipts: its condition denies the receipt, its success asserts it), no runtime of its own;
// and bound: `done(mend_roof)` is a reference to the act, at the column its name was written. The receipt is the
// language's one relation keyed by the act's identity (OR-7634), never a done_<id> relation of the act's own.
const source = `Module r "R" {
  Kind group. Kind place. Relation at(group, place) exclusive.
  Entity shed: place "the shed". Entity party: group "the company".
  Initially Assert at(party, shed).
  Action mend_roof "Mend the roof" once { Requires at(party, shed). On success { } }
  Action sleep_dry "Sleep dry" { Requires done(mend_roof). On success { } }
  Goal true.
}`;
const m = ModuleParser.parse(source);
class Acts {
  static act(id: string) { return Transitions.ofOperator(m.actions.find(a => a.id === id)!); }
  static no(this: void): boolean { return false; }
  static yes(this: void): boolean { return true; }
  static offered(w: World, id: string) { return w.test(m.actions.find(a => a.id === id)!.requires); }
}
const { act, offered } = { act: Acts.act.bind(Acts), offered: Acts.offered.bind(Acts) };
describe('an act written once, and its receipt', () => {
  it('writes the act and its reference back without exposing a generated receipt', () => {
    const again = ModuleParser.parse(ModuleWriter.write(m));
    expect(again.actions.map(a => [a.requires, a.success])).toEqual(m.actions.map(a => [a.requires, a.success]));
  });
  it('is offered until it is done, and done is read by another act', () => {
    const w0 = new World(m).apply(m.initial);
    expect(offered(w0, 'mend_roof')).toBe(true);
    expect(offered(w0, 'sleep_dry')).toBe(false);
    const { world: w1, trace } = Transitions.run(w0, act('mend_roof'), {});
    expect(trace.outcome).toBe('committed');
    expect(offered(w1, 'mend_roof')).toBe(false);
    expect(offered(w1, 'sleep_dry')).toBe(true);
    expect(Transitions.run(w1, act('mend_roof'), {}).trace.outcome).toBe('refused');
  });
  it('keeps its receipt through a save and a resume, and a replay comes to the same world', () => {
    const w0 = new World(m).apply(m.initial), w1 = Transitions.run(w0, act('mend_roof'), {}).world;
    const saved = JSON.parse(JSON.stringify(w1.snapshot)) as typeof w1.snapshot;
    const resumed = new World(m, saved);
    expect(offered(resumed, 'mend_roof')).toBe(false);
    expect(offered(resumed, 'sleep_dry')).toBe(true);
    const replayed = Transitions.run(new World(m).apply(m.initial), act('mend_roof'), {}).world;
    expect(replayed.snapshot).toEqual(w1.snapshot);
  });
  it('binds done(mend_roof) to the act, at its own column, and the receipt to the act that made it', () => {
    const table = SymbolTable.of(VocabularyContext.none, { shared: [], modules: [{ id: 'r', files: [
      { file: 'r.kyr', module: ModuleParser.parseWithin(VocabularyContext.none.fork(), source) }] }] });
    const mend = table.act('r', 'mend_roof')!;
    expect(mend.id).toBe('r:act:mend_roof');
    const read = table.referencesTo(mend).find(r => r.within === 'act:sleep_dry');
    expect(read).toMatchObject({ within: 'act:sleep_dry', sought: 'act', span: { line: 6, column: 48 } });
    expect(table.lookup('done_mend_roof', 'own', ['relation'], 'r')).toEqual([]);
  });
});
describe('a receipt, the act\'s own (OR-7634)', () => {
  it('is the act\'s identity, one receipt of a success, and leads back to where the act was declared', () => {
    expect(m.relations.map(r => r.name).filter(n => n.startsWith('done_'))).toEqual([]);
    const w0 = new World(m).apply(m.initial), w1 = Transitions.run(w0, act('mend_roof'), {}).world;
    expect(w1.related('receipt')).toEqual([expect.objectContaining({ args: ['r:act:mend_roof'] })]);
    expect(WorldReceipts.held(w1)).toEqual([{ installation: 'r', declaration: 'mend_roof' }]);
    // Its key is the symbol table's id of the act's declaration: where the act was declared, by the key alone.
    const table = SymbolTable.of(VocabularyContext.none, { shared: [], modules: [{ id: 'r', files: [
      { file: 'r.kyr', module: ModuleParser.parseWithin(VocabularyContext.none.fork(), source) }] }] });
    const [key] = w1.related('receipt')[0]!.args as [string];
    expect(table.declarations('r').find(d => d.id === key)).toMatchObject({ name: 'mend_roof', span: { line: 5 } });
    expect(WorldReceipts.source(m, key)?.id).toBe('mend_roof');
    // Done again it is refused: never a second receipt.
    expect(Transitions.run(w1, act('mend_roof'), {}).world.related('receipt')).toHaveLength(1);
  });
  it('is written by a success alone: an activity broken off, or a failure, keeps none', () => {
    const watched = ModuleParser.parse(`Module w "W" {
  Kind group. Entity party: group "the company". Relation woken(group).
  Action keep_watch "Keep the watch" once { Requires true. Time 2. Interrupted when woken(party). On success { } }
  Goal true.
}`);
    const t = Transitions.ofOperator(watched.actions.find(a => a.id === 'keep_watch')!);
    const w0 = new World(watched).apply(watched.initial);
    const broken = Transitions.run(w0, t, {}, { kept: Acts.no }).world;
    expect(WorldReceipts.held(broken)).toEqual([]);
    expect(broken.test(watched.actions[0]!.requires)).toBe(true);
    const kept = Transitions.run(w0, t, {}, { kept: Acts.yes }).world;
    expect(WorldReceipts.held(kept)).toEqual([{ installation: 'w', declaration: 'keep_watch' }]);
  });
  // A life's own module is written by a generator and read back of its JSON, where an aim's end is no longer the same
  // object as in its condition: the weir's aim, ended by its act, had stopped the turn with "Unknown predicate done".
  it('is what ends an aim that waits for the act, written in the text or as a generator\'s value', () => {
    const aim = '  Objective roof when true until done(mend_roof) "Mend the roof.".';
    const [head, ...rest] = source.split('\n'), lines = [...rest.slice(0, -2), aim, ...rest.slice(-2)];
    const text = ModuleParser.parse([head, ...lines].join('\n')), whole = JSON.stringify(text.objectives);
    const settled = '"name":"receipt","args":["r:act:mend_roof"]', read = '"name":"done","args":["mend_roof"]';
    const raw = JSON.parse(whole.replaceAll(settled, read)) as [object];
    const value = ModuleSource.value({ field: { field: 'objective', value: raw[0] }, kyr: aim,
      provenance: { generator: 'origins', construct: 'Objective' } } as unknown as Declared);
    const parted = ModuleSource.parted('r.kyr', [...rest.slice(0, -2), value, ...rest.slice(-2)], head!.length + 1);
    const made = ModuleParser.parseWithin(VocabularyContext.none.fork(), [head, ...parted.text].join('\n'),
      parted.source.declared);
    for (const module of [text, made]) {
      const w0 = new World(module).apply(module.initial), ends = module.objectives![0]!.until!;
      expect(w0.test(ends)).toBe(false);
      expect(Transitions.run(w0, act('mend_roof'), {}).world.test(ends)).toBe(true);
    }
    expect(JSON.stringify(made.objectives)).toBe(whole);
  });
  it('refuses a receipt written by hand: only the act writes its own', () => {
    const checked = KyrInterpreter.check(`Module f "F" {
  Kind group. Entity party: group "the company". Action mend "Mend it" once { Requires true. On success { } }
  Action forge "Forge it" { Requires true. On success { Assert receipt(party). } }
  Goal true.
}`);
    expect('error' in checked && checked.error).toContain('receipt(party)');
  });
});
