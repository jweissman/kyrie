import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { CombatProjection } from '../../src/combat-projection';
import type { Fighter } from '../../src/model';
import { Fighting } from '../../src/rules/fighting';

// A mystic's Mind Thrust (the 3.5 SRD's, psion 1: OR-2440), known to every mystic: in a fight, for a power point, 1d10
// harm to one foe unless an Intelligence save (the 5e translation's, for the SRD's Will) against 11 and the mystic's
// Intelligence modifier turns it; its harm the mind's alone, setting off nothing else. No points, no thrust; and the
// telepath's Empathy, whose doing is the world's, is never a move in a fight. A mystic against a cutpurse, on the
// catalog.
const fight = (seed: string, mana?: number) => {
  const made = new Content('mt').createCreature(ItemCatalog.canon, 'm', { name: 'Aud', raceId: 'human',
    classId: 'mystic', traits: ['telepath'] });
  const mystic: Fighter = { ...CombatProjection.fighter(ItemCatalog.canon, made, 'fighters'),
    ...mana === undefined ? {} : { mana } };
  const foe = { ...new Content('foe').character('thief', 'r', 'goblins'), hp: 40, maxHp: 40 };
  const battle = new Battle({ id: 'thrust', combatants: [mystic, foe], abilities: Content.abilities }, seed);
  while (battle.state.actor !== 'm' && !battle.state.outcome) { battle.step(battle.legalCommands()[0]!); }
  return battle;
};
const of = (b: Battle, id: string) => b.state.combatants.find(f => f.id === id)!;
describe('Mind Thrust, every mystic\'s power', () => {
  it('spends a power point on one foe, which saves by its Intelligence or takes 1d10 psychic harm', () => {
    let landed = false, turned = false;
    for (let n = 0; n < 40 && !(landed && turned); n++) {
      const b = fight(`thrust${n}`), points = of(b, 'm').mana, hp = of(b, 'r').hp, from = b.events.length;
      expect(b.legalCommands().filter(c => c.ability === 'mind_thrust').map(c => c.target)).toEqual(['r']);
      b.step({ actor: 'm', ability: 'mind_thrust', target: 'r' });
      const after = b.events.slice(from), save = after.find(e => e.type === 'save');
      expect(of(b, 'm').mana).toBe(points - 1);
      expect(save).toMatchObject({ target: 'r', stat: 'intelligence', difficulty: 11 + Fighting.statMod(of(b, 'm').intelligence) });
      // What it costs is the foe's hit points and what its guard took of it (a cutpurse on guard: Pools, OR-11181).
      const told = after.find(e => e.type === 'damage' && e.target === 'r');
      const harm = hp - of(b, 'r').hp + (told?.type === 'damage' ? told.modifiers?.kept?.barrier ?? 0 : 0);
      if (save?.type === 'save' && save.success) { turned = true; expect(harm).toBe(0); }
      else { landed = true; expect(harm).toBeGreaterThanOrEqual(1); expect(harm).toBeLessThanOrEqual(10); }
      expect(of(b, 'r').statuses.map(s => s.id)).toEqual([]);
    }
    expect([landed, turned]).toEqual([true, true]);
  });
  it('is no move with no point left, and Empathy never one in a fight', () => {
    const b = fight('thrust0');
    expect(b.legalCommands().some(c => c.ability === 'empathy')).toBe(false);
    expect(fight('thrust0', 0).legalCommands().some(c => c.ability === 'mind_thrust')).toBe(false);
  });
});
