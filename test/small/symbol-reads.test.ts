import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { SymbolReads } from '../../scripts/performance/symbol-reads';

// The symbol table's declared reads (OR-1370, OR-1371; doc/architecture/mission-22-beta/hexes-on-approach.md, the
// design's third step): what each element of a module reads, bound to its declarations, so that a part of the region
// is held back only when nothing installed reads it. Held to what compilation resolves: for every act, rule and
// observation the compiler checked, the kinds, functions and entities its check looked up (CheckedActions.noted) are
// the ones the table says it reads, and no more (on s0, 5,688 of 5,688: scripts/performance/hex-reads.ts).
const world = `
  Relation warned(group, fact). Measure noise(place).
  Place vault "the vault" is room at 0, 0. Place stair "the stair" is room at 1, 0.
  Passage steps "the steps" is path between vault and stair.
  Company party "You" of 1 at vault.
  Entity heard: fact "Something moves.".
  Initially Assert unlit(stair).
  Rule drip when unlit(vault) and noise(stair) > 2 says "Something stirs on {stair}." { Assert warned(party, heard). }
  Observe glint at vault when unlit(stair) and warned(party, heard) "Light on {stair}, {noise(vault)} times." teaches heard.
  Action listen "Listen" at vault { Requires not unlit(vault). On success { Increase noise(vault) by 1. } }`;
const read = (reads: ReadonlyMap<string, readonly { namespace: string; name: string }[]>, id: string) =>
  [...reads.get(id) ?? []].map(d => `${d.namespace}:${d.name}`).sort();
describe('what each declaration reads', () => {
  it('is what its condition, its changes and its words name, bound to their declarations', async () => {
    const t = await Tiny.start(world, { horizon: ['belongings'] });
    const reads = SymbolReads.table(t.campaign.module).reads('world');
    expect(read(reads, 'world:rule:t__drip')).toEqual(['entity:party', 'entity:t__heard', 'entity:t__stair',
      'entity:t__vault', 'measure:t__noise', 'relation:t__warned', 'relation:unlit']);
    // Its words' names in braces, and the fact it teaches, are read as its condition is.
    expect(read(reads, 'world:observation:t__glint')).toEqual(['entity:party', 'entity:t__heard', 'entity:t__stair',
      'entity:t__vault', 'measure:t__noise', 'relation:t__warned', 'relation:unlit']);
    expect(read(reads, 'world:act:t__listen')).toEqual(expect.arrayContaining(['entity:t__vault', 'kind:group',
      'kind:place', 'measure:t__noise', 'relation:able', 'relation:at', 'relation:company', 'relation:unlit']));
    // A fact the module begins with reads what it names.
    const facts = [...reads].filter(([k, v]) => k.startsWith('world:fact ') && v.some(d => d.name === 't__stair'));
    expect(facts.map(([, v]) => v.map(d => d.name).sort())).toContainEqual(['t__stair', 'unlit']);
  });
  it('is what the compiler resolved, element by element, for every element it checked', async () => {
    const t = await Tiny.start(world, { horizon: ['belongings'] }), module = t.campaign.module;
    const parity = SymbolReads.parity(module, SymbolReads.table(module).reads('world'));
    expect(parity.compared).toBeGreaterThan(20);
    expect(parity.examples).toEqual([]);
    expect(parity.same).toBe(parity.compared);
  });
});
