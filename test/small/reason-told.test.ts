import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ModuleParser, ModuleSource, type Predicate } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { OpeningAfter } from '../../src/world/opening-after';
import { Origins } from '../../src/world/origins';
import { StockOpenings } from '../../src/world/stock-openings';
import { WorldAssembler } from '../../src/world/world-assembler';

// A reason for coming is told before the page calls it the life's own (OR-11204: come up out of the mill at the ford,
// "Your first goal: Twelve coin says you will not go down into the old workings", of a wager nobody had spoken of; the
// opening's lines had stood in place of the origin's).
class Reason {
  // Whether this holds before anything is done: what is said to hold at the start holds, and nothing else does.
  static atFirst(p: Predicate, held: ReadonlySet<string>): boolean {
    switch (p.kind) {
      case 'boolean': return p.value;
      case 'not': return !this.atFirst(p.value, held);
      case 'and': return this.atFirst(p.left, held) && this.atFirst(p.right, held);
      case 'or': return this.atFirst(p.left, held) || this.atFirst(p.right, held);
      case 'call': return held.has(`${p.name}(${p.args.join()})`);
      default: return true;
    }
  }
  // Each origin that this country can begin, as written for a life begun in this opening: its aims held at the start,
  // and what it tells once the life is out of it.
  static async begun(seed: string, opening?: string) {
    const region = WorldAssembler.region(seed, [0, 0]);
    const stock = opening && await StockOpenings.load(NodeBundleSource.shared, opening);
    return (await Origins.load(NodeBundleSource.shared)).flatMap(o => {
      const files: Record<string, string> = {};
      if (!Origins.write(o, { region, placements: [], protagonist: 'Nest', root: 'x', files,
        ...stock ? { opening: stock } : {} })) { return []; }
      const ir = files['x/origin/origin.kyr.ir.json'];
      const text = ModuleSource.whole(files['x/origin/origin.kyr']!, ir ? JSON.parse(ir) : undefined);
      const module = ModuleParser.parseWithin(CanonVocabulary.context(), text);
      const held = new Set((module.initial ?? []).flatMap(c =>
        c.kind === 'assert' ? [`${c.call.name}(${c.call.args.join()})`] : []));
      const aims = (module.objectives ?? []).filter(a => this.atFirst(a.when, held)).map(a => a.id);
      // What it tells once out, and the writes a rule may not make (a rule teaches by what it says).
      const rules = (module.rules ?? []).filter(r => r.id.startsWith('reason_') || r.id.endsWith('_tells'));
      return [{ id: o.manifest.id, aims, told: rules.map(r => r.say ?? ''), when: rules.map(r => r.when),
        refused: rules.filter(r => r.effects.some(c => c.call.name === 'knows')).map(r => r.id) }];
    });
  }
}
describe('the reason a life begun in an opening came for', () => {
  it('is an aim of no origin until it is told', async () => {
    const kept = await Reason.begun('talirawe'), aims = (id: string) => kept.find(o => o.id === id)?.aims;
    expect([aims('wager'), aims('lost'), aims('map')]).toEqual([['wager_go'], ['gone'], ['marked']]);
    const found = [...await Reason.begun('talirawe', 'undercroft'), ...await Reason.begun('a1', 'oubliette')]
      .filter(o => o.id !== 'debt');
    expect(found.filter(o => o.aims.length)).toEqual([]);
    expect([...new Set(found.map(o => o.id))].sort()).toEqual(['courier', 'lost', 'map', 'order', 'wager', 'wanderer']);
    // Told in the origin's own words, each hole of its template filled.
    expect(found.filter(o => !o.told.length || o.refused.length || o.told.some(l => !l || /[{]!/.test(l)))).toEqual([]);
  });
  it('is told in a contested opening\'s own yard once it has let the company go, and in no other\'s rooms', async () => {
    // Morrow talked round, the yard had led nothing and said nothing (test/features/world/the-contested-opening).
    const told = async (seed: string, opening: string, held: string[]) => (await Reason.begun(seed, opening))
      .find(o => o.id === 'wager')!.when.map(w => Reason.atFirst(w, new Set(held)))[0];
    expect(await told('a1', 'oubliette', ['at(party,opening_yard)', 'contested(opening_yard)'])).toBe(false);
    expect(await told('a1', 'oubliette', ['at(party,opening_yard)'])).toBe(true);
    expect(await told('talirawe', 'undercroft', ['at(party,opening_cellar)'])).toBe(false);
  });
  it('is told by every origin once the life is out, but a debt, which is in the journal from the first', async () => {
    const after = readFileSync(OpeningAfter.file, 'utf8');
    const untold = (await Origins.load(NodeBundleSource.shared)).filter(o => !OpeningAfter.has(after, o.manifest.id));
    expect(untold.map(o => o.manifest.id)).toEqual(['debt']);
  });
});
