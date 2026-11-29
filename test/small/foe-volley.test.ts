import { describe, expect, it } from 'bun:test';
import { ItemCatalog } from '../../src/item-catalog';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { Battle } from '../../src/battle';
import { CombatTelling } from '../../src/ui/combat-telling';
import type { BattleState } from '../../src/model';

// The other side's blows in a round are one line, not a sentence a blow (the combat builder's pacing, 29 November):
// "The wolves set on Ama: one misses, one hits, for 6." Each blow's own sentence and dice are kept in its detail; the
// company's own blows are each told. Setting-independent: one warrior against three wolves, no world.
describe('the foes\' blows in a round', () => {
  const fight = (seed: string) => {
    const content = new Content(seed);
    const store = new CreatureStore(ItemCatalog.canon, [
      content.createCreature(ItemCatalog.canon, 'ama', { raceId: 'human', classId: 'warrior', level: 3 }),
      ...['w1', 'w2', 'w3'].map(id => content.createCreature(ItemCatalog.canon, id, { raceId: 'wolf' }))]);
    const battle = Battle.encounter(store, [{ creatureId: 'ama', team: 'fighters' as const },
      ...['w1', 'w2', 'w3'].map(id => ({ creatureId: id, team: 'goblins' as const }))], { seed });
    for (let n = 0; n < 60 && !battle.state.outcome; n++) { battle.step(battle.chosen()); }
    const called: Record<string, string> = { ama: 'Ama', w1: 'the first wolf', w2: 'the second wolf',
      w3: 'the third wolf' };
    const name = <T extends { id: string; name: string }>(f: T) => ({ ...f, name: called[f.id] ?? f.name });
    const state = { ...battle.state, combatants: battle.state.combatants.map(name),
      departed: (battle.state.departed ?? []).map(name) } as BattleState;
    return { battle, told: CombatTelling.exchanges(battle.events, state) };
  };
  it('tells the wolves\' plain blows at one of the company in a round as one line, each blow kept in its detail', () => {
    const lines = ['v0', 'v1', 'v2', 'v3', 'v4', 'v5'].flatMap(seed => fight(seed).told);
    const volleys = lines.filter(t => /^The wolves set on Ama: /.test(t.text));
    expect(volleys.length).toBeGreaterThan(0);
    for (const v of volleys) {
      const count = '(?:one|two|three|both|all three)';
      expect(v.text).toMatch(new RegExp(`^The wolves set on Ama: (?:${count} miss(?:es)?)?(?:, )?`
        + `(?:${count} hits?(?:, for \\d+|, to no harm))?\\.( Ama falls\\.)?$`));
      expect(v.detail.match(/bite (?:misses|catches) Ama/g)?.length).toBeGreaterThan(1);
    }
    // Never two of the wolves' plain blows told one after another in a round, apart.
    for (let i = 1; i < lines.length; i++) {
      const [a, b] = [lines[i - 1]!, lines[i]!];
      const plain = (t: typeof a) => /^The (?:first|second|third) wolf's bite (?:misses|catches) Ama(?:, for \d+)?\.$/
        .test(t.text);
      expect(plain(a) && plain(b) && a.round === b.round).toBe(false);
    }
  });
  it('tells each of the company\'s own blows, as the player chose them', () => {
    const { told } = fight('v0');
    expect(told.filter(t => t.actor === 'ama').every(t => t.text.startsWith('Ama '))).toBe(true);
  });
});
