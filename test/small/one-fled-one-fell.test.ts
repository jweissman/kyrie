import { describe, expect, it } from 'bun:test';
import { CombatPresenter } from '../../src/presentation/combat-presenter';
import { LineMoments } from '../../src/presentation/line-moments';
import { Narration } from '../../src/presentation/narration';
import type { BattleState, CombatEvent } from '../../src/model';

// A fight fought in one press is told by its turning points, and by what it cost (OR-13155; impatient-presser-v3-10,
// P50): of two centipedes, "The centipede gets away. The fight is won: the centipede has fallen.", and nothing of the
// bite Mabel had of it. One of several is counted, whether it fell or fled.
class Fight {
  static readonly names: Record<string, string> = { you: 'you', hild: 'Hild', a: 'the centipede', b: 'the centipede',
    c: 'the centipede', s: 'the spider' };
  static readonly state = { turn: 1, actor: '', outcome: 'fighters', you: 'you', combatants: Object.entries(this.names)
    .map(([id, name]) => ({ id, name, team: ['you', 'hild'].includes(id) ? 'fighters' : 'goblins', hp: 5, maxHp: 15 })),
  } as unknown as BattleState;
  static told(events: object[]): string {
    const lines = events.map(e => ({ turn: 1, ...e }) as unknown as CombatEvent).map(e =>
      ({ text: CombatPresenter.format(e, this.state), kind: 'fight', ...LineMoments.moment(e, this.state) }));
    return Narration.tidied(lines, true).map(l => l.text).join(' ');
  }
  static bite(target: string, amount: number, hp: number, actor = 'b') {
    return { type: 'damage', actor, target, rolled: amount, amount, hp, damageType: 'poison' };
  }
  static heal(target: string, amount: number, hp: number) { return { ...this.bite(target, amount, hp, target), type: 'heal' }; }
  static fall(actor: string) { return { type: 'death', actor }; }
  static flee(actor: string) { return { type: 'flee', actor, success: true }; }
  static won(beaten: string[]) { return { type: 'end', outcome: 'fighters', reason: 'routed', beaten }; }
}
const bite = Fight.bite.bind(Fight), heal = Fight.heal.bind(Fight), fall = Fight.fall.bind(Fight);
const flee = Fight.flee.bind(Fight), won = Fight.won.bind(Fight);
const blows = [bite('a', 1, 3, 'you'), bite('b', 1, 3, 'you'), bite('c', 1, 3, 'you')];
describe('a fight fought in one press', () => {
  it('says of two of a kind that one fled and the other fell, and what it cost', () => {
    expect(Fight.told([...blows, bite('you', 1, 14), fall('a'), flee('b'), won(['Centipede 1'])]))
      .toBe('One centipede gets away. The fight is won: the other has fallen. It cost you 1 HP (14 left).');
    expect(Fight.told([...blows, bite('you', 1, 14), fall('a'), flee('b'), fall('c'),
      won(['Centipede 1', 'Centipede 3'])])).toBe('One centipede gets away. '
      + 'The fight is won: the other two centipedes have fallen. It cost you 1 HP (14 left).');
  });
  it('counts them apart where others stood by them', () => {
    expect(Fight.told([...blows, bite('you', 1, 14), fall('a'), fall('s'), flee('b'),
      won(['the spider', 'Centipede 1'])])).toBe('One centipede falls. The spider falls. One centipede gets away. '
      + 'The fight is won over the spider and the rest. It cost you 1 HP (14 left).');
  });
  it('tells what each has lost by its end, healing told off, and nothing of who fell in it or is whole', () => {
    expect(Fight.told([...blows, bite('you', 4, 8), bite('hild', 3, 4), heal('you', 2, 10), bite('hild', 1, 3), fall('a'),
      won(['Centipede 1'])]))
      .toBe('The fight is won: the centipede has fallen. It cost you 2 HP (10 left) and Hild 4 (3 left).');
    expect(Fight.told([...blows, bite('you', 4, 8), heal('you', 4, 12), bite('hild', 9, 0), fall('hild'), fall('a'),
      won(['Centipede 1'])]))
      .not.toContain('It cost');
  });
});
