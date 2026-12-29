import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import type { Fighter } from '../../src/model';
import { ChoiceList, type Choice } from '../../src/presentation/choice-list';
import type { CombatScreen } from '../../src/presentation/screen-types';
import { BlowAsked } from '../../src/presentation/blow-asked';
import { CombatModel } from '../../src/ui/combat-model';

// Whom a blow is asked between where several foes are called alike (OR-12810; impatient-presser-v3-8, P17: "Bat 1",
// "Bat 2", "Bat 3" and More…, each at one chance and one harm, and nothing said that the second acts next).
describe('a blow at one of several called alike', () => {
  const rat = (id: string, change: Partial<Fighter> = {}) => ({ ...new Content(id).creature('rat', id, 'goblins', 1), name: 'the rat',
    ...change });
  const screen = (rats: Fighter[]): CombatScreen => {
    const hero = { ...new Content('h').character('warrior', 'hero', 'fighters', 'human'), maxHp: 40, hp: 40 };
    const b = new Battle({ id: 'bout', combatants: [hero, ...rats], abilities: Content.abilities }, 'blow-asked');
    while (b.state.actor !== 'hero') { b.step(b.legalCommands().find(c => c.ability === 'wait') ?? b.chosen()); }
    return CombatModel.build(b, undefined, undefined, { quick: true });
  };
  const blow = (c: CombatScreen): Choice => ChoiceList.all(ChoiceList.combat(c)).find(x => x.id === 'ability:melee')!;
  const rows = (c: CombatScreen) => blow(c).children?.map(r => r.label);
  // Who of them is still to act, in the order given, the hero acting now.
  const order = (c: CombatScreen, ...next: string[]): CombatScreen => ({ ...c, order: ['You', ...next] });
  const three = screen([rat('r1'), rat('r2'), rat('r3')].map(r => ({ ...r, hp: 4, maxHp: 4 })));
  it('is asked of none where nothing tells them apart, and is struck at once', () => {
    const at = blow(order(three));
    expect([at.children, at.command, at.label]).toEqual([undefined, 'melee>r1', expect.stringMatching(/: Rat 1$/)]);
  });
  it('says who of them acts next, one row standing for the rest, each still struck on its own card', () => {
    const at = order(three, 'Rat 2', 'Rat 3');
    expect(rows(at)).toEqual(['Rat 1', 'Rat 2, acting next']);
    const [rest, next] = blow(at).children!;
    expect(rest!.alike!.map(a => [a.id, a.label, a.command])).toEqual([['ability:melee/r3', 'Rat 3', 'melee>r3']]);
    expect([rest!.command, next!.command, next!.alike]).toEqual(['melee>r1', 'melee>r2', undefined]);
  });
  it('says who is hurt, and whom each goes for where they go for more than one', () => {
    const [a, b, c] = three.foes.map(({ intent: _, ...f }) => f);
    const foes = [{ ...a!, hp: 2 }, { ...b!, intent: 'Bite → Wenna' }, { ...c!, intent: 'Bite → you' }];
    expect(rows(order({ ...three, foes }))).toEqual(['Rat 1, badly hurt', 'Rat 2, going for Wenna',
      'Rat 3, going for you']);
    const stout = [{ ...a!, hp: 6, maxHp: 6 }, b!, c!];
    expect(rows(order({ ...three, foes: stout }))).toEqual(['Rat 1, a stout one', 'Rat 2']);
    // By the word its card has and no count (OR-13517), and of two it is said of, the one with less left.
    const hurt = [{ ...a!, hp: 5, maxHp: 20 }, { ...b!, hp: 3, maxHp: 20 }, c!];
    expect(rows(order({ ...three, foes: hurt }))).toEqual(['Rat 1, near death', 'Rat 2, near death, the worst of them', 'Rat 3']);
    expect(rows(order({ ...three, foes: foes.map(f => ({ ...f, hp: 4, intent: 'Bite → you' })) }))).toBeUndefined();
  });
  it('leaves apart those the blow finds differently, and those called by names of their own', () => {
    const targets = [{ id: 'r1', name: 'Rat 1', odds: 0.6 }, { id: 'r2', name: 'Rat 2', odds: 0.8 }, { id: 'r3', name: 'Rat 3', odds: 0.6 }];
    expect(BlowAsked.of(order(three), targets).map(x => [x.t.id, x.alike.length])).toEqual([['r1', 1], ['r2', 0]]);
    const named = { ...three, foes: three.foes.map(({ told: _, ...f }, i) => ({ ...f, name: ['Bask', 'Mik', 'Ulf'][i]! })) };
    expect(BlowAsked.of(order(named), [{ id: 'r1', name: 'Bask' }, { id: 'r2', name: 'Mik' }])).toHaveLength(2);
  });
});
