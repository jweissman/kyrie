import { describe, expect, it } from 'bun:test';
import { Layers } from '../../scripts/layers';
import { Ratchets } from '../../scripts/ratchet-ledger';
import { RatchetEdges } from '../../scripts/ratchet-edges';

// The layers held (MT-16): Kyr the language, the runtime, a generic player that knows no setting, the setting's
// modules, each importing only from those beneath it. Today's wrong-way imports are the baseline; a new one fails
// here, and one gone leaves the ledger at the landing (scripts/ratchets.ts update), so that the count only falls.
describe('the layers', () => {
  const kept = RatchetEdges.present(Ratchets.group('layers'));
  const now = Layers.edges();
  it('gain no import that goes the wrong way', () => {
    expect(now.filter(e => !kept.includes(e))).toEqual([]);
  });
  it('place each unit by its folder, and allow only downward', () => {
    expect(['packages/kyr-lang/src/module.ts', 'src/campaign/campaign.ts', 'src/ui/glance.ts', 'src/world/countries.ts',
      'web/reader/reader-app.tsx'].map(p => Layers.of(p))).toEqual(['lang', 'runtime', 'player', 'setting', 'client']);
    const pairs = [['player', 'runtime'], ['player', 'setting'], ['lang', 'runtime'], ['setting', 'runtime'],
      ['client', 'setting']] as const;
    expect(pairs.map(([a, b]) => Layers.allowed(a, b))).toEqual([true, false, false, true, true]);
  });
});
