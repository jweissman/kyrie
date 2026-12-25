import { describe, expect, it } from 'bun:test';
import { Ratchets } from '../../scripts/ratchet-ledger';
import { CreaturePipeline } from '../../scripts/census/creature-pipeline';

// The bestiary's kinds through their pipeline (the owner, 17 December: "a content pipeline … for spells, monsters,
// gear etc"; OR-9865, and the likeness census its first reading, OR-9726): each stage's count only rises
// (ratchets.json's creature-pipeline.<stage>), and a kind is placed by a table or story that fields it, never by a
// word.
describe('the kinds of creature of the catalog, defined to integrated', () => {
  const readings = CreaturePipeline.read(), of = (id: string) => readings.find(r => r.id === id)!;
  it('holds each stage at its count or above', () => {
    const kept = Ratchets.read('ratchets.json'), counts = CreaturePipeline.counts(readings);
    for (const stage of CreaturePipeline.stages) {
      expect(counts[stage]).toBeGreaterThanOrEqual(kept[`creature-pipeline.${stage}`]!.value);
    }
  });
  it('reads a kind as placed where a story or a table fields it as a species', () => {
    const named = CreaturePipeline.namings([
      { path: 'wolves.scene', text: 'Role "a grey wolf". Species wolf. Numbers 4.\nGAFFER. It is not a wolf leaf.' },
      { path: 'beasts.kyr', text: '  Species umber_wolf "an umber wolf" like wolf temperament territorial' },
      { path: 'deep.json', text: '{"groups": [{"species": "spider/great/cave"}, {"_key": "rat", "role": "a rat"}]}' },
      { path: 'told.scene', text: 'MA. A bear had the goat, and the dog only watched.' }]);
    expect(Object.fromEntries([...named].map(([kind, files]) => [kind, [...files]]))).toEqual({
      wolf: ['wolves.scene', 'beasts.kyr'], spider: ['deep.json'], rat: ['deep.json'] });
    // No kind is placed by the voice's tables (a pet's name, a greeting) or by its own record.
    expect(readings.flatMap(r => r.named).filter(path => /^(?:voice|catalog)\//.test(path))).toEqual([]);
  });
  it('reads the bear and the revenant through every stage', () => {
    for (const id of ['bear', 'revenant']) { expect(of(id).stages).toEqual(CreaturePipeline.stages); }
  });
  it('counts no kind distinct that tells another kind\'s abilities, and none integrated that is not placed', () => {
    for (const r of readings) {
      if (r.marks.includes('alike')) { expect([r.id, r.stages.includes('distinct')]).toEqual([r.id, false]); }
      if (r.fielded) { expect(r.stages).toContain('placed'); }
      if (r.stages.includes('integrated')) {
        expect([r.id, r.stages.includes('placed'), r.named.length >= 3]).toEqual([r.id, true, true]);
      }
      for (const stage of CreaturePipeline.stages) { expect(r.stages.includes(stage) || !!r.why[stage]).toBe(true); }
    }
  });
});
