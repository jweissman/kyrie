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
    expect(pace(told('rat', 'wynn'))?.at(-1)).toEqual(['fight:through', 'fight:through', 'Fight on until something changes']);
  });
  // Fighting on had spent the player's turn on a Cleave they had not chosen, and had not said it would (OR-13162); nor
  // how far it goes, on the row itself, beside "Press on to the end" (OR-12267).
  it('says before it is pressed that everyone fights by their own tactics, the player\'s own turn too', () => {
    const acted = { ...fight(10, 6), exchanges: [{ n: 0, actor: 'wynn', text: '' }] } as unknown as CombatScreen;
    expect(ChoiceList.combat(acted).find(s => s.id === 'pace')?.choices.at(-1)?.note)
      .toBe('everyone by their own tactics, you too');
  });
  // An order given at a companion's turn had said "you too", and then the page said "Your turn" (OR-12259).
  it('says of an order to the company whether the player\'s own turn goes with it, and until when', () => {
    const order = (direct: boolean) => ChoiceList.combat({ ...fight(10, 10), company: { direct, order: 'strike' },
      abilities: ['strike', 'hold'].map(x => ({ id: `company_${x}`, name: x, text: '', scope: '', targets: [] })) } as unknown as CombatScreen)
      .find(s => s.id === 'orders')!.choices.map(c => c.note);
    expect(order(false)).toEqual(['Current order · each strikes as they judge best, until it is your turn',
      'no one strikes until it is your turn; each covers the threatened, tends the hurt or stands on guard']);
    expect(order(true).map(n => n!.includes('you too, this turn: '))).toEqual([true, true]);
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
    expect(before[FightHand.rest]![0]!.rows.map(r => r.id)).toEqual(['flee', FightHand.kindId('other'), 'fight:auto']);
    expect(after[FightHand.top]![0]!.rows.map(r => r.id)).toEqual(['strike', 'a1', 'fight:through', FightHand.more]);
    expect(after[FightHand.rest]![0]!.rows.map(r => r.id)).toEqual([FightHand.kindId('spells'), 'flee', FightHand.kindId('other')]);
    expect(after.other![0]!.rows.map(r => r.id)).toEqual(['defend', 'fight:auto']);
  });
  // The rest's own further page had been "More more…" (a blind player, 27 December: OR-12612).
  it('says More… for the rest of the rest', () => {
    const section = (id: string, ids: string[]) => ({ id, title: id, tone: 'ability' as const, glyph: '',
      choices: ids.map(x => ({ id: x, label: x, tone: 'ability' as const, command: x })) });
    const levels = FightHand.of([section('strike', ['strike']), section('away', ['flee']), section('abilities', ['a1', 'a2', 'a3', 'a4']),
      section('spells', ['s1', 's2', 's3', 's4']), section('other', ['defend']), section('orders', ['o1']), section('pace', ['fight:auto'])]).levels;
    const pages = levels[FightHand.rest]!;
    expect(pages.length).toBeGreaterThan(1);
    expect(pages.flatMap(p => p.rows.map(r => r.label)).filter(l => /more/i.test(l))).toEqual(pages.slice(1).map(() => 'More…'));
  });
  it('is nothing when it is not the company\'s turn', () => {
    expect(pace(fight(10, 10, false))).toBeUndefined();
  });
});
