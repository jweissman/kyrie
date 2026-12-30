import { describe, expect, it } from 'bun:test';
import { Ratchets } from '../../scripts/ratchet-ledger';
import { RatchetEdges } from '../../scripts/ratchet-edges';
import { RulesApart } from '../../scripts/rules-apart';

// The rules reach nothing they did not, and the runtime names them no more than it did (DR-636, OR-13891, OR-13893): a
// fall is written back by the landing (`bun scripts/ratchets.ts update`).
describe('the rules apart from the game', () => {
  const set = RulesApart.set();
  it('reach nothing beside themselves but what is kept by name, and none of the campaign, the world or the player', () => {
    const kept = RatchetEdges.present(Ratchets.group('rules-apart')), beside = RulesApart.beside(set);
    expect(set.size - beside.length).toBeGreaterThan(80);
    expect(beside.filter(f => !kept.includes(f))).toEqual([]);
    expect(kept.filter(f => /^src\/(?!ports\/)\w+\//.test(f))).toEqual([]);
  });
  it('are named by no more of the campaign, and used by no more of it', () => {
    const now = RulesApart.count(RulesApart.census(set)), kept = Ratchets.group('rules-named');
    expect(now.named).toBeGreaterThan(0);
    expect([now.named! <= kept.named!, now.used! <= kept.used!]).toEqual([true, true]);
  });
  it('are read from the source: a type apart from a value, and any way a file has of naming another', () => {
    const read = (text: string) => RulesApart.imports('src/campaign/a.ts', text).map(i => `${i.to}${i.type ? ' type' : ''}`);
    expect(read('import type { Creature } from \'../creature\';')).toEqual(['src/creature type']);
    expect(read('import { type Creature, type Team } from \'../creature\';')).toEqual(['src/creature type']);
    expect(read('import {\n  // whose\n  type Creature, CreatureSchema } from \'../creature\';')).toEqual(['src/creature']);
    expect(read('export * from \'../rules/checks\';')).toEqual(['src/rules/checks']);
    expect(read('let a: import(\'../model\').Team;')).toEqual(['src/model type']);
    expect(read('const { A } = await import(\'../model\');')).toEqual(['src/model']);
    expect(read('import \'../canon/canon\';')).toEqual(['src/canon/canon']);
  });
});
