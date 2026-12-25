import { describe, expect, it } from 'bun:test';
import { Canon } from '../src/canon/canon';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import generated from '../data/catalog/orsino/abilities.json';
import type { Ability } from '../src/rules/catalog-schema';

// The spells' structure pass (the owner, 24 December: "a pass on SRD alignment of existing spell corpus";
// doc/architecture/mission-22/beta/spells-orsino.md (archived: docs-prune-2026-12-28); OR-9874): a spell Orsino placed
// at another level or in another
// school than the SRD's stands at the SRD's level and in its school, where no draw a life begins with moves (both
// levels the fourth or above, or a prayer's school, which no draw reads) and no creature casts it. What it does is
// Orsino's still, effect for effect, until its own proof case converts it (or a slice of the rules does).
const orsino = generated.abilities as unknown as Record<string, Ability>;
const mended = Object.entries(Canon.abilities).filter(([, a]) => a.source?.orsino && a.source.notes?.includes('OR-9874'));
const cast = new Set(Object.values(Canon.species).flatMap(s => s.abilities ?? []));
describe('the spells\' structure, as the SRD has it', () => {
  it('stands each spell of the pass at the SRD\'s school, and at its level where that moves no draw', () => {
    expect(mended.length).toBeGreaterThan(30);
    for (const [id, a] of mended) {
      const row = SpellFidelity.row(id, SpellFidelity.map[id]!);
      expect([id, row.school.verdict]).toEqual([id, 'exact']);
      const before = orsino[id]!.spell!.level, now = a.spell!.level;
      if (now !== before) {
        expect([id, row.level.verdict, Math.min(now, before) >= 4]).toEqual([id, 'exact', true]);
      }
    }
  });
  it('leaves what each does Orsino\'s, and none a creature casts at another level', () => {
    for (const [id, a] of mended) {
      // But the two whose doing is the SRD's too: Divine Power since OR-10411 (test/small/divine-power), and Protection
      // from Fire, an absorption, since OR-11181 (test/small/pools).
      if (!['divine_power', 'protection_from_fire'].includes(id)) { expect([id, a.effects]).toEqual([id, orsino[id]!.effects]); }
      if (a.spell!.level !== orsino[id]!.spell!.level) { expect([id, cast.has(id)]).toEqual([id, false]); }
    }
  });
});
