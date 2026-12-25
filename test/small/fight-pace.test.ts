import { describe, expect, it } from 'bun:test';
import { ChoiceList } from '../../src/presentation/choice-list';
import { FightHand } from '../../src/frame/fight-hand';
import type { CombatScreen } from '../../src/presentation/screen-types';

// The fight's pace is acts like any other, with ids and commands (CN-04, CN-06): "Let … fight this turn" and "Press on
// to the end" had been the page's own buttons, outside the contract, so they could not go in the hand as rows. The
// fight is fought on once the company has made its opening choice, or when it is as good as won.
const fighter = (id: string, hp: number, maxHp = 10) => ({ id, name: id, line: '', hp, maxHp, mana: 0, maxMana: 0,
  statuses: [], acting: false, down: hp <= 0 });
const fight = (foe: number, ally: number, ours = true) => ({ turn: 1, actor: 'wynn', actorName: 'Wynn', ours,
  outcome: null, round: 1, foes: [fighter('rat', foe)], allies: [fighter('wynn', ally)], abilities: [] }) as unknown as
  CombatScreen;
const pace = (c: CombatScreen) => ChoiceList.combat(c).find(s => s.id === 'pace')?.choices
  .map(x => [x.id, x.command, x.label]);

describe('the fight\'s pace', () => {
  it('lets the one whose turn it is fight it, by its own command', () => {
    expect(pace(fight(10, 10))).toEqual([['fight:auto', 'fight:auto', 'Let Wynn fight this turn']]);
  });
  it('offers to press on to the end when the fight is as good as won', () => {
    expect(pace(fight(4, 9))?.map(x => [x[0], x[2]])).toEqual([['fight:auto', 'Let Wynn fight this turn'],
      ['fight:through', 'Press on to the end']]);
    expect(pace(fight(4, 4))?.map(x => x[0])).toEqual(['fight:auto']);
  });
  it('offers to fight on once the company has made its opening choice, whatever the foes have done (OR-10893)', () => {
    const told = (...actors: string[]) => ({ ...fight(10, 6), exchanges: actors.map((actor, n) => ({ n, actor, text: '' })) }) as unknown as CombatScreen;
    expect(pace(told('rat'))?.map(x => x[0])).toEqual(['fight:auto']);
    expect(pace(told('rat', 'wynn'))?.at(-1)).toEqual(['fight:through', 'fight:through', 'Fight on']);
  });
  // The owner, 24 December: "Why is 'flee' ever ranked above abilities?" (OR-11154): the fighter's own moves by name
  // under the blow, and the way out of a grave fight last of all.
  it('stands under the blow and a move of the fighter\'s own, the way out after them all', () => {
    const move = (id: string) => ({ id, label: id, tone: 'ability' as const, command: id });
    const section = (id: string, ids: string[]) => ({ id, title: id, tone: 'ability' as const, glyph: '', choices: ids.map(move) });
    const sections = (pace: string[]) => [section('strike', ['strike']), section('away', ['flee']),
      section('abilities', ['a1']), section('spells', ['s1']), section('other', ['defend']), section('pace', pace)];
    const before = FightHand.of(sections(['fight:auto'])).levels, after = FightHand.of(sections(['fight:auto', 'fight:through'])).levels;
    expect(before[FightHand.top]![0]!.rows.map(r => r.id)).toEqual(['strike', 'a1', 's1', FightHand.more]);
    expect(before[FightHand.rest]![0]!.rows.map(r => r.id)).toEqual(['flee', FightHand.kindId('other'), 'fight:auto', FightHand.back]);
    expect(after[FightHand.top]![0]!.rows.map(r => r.id)).toEqual(['strike', 'a1', 'fight:through', FightHand.more]);
    expect(after[FightHand.rest]![0]!.rows.map(r => r.id)).toEqual([FightHand.kindId('spells'), 'flee', FightHand.kindId('other'), FightHand.back]);
    expect(after.other![0]!.rows.map(r => r.id)).toEqual(['defend', 'fight:auto', FightHand.back]);
  });
  it('is nothing when it is not the company\'s turn', () => {
    expect(pace(fight(10, 10, false))).toBeUndefined();
  });
});
