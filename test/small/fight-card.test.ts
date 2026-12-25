import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import type { CombatantRow } from '../../src/presentation/screen-types';
import { CombatModel } from '../../src/ui/combat-model';
import { FightCard } from '../../web/reader/stage/fight-card';

// Whoever is in a fight, friend or foe, by one card (OR-11336, DR-425; the owner, 25 December: "the player card should
// be the same component as the enemy; there should be symmetry"): the same parts in the same order, by what the engine
// gives of each; the bar the hurt's alone, and no foe's hit points in number.
const row = (more: Partial<CombatantRow> = {}): CombatantRow => ({ id: 'x', name: 'Wenna Hale', line: '', hp: 10, maxHp: 10,
  mana: 0, maxMana: 0, statuses: [], acting: false, down: false, ...more });
const drawn = (more: Partial<CombatantRow>, how: { foe?: boolean; dark?: boolean } = {}) =>
  renderToStaticMarkup(createElement(FightCard.Side, { fighters: [row(more)], ...how }));
const words = (html: string) => html.replace(/<[^>]+>/g, '|').replace(/[|\s\u00a0]+/g, ' ').trim();
const parts = /class="(face|about|n|intent|who|state|hp|hurt|points)\b/g;
const shape = (html: string) => [...html.matchAll(parts)].map(m => m[1]);
describe('the one card of whoever is in a fight', () => {
  it('draws a friend and a foe by the same parts, a foe\'s with what it means to do and without its number', () => {
    const [ours, foe] = [drawn({ hp: 4 }), drawn({ hp: 4 }, { foe: true })];
    expect(shape(ours)).toEqual(['face', 'about', 'n', 'who', 'state', 'hp', 'hurt', 'points']);
    expect(shape(foe)).toEqual(['face', 'about', 'n', 'intent', 'who', 'state', 'hp', 'hurt']);
    expect([words(ours), words(foe)]).toEqual(['W Wenna Hale badly hurt 4 of 10', 'W Wenna Hale badly hurt']);
    // A foe's bar goes by its hurt and not its count (the owner, 7 November).
    expect([ours, foe].map(h => /<i style="width:(\d+)%"/.exec(h)?.[1])).toEqual(['40', '45']);
  });
  it('says nothing of the hurt of one who is whole, and of a foe in the dark only whether it stands', () => {
    for (const foe of [false, true]) { expect(drawn({}, { foe })).not.toMatch(/class="(hp|hurt)/); }
    expect(words(drawn({ hp: 4 }, { foe: true, dark: true }))).toBe('W Wenna Hale standing');
    expect(drawn({ hp: 4 }, { foe: true, dark: true })).not.toContain('class="hp"');
    expect(words(drawn({ hp: 0, down: true }, { foe: true, dark: true }))).toBe('W Wenna Hale down');
    // Beaten in a bout, it yields, and is drawn as one beaten (OR-8422).
    expect(drawn({ hp: 1, yielded: true }, { foe: true })).toMatch(/class="fighter down".*yields/);
  });
  it('says what each is where it is known and its name has not said it: the company\'s level, no foe\'s', () => {
    const kit = new Content('card'), b = new Battle({ id: 'bout', combatants: [
      { ...kit.character('thief', 'w', 'fighters', 'human'), name: 'Wenna Hale', level: 2 },
      { ...kit.character('warrior', 'o', 'goblins', 'human'), name: 'the outlaw', level: 3 },
      { ...kit.creature('zombie', 'z', 'goblins', 1), name: 'the zombie' }], abilities: Content.abilities }, 'card');
    const c = CombatModel.build(b, undefined, undefined, { quick: true });
    expect([...c.allies, ...c.foes].map(f => f.line)).toEqual(['level 2 human thief', 'human warrior', '']);
  });
});
