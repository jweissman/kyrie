import { describe, expect, it } from 'bun:test';
import { AbilityUse } from '../../src/ability-use';
import { Canon } from '../../src/canon/canon';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { FieldUse } from '../../src/campaign/field-use';
import { MechanicsText } from '../../src/presentation/mechanics-text';
import { Creation } from '../../src/rules/creation';
import { Expressions } from '../../src/rules/expressions';
import { SpellSelection } from '../../src/rules/spell-selection';
import { Advancement } from '../../src/rules/advancement';
import { CombatProjection } from '../../src/combat-projection';
import { Fighting } from '../../src/rules/fighting';
import { Spellcasting } from '../../src/rules/spellcasting';
import { TraitPerks } from '../../src/rules/trait-perks';
import { Traits } from '../../src/ports/traits';
import type { Creature } from '../../src/creature';
import type { EffectContext } from '../../src/effect-context';
import type { Trait } from '../../src/rules/catalog-schema';

// Whim, oneiromancy's first wish (the owner, 25 December: "'whims' -- tiny limited wishes -- as early capabilities";
// OR-9691; doc/design/oneiromancy-2026-12-25.md): a cantrip its caster never learned, drawn by the cast and not
// chosen, of either tradition; one a night, given back by a night's sleep and by no shorter rest; and secret, in no
// spellbook, so that nothing but a grant gives it.
const whim = Content.abilities.find(a => a.id === 'whim')!;
const six = ['ray_of_frost', 'flare', 'gust', 'thorn_whip', 'sunmark', 'minor_life_drain'];
class Whims {
  // A warrior, who casts nothing, wishing at a foe: the cantrip the cast drew, and the two of them after.
  static cast(seed: string) {
    const content = new Content(seed), who = content.character('warrior', 'w', 'fighters', 'human');
    const foe = content.character('warrior', 'f', 'goblins', 'human'), expressions = new Expressions(seed);
    who.abilities.push('whim');
    const context: EffectContext = { actor: who, fighters: [who, foe], turn: 1, events: [], content, abilities: [],
      retreat: false, location: null, expressions, resisting: new Map() };
    AbilityUse.perform(whim, 'f', expressions, context);
    const drawn = context.events.flatMap(e => e.type === 'action' && 'ability' in e.command ? [e.command.ability] : []);
    return { who, foe, drawn, context, expressions };
  }
}
// A warrior come to the second level, with a perk to take.
const second = (more: Partial<Creature>): Creature => {
  const c = { ...new Content('whims').createCreature(ItemCatalog.canon, 'dreamer', { raceId: 'human', classId: 'warrior' }),
    ...more };
  c.state.experience = Advancement.threshold(2);
  Advancement.train(c, 'whims');
  return c;
};
describe('Whim', () => {
  it('casts on the foe it is aimed at a cantrip its caster never learned, drawn by the cast', () => {
    const casts = Array.from({ length: 48 }, (_, i) => Whims.cast(`whim:${i}`));
    for (const { drawn, who } of casts) {
      expect([drawn.length, drawn[0], six.includes(drawn[1]!)]).toEqual([2, 'whim', true]);
      expect(who.abilities).not.toContain(drawn[1]);
    }
    // Each of the six comes to someone, and the same cast draws the same.
    expect([...new Set(casts.map(c => c.drawn[1]))].sort()).toEqual([...six].sort());
    expect(Whims.cast('whim:7').drawn).toEqual(casts[7]!.drawn);
    // Of both traditions, and none the caster's calling could learn: a warrior dazzles, marks, drains.
    expect(six.every(id => Canon.abilities[id]!.spell!.level === 0)).toBe(true);
    expect(new Set(six.map(id => Canon.abilities[id]!.spell!.tradition))).toEqual(new Set(['arcane', 'divine']));
    const told = casts.flatMap(c => c.context.events.flatMap(e => e.type === 'status' ? [e.detail] : []));
    expect(told).toEqual(expect.arrayContaining(['dazzled', 'sunmarked']));
    expect(casts.some(c => c.foe.hp < c.foe.maxHp)).toBe(true);
  });
  it('is one a night: spent, it is refused; six hours\' rest does not give it back, and a night does', () => {
    const { who, context, expressions } = Whims.cast('whim:night');
    expect(who.daily?.used).toEqual({ whim: 1 });
    expect(() => AbilityUse.perform(whim, 'f', expressions, context)).toThrow();
    const content = new Content('whim:rest'), { shelteredRest } = Canon.rules.combat.ids;
    for (const [kind, back] of [['rest', false], ['night', true]] as const) {
      const c = content.createCreature(ItemCatalog.canon, 'h', { raceId: 'human', classId: 'warrior' });
      c.state.daily = { used: { whim: 1 } };
      const store = new CreatureStore(ItemCatalog.canon, [c]);
      FieldUse.perform(store, ['h'], { ability: shelteredRest, caster: 'h', target: 'h', seed: 's', service: 'recover',
        recovery: { kind, day: 1 } });
      expect([kind, store.get('h').state.daily?.used?.whim === undefined]).toEqual([kind, back]);
    }
    expect(MechanicsText.ability(whim)).toEqual({ details: ['An arcane cantrip.',
      'Once a night: a night\'s sleep gives it back, and no shorter rest.'],
    summary: 'On one enemy, one of these spells, drawn at random and cast at no cost: '
        + 'Ray of Frost / Flare / Gust / Thorn Whip / Sunmark / Minor Drain.' });
  });
  it('is in no spellbook, so no draw, pick or foe\'s preparation takes it; without the word it would be in each', () => {
    // Of the illusion school: an illusionist's own cantrips are its school's, and a foe prepares every cantrip of the
    // art.
    const illusionist = Canon.traits.illusionist as Trait, first = (options: string[]) => options[0]!;
    const taken = () => [Creation.spellbook('arcane', 0), Creation.spellbook('arcane', 0, 'illusion'),
      SpellSelection.prepare(illusionist, 5, first)].map(ids => ids.includes('whim'));
    expect(taken()).toEqual([false, false, false]);
    const spell = Canon.abilities.whim!.spell!;
    delete spell.secret;
    try { expect(taken()).toEqual([true, true, true]); } finally { spell.secret = true; }
  });
  it('comes by Whims, a perk for a life whose trade is dreams, first among those its second level offers', () => {
    const dreamer = second({ backgroundId: 'oneiromancer' });
    expect(Advancement.perks(dreamer).filter(id => !TraitPerks.of(Traits.of(id)))[0]).toBe('whims');
    expect(Advancement.perks(second({ professionId: 'dream_conductor' }))).toContain('whims');
    expect(Advancement.perks(second({ backgroundId: 'farmer' }))).not.toContain('whims');
    expect(Advancement.perks(second({}))).not.toContain('whims');
    Advancement.perk(dreamer, 'whims');
    expect(dreamer.base.abilities).toContain('whim');
    // And a warrior who holds it can cast it in a fight: no slot asked, within its level's reach, its one use ready.
    const fighter = CombatProjection.fighter(ItemCatalog.canon, dreamer, 'fighters');
    expect([fighter.abilities.includes('whim'), Spellcasting.affordable(fighter, whim),
      whim.spell!.level <= Fighting.maxSpellLevel(fighter.level)]).toEqual([true, true, true]);
    // Held already, it is not offered again.
    dreamer.state.advances = { qualities: 0, spells: 0, ...dreamer.state.advances, perks: 1 };
    expect(Advancement.perks(dreamer)).not.toContain('whims');
  });
});
