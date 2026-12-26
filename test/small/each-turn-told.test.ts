import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ToldWalk } from '../support/told-walk';
import { CombatTelling } from '../../src/ui/combat-telling';
import { RoundsTold } from '../../src/ui/rounds-told';
import type { Battle } from '../../src/battle';
import type { BattleState, Command, CombatEvent } from '../../src/model';

// Every turn of a fight told, and every one it struck (OR-10871, OR-10872; the impatient presser of 28 December,
// impatient-presser-v3-4).
const bats = { combatants: [{ id: 'tam', name: 'Tam', team: 'fighters' }, ...['a', 'b', 'c', 'd'].map(id =>
  ({ id, name: 'the bat', raceId: 'bat', team: 'goblins' }))], turn: 0, actor: '', outcome: null } as unknown as BattleState;
const harm = (target: string, amount: number, hp = 0) => [{ type: 'damage', turn: 1, actor: 'tam', target, amount, rolled: amount,
  hp, damageType: 'slashing' }, ...hp ? [] : [{ type: 'death', turn: 1, actor: target }]] as unknown as CombatEvent[];
const swing = (...then: CombatEvent[][]): CombatEvent[] => [
  { type: 'action', turn: 1, command: { actor: 'tam', ability: 'cleave', target: 'a' } },
  { type: 'attack', turn: 1, actor: 'tam', target: 'a', success: true, die: 15, need: 10, rolled: 18, toHit: 3,
    armorClass: 12, weapon: 'axe', critical: false }, ...harm('a', 11), ...then.flat()] as unknown as CombatEvent[];
describe('a swing that strikes several of one name', () => {
  it('tells each of them apart, and each one\'s fall', () => {
    const [t] = CombatTelling.exchanges(swing(harm('b', 10), harm('c', 9), harm('d', 8)), bats), bark = t!.bark ? ` ${t!.bark}` : '';
    expect(t!.text).toBe('Tam uses Cleave on the bat, and it lands, for 11. The bat falls. Another bat takes 10 slashing '
      + 'damage. That bat falls. Another bat takes 9 slashing damage. That bat falls. Another bat takes 8 '
      + `slashing damage. That bat falls.${bark}`);
    expect(t!.parted!.told).toBe(`Tam uses Cleave on the bat, and it lands, for 11. The bat falls. Another bat falls. Another bat falls. Another bat falls.${bark}`);
  });
  it('and one of them alone is only the bat, in every exchange of the fight', () => {
    const told = CombatTelling.exchanges([...swing(harm('b', 3, 4)), ...swing()], bats).map(t => t.text);
    expect(told[0]).toContain('Another bat takes 3 slashing damage.');
    expect(told[1]).not.toMatch(/another/i);
  });
});
const cellar = `
  Place cellar "the cellar" is room indoors.
  Person band "the rats" at cellar { Role "rats". Species rat. Numbers 4. Level 1. Lair cellar. }
  Company party "You" of 2 at cellar.
  Person friend "Aled's company" at cellar { Role "companion". Peaceable. }
  Initially Assert joinedAs(member_party_2, friend). Initially Assert fightsAtYourWord(friend, party).`;
describe('a turn of the company\'s own', () => {
  it('is told first, whatever answers it, at every question of a fight', async () => {
    const t = await Tiny.start(cellar, { horizon: ['conflict'], party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' },
      { name: 'Aled', raceId: 'human', classId: 'warrior' }], pages: true });
    const walk = new ToldWalk(t.journey), asked: Battle[] = [];
    await walk.fought('Attack', (b): Promise<Command> => {
      asked.push(b);
      const legal = b.legalCommands();
      return Promise.resolve(legal.find(x => x.ability === (asked.length < 5 ? 'defend' : 'melee')) ?? legal[0]!);
    });
    expect(asked.length).toBeGreaterThan(2);
    expect(walk.breaches).toEqual([]);
  }, 20000);
  it('is said with all three that answered it', () => {
    const lines = RoundsTold.lines([{ text: 'Aled hits the rat, for 5.', round: 1, actor: 'aled' },
      ...['first', 'second', 'third'].map(n => ({ text: `The rat bites (${n}).`, round: 1, actor: n }))], new Set(['aled']));
    expect([...RoundsTold.fresh(lines)].map(i => lines[i]!.text)).toEqual(['Aled hits the rat, for 5.',
      'The rat bites (first).', 'The rat bites (second).', 'The rat bites (third).']);
  });
});
