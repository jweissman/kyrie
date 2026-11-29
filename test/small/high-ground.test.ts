import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { Effects } from '../../src/effects';
import { Environment } from '../../src/campaign/environment';
import { Tiny } from '../support/tiny';
import type { Fighter } from '../../src/model';

// High ground (OR-2630): a place's height gives a fight its one bit of ground, the SRD's higher ground at this scale,
// +1 to whoever holds it; "Take the high ground" is everyone's move where a stair, a ladder, a shaft, a climb or an
// incline meets the place, and takes it from whoever held it. The fight stays abstract: one height, never a grid.
const c = new Content('height');
// Fought where the place has a height, everyone in it has the move, as Battle.encounter gives it.
const hardy = (f: Fighter, ground?: string): Fighter => ({ ...f, hp: 300, maxHp: 300,
  ...ground ? { abilities: [...f.abilities, 'take_high_ground'] } : {} });
const fight = (ground?: string) => new Battle({ id: 'height', combatants: [hardy(c.character('warrior', 'w', 'fighters'),
  ground), hardy(c.character('warrior', 'k', 'goblins'), ground)], abilities: Content.abilities }, 'height');
const turn = (b: Battle, who: string) => {
  for (let n = 0; b.state.actor !== who && n < 10; n++) {
    const legal = b.legalCommands();
    b.step(legal.find(x => x.ability === 'wait') ?? legal.find(x => x.ability === 'defend') ?? legal[0]!);
  }
};
const holds = (b: Battle, id: string) => b.state.combatants.find(f => f.id === id)!.statuses.some(s => s.id === 'high_ground');

describe('the high ground', () => {
  it('is no move where the place has no height', () => {
    const b = fight();
    turn(b, 'w');
    expect(b.legalCommands().some(x => x.ability === 'take_high_ground')).toBe(false);
  });
  it('is taken where a stair meets the place: a point surer of every blow, held by one at a time', () => {
    const b = fight('stair');
    turn(b, 'w');
    const before = Effects.modifiers(b.state.combatants.find(f => f.id === 'w') as Fighter).toHit ?? 0;
    b.step({ actor: 'w', ability: 'take_high_ground', target: 'w' });
    expect(holds(b, 'w')).toBe(true);
    expect(Effects.modifiers(b.state.combatants.find(f => f.id === 'w') as Fighter).toHit ?? 0).toBe(before + 1);
    turn(b, 'k');
    expect(b.legalCommands().some(x => x.ability === 'take_high_ground')).toBe(true);
    b.step({ actor: 'k', ability: 'take_high_ground', target: 'k' });
    expect([holds(b, 'w'), holds(b, 'k')]).toEqual([false, true]);
  });
  it('reads the height from the ways that meet where the company stands, never a tag', async () => {
    const t = await Tiny.start(`
  Place hall "the hall" is room at 0, 0.
  Place gallery "the gallery" is room at 0, 1.
  Place yard "the yard" is room at 1, 0.
  Passage up "the stair" is stair between hall and gallery.
  Passage out "the door" is door between hall and yard.
  Company party "You" of 1 at hall.
  Goal false.`, { horizon: [], party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
    const world = t.session.campaign.world;
    expect(Environment.ground(world, 'party')).toEqual({ ground: 'stair' });
    expect(Environment.ground(world, 'nobody')).toEqual({});
  });
});
