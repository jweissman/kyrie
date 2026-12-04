import { describe, expect, it } from 'bun:test';
import { ModuleParser, SymbolTable, Transitions, VocabularyContext, World } from 'kyr-lang';

// `Action … once` and `done(<act>)` (DIRECTION's instruments item; OR-700/1370/1371's lift): an act written once is
// offered until it succeeds, and its success is the world's receipt, a fact kept as any other (saved, resumed and
// replayed with the world), read by `done(<act>)` wherever a condition is written. Lowered to the transition model an
// act already has (WorldReceipts: its condition denies the receipt, its success asserts it), no runtime of its own;
// and bound: `done(mend_roof)` is a reference to the act, at the column its name was written.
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
  static offered(w: World, id: string) { return w.test(m.actions.find(a => a.id === id)!.requires); }
}
const { act, offered } = { act: Acts.act.bind(Acts), offered: Acts.offered.bind(Acts) };
describe('an act written once, and its receipt', () => {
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
    const [read] = table.referencesTo(mend);
    expect(read).toMatchObject({ within: 'act:sleep_dry', sought: 'act', span: { line: 6, column: 48 } });
    const receipt = table.lookup('done_mend_roof', 'own', ['relation'], 'r')[0]!;
    expect(receipt).toMatchObject({ origin: 'lowered', span: { line: 5 } });
  });
});
