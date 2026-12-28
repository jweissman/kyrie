import { describe, expect, it } from 'bun:test';
import { CombatTelling } from '../../src/ui/combat-telling';
import type { BattleState, CombatEvent } from '../../src/model';

// Every blow of a turn told with what it did, and nothing told that did not happen (cold play 3, CL-13 and CL-17): the
// barrow ghoul's routine (claws, claws, bite) had been told by its first blow alone and the harm of the others taken as
// told ("for 6 … takes 2" for 10 lost; "the claws miss Wenna" for 2 lost); a blow that landed and did no harm (a 1 on
// the die, a tenth turned aside and floored) had read as a hit whose number was lost.
const state = { combatants: [{ id: 'g', name: 'the keeper of the vault', team: 'goblins',
  equipment: { weapon: { id: 'bite', name: 'bite', natural: true } } },
{ id: 'w', name: 'Wenna', team: 'fighters', equipment: { weapon: { id: 'longsword', name: 'longsword' } } }] } as unknown as BattleState;
const blow = (weapon: string, success: boolean, damage?: { amount: number; hp: number },
  profile?: { name: string; natural: boolean }): CombatEvent[] => [
  { type: 'attack', turn: 2, actor: 'g', target: 'w', die: success ? 15 : 3, need: 10, toHit: 2, armorClass: 6, weapon,
    ...profile ? { weaponName: profile.name, natural: profile.natural } : {},
    success, critical: false },
  ...damage ? [{ type: 'damage', turn: 2, actor: 'g', target: 'w', rolled: damage.amount || 1, amount: damage.amount,
    hp: damage.hp, damageType: 'slashing' } as const] : []];
const told = (...blows: CombatEvent[][]) => CombatTelling.exchanges([{ type: 'action', turn: 2,
  command: { actor: 'g', ability: 'melee', target: 'w' } }, ...blows.flat()], state)[0]!.text;
const sum = (text: string) => [...text.matchAll(/for (\d+)/g)].reduce((n, m) => n + Number(m[1]), 0);

describe('every blow of a turn told', () => {
  it('tells each blow of a routine by its own weapon and its own harm', () => {
    const text = told(blow('claws', true, { amount: 6, hp: 8 }), blow('claws', false),
      blow('bite', true, { amount: 4, hp: 4 }));
    expect(text).toBe('The claws of the keeper of the vault catch Wenna, for 6. The claws of the keeper of the vault miss'
      + ' Wenna. The bite of the keeper of the vault catches Wenna, for 4.');
    expect(sum(text)).toBe(10);
  });
  it('does not take a later blow\'s harm as told by a first that missed', () => {
    const text = told(blow('claws', false), blow('claws', false), blow('bite', true, { amount: 2, hp: 2 }));
    expect(text).toMatch(/miss Wenna\. The bite .* catches Wenna, for 2\./);
    expect(sum(text)).toBe(2);
  });
  it('says a blow that landed and did no harm did none', () => {
    expect(told(blow('claws', true, { amount: 0, hp: 9 })))
      .toBe('The claws of the keeper of the vault catch Wenna, to no harm.');
  });
  it('tells a non-primary weapon by its captured profile, not a catalog lookup', () => {
    expect(told(blow('campaign_blade', true, { amount: 1, hp: 5 }, { name: 'Moonlit Sabre', natural: false })))
      .toBe('The keeper of the vault hits Wenna with the moonlit sabre, for 1.');
  });
  // A state a blow would have laid, held off, is said of the blow (cold play 5, CL-37: "The old buck rat is not
  // stunned." after a blow that was not told trying to stun it). "It shrugs off the frozen" had been said of one.
  it('says a state held off as the blow\'s', () => {
    const save = (against: string) => ({ type: 'save', turn: 2, actor: 'g', target: 'w', rolled: 15, difficulty: 10,
      success: true, against }) as unknown as CombatEvent;
    for (const state of ['stunned', 'frozen']) {
      expect(told([...blow('claws', true, { amount: 3, hp: 6 }), save(state)]))
        .toContain(state === 'frozen' ? 'Wenna does not freeze.' : `Wenna is not ${state} by it.`);
    }
  });
  // A blow on one marked as prey (Hunter's Mark: 1d8 more, its hook's own harm) is one number, the one the world
  // applied: the careful reader's cold run of 24 December read "hits for 3 … is hurt, for 1" and could not tell what
  // the world did (OR-9894).
  it('tells a blow and the harm its landing brought on as one number', () => {
    const hook = { type: 'damage', turn: 2, actor: 'w', target: 'w', rolled: 8, amount: 8, hp: 0,
      damageType: 'true' } as const;
    const text = told([...blow('claws', true, { amount: 4, hp: 8 }), hook]);
    expect(text).toBe('The claws of the keeper of the vault catch Wenna, for 12.');
    expect(text).not.toMatch(/is hurt/);
    // Harm of a kind of its own is still told by its kind.
    const fire = { ...hook, damageType: 'fire', amount: 3, rolled: 3, hp: 5 } as const;
    expect(told([...blow('claws', true, { amount: 4, hp: 8 }), fire])).toMatch(/for 4\. Wenna takes 3 fire damage\./);
  });
});
