import { describe, expect, it } from 'bun:test';
import { Battle } from '../../../src/arena';
import { CompanyFight } from '../../../src/company-fight';
import { Content } from '../../../src/content';
import type { Command, CompanyOrder } from '../../../src/model';
import { ChoiceList } from '../../../src/presentation/choice-list';
import { CombatModel } from '../../../src/ui/combat-model';
import { Tactics } from '../../../src/tactics';

// "Company, hold" is a word kept (impatient-presser-v3-8, P125; OR-12801): a company told to hold strikes no blow. It
// had been answered with "Aelric strikes at the white crocodile and misses.", since one with nobody to cover or tend
// did as they would have.
const company = [['a', 'warrior'], ['b', 'bard'], ['c', 'cleric']] as const;
const seeds = Array.from({ length: 12 }, (_, i) => String(i));
const fight = (seed: string): Battle => {
  const b = new Battle({ id: 'bout', combatants: [
    ...company.map(([id, calling]) => new Content(id).character(calling, id, 'fighters', 'human')),
    ...['f0', 'f1'].map(id => new Content(id).creature('zombie', id, 'goblins', 1))], abilities: Content.abilities }, `holds-${seed}`, 60);
  b.you = 'a';
  return CompanyFight.join(b, new Set(['a']));
};
// A fight played out, each choice asked of the player made so; who of the company struck, and what each did.
const played = async (seed: string, choose: (b: Battle) => Command) => {
  const b = fight(seed);
  while (b.acting) {
    if (!b.playerControls(b.acting)) { b.step(b.chosen()); continue; }
    await b.company!.advance(x => Promise.resolve(choose(x)));
  }
  const ours = b.events.flatMap(e => e.type === 'action' && company.some(([id]) => id === e.command.actor) ? [e.command] : []);
  return { ours, struck: b.events.filter(e => e.type === 'attack' && company.some(([id]) => id === e.actor)).length };
};
const word = (order: CompanyOrder) => (b: Battle) => b.offered.find(c => c.ability === `company_${order}`)!;

describe('a company told to hold', () => {
  it('strikes no blow till told to, and stands on guard, covers and tends', async () => {
    const held = await Promise.all(seeds.map(s => played(s, word('hold'))));
    expect(held.reduce((n, f) => n + f.ours.length, 0)).toBeGreaterThan(60);
    expect(held.map(f => f.struck)).toEqual(seeds.map(() => 0));
    expect([...new Set(held.flatMap(f => f.ours.map(c => c.ability)))]).toContain('defend');
    const struck = await Promise.all(seeds.map(s => played(s, word('strike'))));
    expect(struck.every(f => f.struck > 0)).toBe(true);
  });
  it('strikes again where the one who plays lets the fight go on, and the row says so', () => {
    const b = fight('on');
    while (b.acting !== 'a') { b.step(b.chosen()); }
    b.company!.order = 'hold';
    const note = () => ChoiceList.combat(CombatModel.build(b, undefined, undefined, { quick: true }))
      .find(s => s.id === 'pace')!.choices.map(c => c.note);
    expect(note()[0]).toStartWith('the company strikes again');
    b.company!.order = 'strike';
    expect(note()[0]).not.toContain('again');
    expect(Tactics.choose(b.view, b.offered).ability).not.toBe('company_hold');
  });
});
