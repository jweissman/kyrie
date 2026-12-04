import { describe, expect, it } from 'bun:test';
import { Layers } from '../../scripts/layers';
import { Ratchets } from '../../scripts/ratchet-ledger';
import { RatchetEdges } from '../../scripts/ratchet-edges';

// The layers held (MT-16): Kyr the language, the runtime, a generic player that knows no setting, the setting's
// modules, each importing only from those beneath it. Today's wrong-way imports are the baseline; a new one fails
// here, and so does one gone that the baseline still lists, so that the count only falls, each time on purpose
// (`bun scripts/layers.ts --write` after removing one, the edge named in the commit).
describe('the layers', () => {
  const kept = RatchetEdges.present(Ratchets.group('layers'));
  const now = Layers.edges();
  it('gain no import that goes the wrong way', () => {
    expect(now.filter(e => !kept.includes(e))).toEqual([]);
  });
  it('keep no edge in the baseline that is gone', () => {
    expect(kept.filter(e => !now.includes(e))).toEqual([]);
  });
  it('place each unit by its folder, and allow only downward', () => {
    expect(['packages/kyr-lang/src/module.ts', 'src/campaign/campaign.ts', 'src/ui/glance.ts', 'src/world/countries.ts',
      'web/reader/reader-app.tsx'].map(p => Layers.of(p))).toEqual(['lang', 'runtime', 'player', 'setting', 'client']);
    const pairs = [['player', 'runtime'], ['player', 'setting'], ['lang', 'runtime'], ['setting', 'runtime'],
      ['client', 'setting']] as const;
    expect(pairs.map(([a, b]) => Layers.allowed(a, b))).toEqual([true, false, false, true, true]);
  });
});
