import { describe, expect, it } from 'bun:test';
import { Duels } from '../scripts/balance/duels';
import { FirstSpells } from '../src/creation/first-spells';
import { Canon } from '../src/canon/canon';
import { Progression } from '../src/handbook/progression';
import { Callings } from '../src/ports/callings';

// The loops among who beats whom (the owner, 28 December: "can we have longer, ideally 5-node graphs of rps-like
// loops"; OR-10499): no calling's path is the best of all, since each of these five is beaten by another of them. The
// instrument is scripts/balance/duels.ts; here only the links of the kept loop are fought, not the whole table. These
// five since the callings' own powers go to the twentieth level and a cure burns the undead (DR-608): over 200 fights
// each beats the next 58, 75, 71, 73 and 63 times in 100. The five before (lightbringer, strong_willed, wildcaller,
// thief, conjurer) keep a loop of three: the lightbringer beats the strong-willed, who beats the wildcaller, who beats
// the lightbringer (55, 79, 69); the conjurer beats none of the other four since.
const unbeaten = (level: number, loop: string[], school?: string) => {
  const by = new Map(Duels.contenders('paths', level, 'warrior').map(c => [c.id, c]));
  if (school) { by.get(school)!.asked!.spells = FirstSpells.picks(school, FirstSpells.own('mage')); }
  return loop.filter((a, i) => {
    const b = loop[(i + 1) % loop.length]!;
    return Duels.table([by.get(a)!, by.get(b)!], 48).get(a)!.get(b)! <= 0.5;
  });
};
describe('a loop of five paths at the sixth level', () => {
  it('has each beat the next more often than not', () => {
    expect(unbeaten(6, ['brave', 'toughness', 'wildcaller', 'discipline', 'oceanist'])).toEqual([]);
  });
});
// Give the illusionist the book offered at creation. Over two hundred fights per pair the tough warrior
// wins 65.5% against that book and the illusionist wins 57.5% against the lightbringer.
describe('a warrior, a mage and a cleric at the third level', () => {
  it('go round: the tough beats the illusionist, the illusionist the lightbringer, the lightbringer the tough', () => {
    expect(unbeaten(3, ['toughness', 'illusionist', 'lightbringer'], 'illusionist')).toEqual([]);
  });
});
describe('what armour turns', () => {
  it('is one kind of wound for each kind of armour, so that no weapon is the best against all', () => {
    const turned = Object.values(Canon.conditions).filter(c => c.turnedBy).map(c => [c.trigger, c.turnedBy]);
    expect(new Map(turned as [string, string][])).toEqual(new Map([['piercing', 'metal'], ['bludgeoning', 'leather'],
      ['slashing', 'cloth']]));
  });
});
describe('a calling\'s trail', () => {
  it('begins with no more than four techniques beside its guard, and gains something at least every three levels', () => {
    const heavy = Object.entries(Callings.table()).filter(([, c]) => c.playable
      && c.abilities.filter(a => a !== 'defend').length > 4).map(([id]) => id);
    expect(heavy).toEqual([]);
    expect(Progression.problems()).toEqual([]);
  });
});
describe('great staves', () => {
  const beats = (as: string, level: number, [a, b]: [string, string], duels = 24) => {
    const borne = new Map(Duels.contenders('weapons', level, as).map(c => [c.id, c]));
    return Duels.table([borne.get(a)!, borne.get(b)!], duels).get(a)!.get(b)!;
  };
  it('are each the best for somebody: the Long Hour for a mage, the Closed Circle for a cleric, Power for a mystic', () => {
    expect(beats('mage', 6, ['staff_of_the_long_hour', 'staff_of_power'])).toBeGreaterThan(0.5);
    // Read over four hundred: the two are near for a cleric (206 of them), and a hundred came to a tie.
    expect(beats('cleric', 3, ['staff_of_the_closed_circle', 'staff_of_power'], 400)).toBeGreaterThan(0.5);
    expect(beats('mystic', 6, ['staff_of_power', 'staff_of_the_long_hour'])).toBeGreaterThan(0.5);
  });
});
