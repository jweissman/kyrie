import { describe, expect, it } from 'bun:test';
import { Sockets } from '../src/campaign/sockets';
import { CombatProjection } from '../src/combat-projection';
import { CreatureStore } from '../src/creature-store';
import { ItemCatalog } from '../src/item-catalog';
import type { CombatEvent, Fighter } from '../src/model';
import { HeavyBlow } from '../src/heavy-blow';
import { Positions } from '../src/rules/positions';
import { HallPack } from '../src/survival/hall-pack';
import { Shots, type Shot } from '../src/rules/shots';
import { adept, foe, trial } from './support/spell-trial';

const { canon } = ItemCatalog;
const charm = (kind: string): Shot => canon.get(kind).socket!;
// Magic Missile by one of the first level, a single dart, at the second of three foes: two in the press and one behind.
const cast = (shot?: Shot, { placed = false, level = 1, spell = 'magic_missile' } = {}) => {
  const mage: Fighter = { ...adept([spell], level), ...shot && { shots: { [spell]: shot } } };
  const foes = [foe('a'), foe('b'), { ...foe('c'), rank: 'rear' as const }], { cast: does, context } = trial(mage, foes);
  Object.assign(context, { placed });
  does(spell, 'b');
  const struck = context.events.flatMap(e => e.type === 'damage' ? [[e.target, e.amount] as const] : []);
  return { foes, struck, events: context.events as CombatEvent[],
    where: foes.map(f => Positions.zone(f, context.fighters)) };
};

// What a charm in a spell's socket does in a fight by turns (DR-710, OR-14297), by its values and never by its name.
describe('a charm in the socket of a spell', () => {
  it('throws back whoever is harmed, out of the press, and a blow they had gathered is lost', () => {
    const { foes, struck, events, where } = cast(charm('rams_horn'));
    expect(struck.map(([id]) => id)).toEqual(['b']);
    expect(where).toEqual(['press', 'goblins', 'goblins']);
    const all = [foes[1]!, adept([])];
    foes[1]!.windup = { actor: 'b', ability: 'onslaught', target: 'mage' };
    expect(HeavyBlow.broken(all, events).map(f => f.id)).toEqual(['b']);
  });
  it('goes on whole to the first behind whoever it struck, and to nobody where nobody is', () => {
    expect(cast(charm('long_needle')).struck.map(([id]) => id)).toEqual(['b', 'c']);
    const mage: Fighter = { ...adept(['magic_missile'], 1), shots: { magic_missile: charm('long_needle') } };
    const { cast: does, context } = trial(mage, [foe('a'), foe('b')]);
    does('magic_missile', 'b');
    expect(context.events.filter(e => e.type === 'damage')).toHaveLength(1);
  });
  it('springs on to the next of the others, with half the harm', () => {
    const { struck } = cast(charm('looking_glass'));
    expect(struck.map(([id]) => id)).toEqual(['b', 'c']);
    expect(struck[1]![1]).toBeLessThanOrEqual(2);
    expect(struck[0]![1]).toBeGreaterThanOrEqual(2);
  });
  it('does so for each dart of a volley', () => {
    expect(cast(charm('looking_glass'), { level: 5 }).struck.map(([id]) => id)).toEqual(['b', 'c', 'b', 'c', 'b', 'c']);
  });
  it('is left to whoever says who stands where, as a hall does', () => {
    const { struck, where } = cast({ back: 1, through: 1, springs: 1 }, { placed: true });
    expect([struck.length, where]).toEqual([1, ['press', 'press', 'goblins']]);
  });
  it('is refused in words where it could do nothing for a spell', () => {
    const { creature } = HallPack.mage(['rams_horn', 'long_needle']), store = new CreatureStore(canon, [creature]);
    const { id } = creature, [horn, needle] = ['rams_horn', 'long_needle'].map(kind =>
      creature.state.inventory!.find(i => i.definition === kind)!.id);
    Sockets.stands(store, id, 'web', 1);
    expect(() => { Sockets.sets(store, id, horn!, 1); })
      .toThrow('Web harms nobody, and there is nothing for the Ram\'s Horn to change');
    Sockets.stands(store, id, 'burning_hands', 1);
    expect(() => { Sockets.sets(store, id, needle!, 1); })
      .toThrow('Burning Hands falls on all it reaches at once, and there is no one shot for the Long Needle to send on');
    Sockets.sets(store, id, horn!, 1);
    expect(CombatProjection.fighter(canon, store.get(id), 'fighters').shots).toEqual({ burning_hands: { back: 3 } });
    Sockets.draws(store, id, horn!);
    expect(CombatProjection.fighter(canon, store.get(id), 'fighters').shots).toBeUndefined();
  });
  it('is neither sold nor found, nor lost by a fight', () => {
    for (const kind of canon.ids.filter(k => canon.get(k).socket)) { expect(Shots.valid(charm(kind))).toBe(true); }
    const { creature } = HallPack.mage(), fighter = CombatProjection.fighter(canon, creature, 'fighters');
    expect(CombatProjection.creature(fighter, creature).state.sockets).toEqual(creature.state.sockets);
  });
});
