import { describe, expect, it } from 'bun:test';
import { WeaknessCensus } from '../../scripts/census/weakness';
import { Battle } from '../../src/arena';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { Content } from '../../src/content';
import { Handbooks } from '../../src/handbook/handbooks';
import { CatalogContext } from '../../src/item-catalog';
import { KindDefenses } from '../../src/kind-defenses';
import { ChoiceList } from '../../src/presentation/choice-list';
import { CombatModel } from '../../src/ui/combat-model';
import type { EffectContext } from '../../src/effects';
import { HarmProbe } from '../support/harm-probe';

// What a foe is the worse for is told where the player can act on it (the owner, 25 December: every kind of harm a
// critical use; OR-9245's foe whose weakness is learned). Over every kind the world places: what is said of it is
// what the harm does; one who knows its kind says each weakness in the fight's first frame (the dead by rites, beasts
// by woodcraft, the rest by lore); the spell's own row says "vulnerable" of the one it would hurt more, before the
// cast; and its page in the book says each in its Resists line, its own and what its nature gives it (OR-11411), or
// in its Kinds line where the weakness is its material's or its element's.
const placed = WeaknessCensus.kinds(), weak = placed.filter(k => k.told.worse.length);
const harms = [...new Set(weak.flatMap(k => k.told.worse))];
describe('what a foe is the worse for, told', () => {
  it('is what the harm does to it: every placed kind, every kind of harm', () => {
    expect(weak.length).toBeGreaterThan(40);
    const wrong = placed.flatMap(k => harms.filter(type => k.told.worse.includes(type)
      !== KindDefenses.mitigate(k.fighter, { amount: 20, bonus: 0, type }, {} as EffectContext).amount > 20)
      .map(type => `${k.id} ${type}`));
    expect(wrong).toEqual([]);
  });
  it('is said in the first frame by one who knows the kind, each harm by name', () => {
    const one = (calling: string) => Object.assign(HarmProbe.content.character(calling as never, 'h', 'fighters', 'human'),
      { wisdom: 14, intelligence: 14 });
    const knowers = { undead: one('cleric'), beast: one('ranger'), other: one('mage') };
    // One kind for each thing there is to say (who knows it, and the harms named): fifty kinds say twenty things.
    const each = [...new Map(weak.map(k => [`${k.type} ${k.told.worse.join(' ')}`, k])).values()];
    expect(each.length).toBeGreaterThan(12);
    const unsaid = each.flatMap(k => {
      const hero = k.type === 'undead' ? knowers.undead : k.type === 'beast' ? knowers.beast : knowers.other;
      const battle = new Battle({ id: 'told', combatants: [hero, { ...k.fighter, id: 'foe', team: 'goblins' }],
        abilities: Content.abilities }, 'told');
      const said = (CombatModel.build(battle).known ?? []).join(' ');
      return /are the worse for /.test(said) && k.told.worse.every(type => said.includes(type)) ? [] : [k.id];
    });
    expect(unsaid).toEqual([]);
  });
  it('is said on the row of the spell that answers it, before the cast, and not of a kind it does not hurt more', () => {
    const row = (spell: string, kind: string, calling: string) => {
      const foe = { ...HarmProbe.content.creature(kind, 'foe', 'goblins', 1), abilities: ['wait'] };
      const battle = new Battle({ id: 'row', combatants: [HarmProbe.caster(calling, spell), foe],
        abilities: Content.abilities }, 'a', 200);
      for (let i = 0; i < 40 && battle.state.actor !== 'caster'; i++) {
        battle.step(battle.legalCommands().find(x => x.ability === 'wait') ?? battle.chosen());
      }
      return JSON.stringify(ChoiceList.combat(CombatModel.build(battle)).find(s => s.id === 'spells'));
    };
    const answers = [['magic_missile', 'spirit', 'mage', 'zombie'], ['thunderclap', 'bat', 'mage', 'rat'],
      ['smite', 'zombie', 'cleric', 'wolf']] as const;
    for (const [spell, kind, calling, neutral] of answers) {
      expect([spell, row(spell, kind, calling).includes('vulnerable')]).toEqual([spell, true]);
      expect([spell, row(spell, neutral, calling).includes('vulnerable')]).toEqual([spell, false]);
    }
  });
  it('is said on its page in the book: its own and its nature\'s in one line, its material\'s among its kinds', () => {
    const books = new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon);
    const pages = new Map(books.books.flatMap(b => Handbooks.all(b.sections)).map(e => [e.id, e]));
    const line = (id: string, part: 'Resists' | 'Kinds') => part === 'Resists'
      ? Object.fromEntries(pages.get(`species:${id}`)?.facts ?? []).Resists ?? ''
      : Object.fromEntries(pages.get(`species:${id}`)?.parts ?? []).Kinds ?? '';
    const whole = weak.filter(k => !k.id.includes('/'));
    expect(whole.length).toBeGreaterThan(20);
    expect(whole.flatMap(k => k.told.worse.filter(type => !line(k.id, 'Resists').includes(`${type} takes `))
      .map(type => `${k.id} ${type}`))).toEqual([]);
    expect(line('spirit', 'Resists')).toContain('force takes 50% more');
    expect(line('zombie', 'Resists')).toBe('radiant takes 100% more');
    expect(line('wolf', 'Resists')).toBe('');
    // A golem's material and an elemental's element, each in a sentence of its own.
    for (const [of, word, harm] of [['golem', 'Iron', 'lightning'], ['golem', 'Glass', 'sonic'],
      ['elemental', 'Crystal', 'sonic'], ['elemental', 'Wood', 'fire']] as const) {
      expect(line(of, 'Kinds')).toMatch(new RegExp(`${word}: [^.]*hurt by [^.;]*${harm}`));
    }
  });
});
