import { describe, expect, it } from 'bun:test';
import { Ratchets } from '../../scripts/ratchet-ledger';
import { Corpus } from '../../scripts/census/corpus';
import { SpellPipeline } from '../../scripts/census/spell-pipeline';

// The catalog's spells through their pipeline (the owner, 17 December: "a content pipeline … for spells, monsters, gear
// etc"; OR-9865): each stage's count only rises (ratchets.json's spell-pipeline.<stage>), a spell is named only where
// an ability stands, and no stage is counted that the census does not read.
describe('the spells of the catalog, defined to integrated', () => {
  const readings = SpellPipeline.read(), of = (id: string) => readings.find(r => r.id === id)!;
  it('holds each stage at its count or above', () => {
    const kept = Ratchets.read('ratchets.json'), counts = SpellPipeline.counts(readings);
    for (const stage of SpellPipeline.stages) {
      expect(counts[stage]).toBeGreaterThanOrEqual(kept[`spell-pipeline.${stage}`]!.value);
    }
  });
  it('reads a spell where an ability stands, never where its name is a common word', () => {
    // A flood that is a thing of the place, and a ward that is a quarter of a town, are no spells.
    const texts = [{ path: 'howe.kyr', text: 'Thing flood "the flood" on sump_way { }\n'
      + 'Rule r when state(flood, risen) and at(ward, gate) and learned(?m, firebolt) { Assert teaches(thole, armor). }' },
    { path: 'told.kyr', text: 'Says "She would have you learned(sleep) by spring." // teaches(nobody, charm)' }];
    const calls = Corpus.calls(texts, ['learned', 'teaches']);
    expect(calls.map(c => `${c.name} ${c.args.at(-1)}`)).toEqual(['learned firebolt', 'teaches armor']);
    // The cleric's own cure: given by the calling, cast by a placed wand, and cast outside a fight.
    expect(of('cure_minor').ways).toEqual(expect.arrayContaining(['first', 'given', 'thing', 'field']));
    expect(of('cure_minor').stages).toContain('integrated');
    // Fire is no plain blow: the barrow's dead are weak to it, and it burns the things a place says burn.
    expect(of('burning_hands').ways).toEqual(expect.arrayContaining(['weak', 'field', 'asked']));
    // A light is asked for by the capability it brings (capable(party, light)), and Knock tries a lock outside a fight.
    expect(of('conjure_light').ways).toContain('asked');
    expect(of('knock').ways).toContain('field');
  });
  it('counts a stage only where it is read', () => {
    for (const r of readings) {
      // Aligned is read against a named SRD entry alone; a spell with none is never counted, and has no reason said.
      if (!r.srd) { expect([r.id, r.stages.includes('aligned'), r.why.aligned]).toEqual([r.id, false, undefined]); }
      // Useful names its reading, and reachable its way.
      if (r.stages.includes('useful')) { expect(r.ways.some(w => SpellPipeline.use.includes(w))).toBe(true); }
      if (r.stages.includes('reachable')) { expect(r.ways.some(w => SpellPipeline.reach.includes(w))).toBe(true); }
      // A spell Kyr cannot play is held by nobody.
      if (!r.stages.includes('usable')) { expect([r.id, r.stages, r.ways]).toEqual([r.id, ['defined'], []]); }
      for (const [stage, after] of Object.entries(SpellPipeline.flow.after)) {
        if (r.stages.includes(stage as never)) { expect(r.stages).toContain(after); }
      }
    }
  });
});
