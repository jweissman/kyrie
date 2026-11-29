import { describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { CompoundKindLint } from '../../src/cli/compound-kind-lint';
import { KyrLint } from '../../src/cli/kyr-lint';

// A Deem creature table names the base kind and its overlay, never a compound kind (OR-158): a name the catalog
// resolves to base and variation (bone_hound to hound/skeletal), named where generation draws a creature, is an error.
// None is left: the 43 of the lint's first census name base and overlay (hound/skeletal; in Kyr, `Species hound.
// Variant skeletal.`), its baseline is empty, and the creatures each world draws are as they were.
describe('compound kinds in the creature tables', () => {
  it('are none, in data/generation or data/situations, and the baseline is empty', () => {
    expect(CompoundKindLint.uses(KyrLint.root)).toEqual([]);
    expect(CompoundKindLint.run(KyrLint.root)).toEqual([]);
  });
  it('are found where a creature is drawn: a deep\'s species, a den beast, a den\'s species, a template\'s Species',
    () => {
      const root = mkdtempSync(join(tmpdir(), 'compound-')), at = (p: string, text: string) => {
        mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), text);
      };
      at('data/catalog/aliases.json', JSON.stringify({ species: { bone_hound: 'hound/skeletal', stag: 'deer/male' } }));
      at('data/generation/deep/barrow.json', JSON.stringify({ dwellers: [{ groups: [{ species: 'bone_hound' }] }] }));
      at('data/generation/tables/ecology.json', JSON.stringify({
        denBeast: { groups: { barrow: [{ _key: 'bone_hound' }, { _key: 'hound/skeletal' }] } },
        wildSign: { groups: { wood: [{ _key: 'stag', text: 'A stag has been at the bark.' }] } } }));
      at('data/situations/den/tables.json', JSON.stringify({
        denSpecies: { groups: { fells: [{ __value: 'bone_hound' }, 'hound/skeletal'] } },
        denRole: { groups: { bone_hound: ['a bone hound'] } } }));
      at('data/generation/works/barrow.kyrt', '  Person x "the dogs" at y { Species bone_hound. Level 1. }\n'
        + '  Person z "the dogs" at y { Species hound. Variant skeletal. Level 1. }');
      // A table drawn as words is prose (wildSign's stag); a kind as the catalog composes it is base and overlay.
      expect(CompoundKindLint.uses(root).map(u => `${u.where}: ${u.kind}`)).toEqual([
        'generation/deep/barrow.json dwellers: bone_hound', 'generation/tables/ecology.json denBeast: bone_hound',
        'generation/works/barrow.kyrt: bone_hound', 'situations/den/tables.json denRole: bone_hound',
        'situations/den/tables.json denSpecies: bone_hound']);
      expect(CompoundKindLint.run(root).map(f => f.level)).toEqual(['error', 'error', 'error', 'error', 'error']);
    });
  it('says an entry put back in the baseline whose use is gone', () => {
    const found = CompoundKindLint.findings([], ['generation/deep/deep.json dwellers: cave_spider']);
    expect(found.map(f => f.message)).toEqual(['generation/deep/deep.json dwellers: cave_spider is in'
      + ' doc/architecture/mission-22/compound-kinds-baseline.json but no longer used: take it out of the baseline']);
  });
});
