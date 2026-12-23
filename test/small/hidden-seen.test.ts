import { describe, expect, it } from 'bun:test';
import { ItemCatalog } from '../../src/item-catalog';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { CombatProjection } from '../../src/combat-projection';
import { CombatTelling } from '../../src/ui/combat-telling';
import { Unusable } from '../../src/ui/unusable';
import type { Fighter } from '../../src/model';

// A thief hidden by Smoke Screen who strikes is seen, and the fight says so in the round it happens (OR-8045): Hidden
// had gone with the blow unsaid, and Backstab stood refused "only while hidden" under a note that the company was still
// hidden.
const fight = (seed: string) => {
  const made = new Content(seed).createCreature(ItemCatalog.canon, 'Sable', { raceId: 'human', classId: 'thief', level: 4 });
  const sable: Fighter = { ...CombatProjection.fighter(ItemCatalog.canon, made, 'fighters'), id: 'sable', name: 'Sable' };
  const wolf = { ...new Content(seed).creature('wolf', 'wolf', 'goblins'), hp: 90, maxHp: 90 };
  return new Battle({ id: 'f', combatants: [sable, wolf], abilities: Content.abilities }, seed);
};
const turn = (b: Battle) => { for (let i = 0; i < 20 && b.state.actor !== 'sable'; i++) { b.step(b.chosen()); } };
const sable = (b: Battle) => b.state.combatants.find(f => f.id === 'sable')!;

describe('a thief hidden, who strikes', () => {
  it('is told seen in the round the blow is struck, and Backstab then says why it waits', () => {
    const b = fight('smoke');
    turn(b);
    b.step(b.legalCommands().find(c => c.actor === 'sable' && c.ability === 'smoke_screen')!);
    expect(sable(b).statuses.some(s => s.id === 'hidden')).toBe(true);
    turn(b);
    const from = b.events.length;
    b.step(b.legalCommands().find(c => c.actor === 'sable' && c.ability === 'melee')!);
    expect(sable(b).statuses.some(s => s.id === 'hidden')).toBe(false);
    const told = CombatTelling.exchanges(b.events.slice(from), b.state).map(t => t.text).join(' ');
    expect(told).toContain('Sable is seen.');
    turn(b);
    expect(Unusable.of(b, sable(b)).find(u => u.id === 'backstab')?.why)
      .toBe('only while Hidden, or at an enemy who is blind or helpless');
  });
  it('is not told seen where another lifts a state from them', () => {
    const state = { combatants: [{ id: 'sable', name: 'Sable', team: 'fighters' }, { id: 'ivo', name: 'Ivo', team: 'fighters' }] };
    const told = (actor: string) => CombatTelling.exchanges([{ type: 'remove', turn: 1, actor, target: 'sable', detail: 'hidden' }],
      state as never).map(t => t.text).join(' ');
    expect(told('sable')).toBe('Sable is seen.');
    expect(told('ivo')).toBe('');
  });
});
