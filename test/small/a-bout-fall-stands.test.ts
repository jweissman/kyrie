import { describe, expect, it } from 'bun:test';
import { ItemCatalog } from '../../src/item-catalog';
import { CombatProjection } from '../../src/combat-projection';
import { Content } from '../../src/content';
import { Effects, type EffectContext } from '../../src/effects';
import { Morale } from '../../src/rules/morale';
import type { CombatEvent } from '../../src/model';

// A fall in a bout is the bout's decision (OR-7769). In the oubliette's yard, after two bouts lost, the captain's
// blow brought Aud to nothing, a save against death stood her up at once, and the bout never saw her fall: her next
// blow felled the rider, and the bout was told won. In a bout the fall stands, and the company yields; outside one,
// the company keeps its save. Two fighters and the dice, no world.
const sure = { number: () => 20 } as unknown as NonNullable<EffectContext['expressions']>;
const pair = () => {
  const content = new Content('bout-fall');
  const make = (id: string, team: 'fighters' | 'goblins') => CombatProjection.fighter(ItemCatalog.canon,
    content.createCreature(ItemCatalog.canon, id, { raceId: 'human', classId: 'warrior', level: 2 }), team);
  const aud = make('aud', 'fighters'), captain = make('captain', 'goblins');
  aud.hp = 1;
  return { content, aud, captain };
};
const struck = (bout: boolean) => {
  const { content, aud, captain } = pair(), events: CombatEvent[] = [];
  const context: EffectContext = { actor: captain, fighters: [aud, captain], turn: 1, events, content, abilities: [],
    retreat: false, location: null, expressions: sure, ...bout ? { bout: true } : {} };
  Effects.damage(aud, { amount: 5, type: 'slashing' }, context);
  return { aud, captain, events };
};
describe('a fall in a bout', () => {
  it('stands: no save against death, and the bout is lost by the company', () => {
    const { aud, captain, events } = struck(true);
    expect(events.some(e => e.type === 'revive')).toBe(false);
    expect(Morale.yielded([aud, captain], new Set([aud.id, captain.id]), { events, turn: 1 })).toBe('goblins');
    expect(aud.hp).toBe(1);
  });
  it('outside a bout, the company keeps its save against death', () => {
    const { aud, events } = struck(false);
    expect([aud.hp, events.some(e => e.type === 'revive' && e.detail === 'saved against death')]).toEqual([1, true]);
  });
  // Most of a side, never one fall (OR-8531, the owner, 13 December): a company of three with one down fights on, the
  // fallen staying down; a second down, the company yields, and each fallen is left a little life.
  it('is lost by a side once more than half of it is down, one fallen staying down till then', () => {
    const content = new Content('bout-most');
    const make = (id: string, team: 'fighters' | 'goblins') => CombatProjection.fighter(ItemCatalog.canon,
      content.createCreature(ItemCatalog.canon, id, { raceId: 'human', classId: 'warrior', level: 2 }), team);
    const ours = ['aud', 'wenna', 'aled'].map(id => make(id, 'fighters')), captain = make('captain', 'goblins');
    const all = [...ours, captain], upright = new Set(all.map(f => f.id)), events: CombatEvent[] = [];
    ours[1]!.hp = 0;
    expect([Morale.yielded(all, upright, { events, turn: 1 }), ours[1]!.hp]).toEqual([undefined, 0]);
    ours[2]!.hp = 0;
    expect(Morale.yielded(all, upright, { events, turn: 2 })).toBe('goblins');
    expect([ours[1]!.hp, ours[2]!.hp, events.filter(e => e.type === 'revive').length]).toEqual([1, 1, 2]);
  });
});
