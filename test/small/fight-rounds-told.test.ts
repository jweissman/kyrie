import { describe, expect, it } from 'bun:test';
import { ItemCatalog } from '../../src/item-catalog';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { Battle } from '../../src/battle';
import { CombatTelling } from '../../src/ui/combat-telling';
import { RoundsTold } from '../../src/ui/rounds-told';

// A fight's telling, once and in order (the combat study, 29 November:
// doc/design/direction-2026-11-29-combat.md (archived: docs-prune-2026-12-28)).
// Setting-independent: one warrior against three wolves, no world. The rounds are told in order, each said once where
// it begins, and what came since the company last acted is told as new, in every client (RoundsTold).
describe('a fight told round by round', () => {
  const fight = () => {
    const content = new Content('rounds-told');
    const store = new CreatureStore(ItemCatalog.canon, [
      content.createCreature(ItemCatalog.canon, 'ama', { raceId: 'human', classId: 'warrior', level: 3 }),
      ...['w1', 'w2', 'w3'].map(id => content.createCreature(ItemCatalog.canon, id, { raceId: 'wolf' }))]);
    return Battle.encounter(store, [{ creatureId: 'ama', team: 'fighters' as const },
      ...['w1', 'w2', 'w3'].map(id => ({ creatureId: id, team: 'goblins' as const }))], { seed: 'rounds-told' });
  };
  it('tells the rounds in order, each said once where it begins, and what came since the company acted as new', () => {
    const battle = fight();
    for (let n = 0; n < 60 && !battle.state.outcome; n++) { battle.step(battle.chosen()); }
    const exchanges = CombatTelling.exchanges(battle.events, battle.state);
    const lines = RoundsTold.lines(exchanges, new Set(['ama']));
    const rounds = lines.filter(l => l.kind === 'round').map(l => l.round);
    expect(rounds).toEqual([...new Set(exchanges.map(e => e.round))]);
    expect(rounds).toEqual([...rounds].sort((a, b) => a - b));
    expect(lines.filter(l => l.kind !== 'round').map(l => l.text)).toEqual(exchanges.map(e => e.text));
    // New: from the company's last act to the end, and nothing before it.
    const last = exchanges.findLastIndex(e => e.actor === 'ama');
    expect(lines.filter(l => l.kind === 'latest').map(l => l.text)).toEqual(exchanges.slice(last).map(e => e.text));
  });
});
