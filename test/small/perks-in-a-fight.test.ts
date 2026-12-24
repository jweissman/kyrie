import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/battle';
import { PerkForms } from '../../src/canon/perk-forms';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { Traits } from '../../src/ports/traits';
import { PerkText } from '../../src/presentation/perk-text';
import { Advancement } from '../../src/rules/advancement';
import { Checks } from '../../src/rules/checks';
import { TraitPerks } from '../../src/rules/trait-perks';
import type { Creature } from '../../src/creature';

// The perks that are their holder's own, in a fight (OR-11094, DR-394): a technique granted, that no thief has by their
// calling; and a one thrown again.
const content = new Content('perks-in-a-fight'), catalog = ItemCatalog.canon;
type Calling = 'thief' | 'warrior' | 'bard' | 'monk' | 'cleric';
const made = (id: string, classId: Calling, perk?: string, hp?: number): Creature => {
  const c = content.createCreature(catalog, id, { raceId: 'human', classId, level: 2 });
  if (perk) { Advancement.bestow(c, perk); }
  if (hp) { c.base.maxHp = Math.max(40, hp); c.state.hp = hp; }
  return c;
};
const fight = (heroes: Creature[], seed = 'fight', kind?: string) => Battle.encounter(
  new CreatureStore(catalog, [...heroes, kind ? content.createCreature(catalog, 'foe', { raceId: kind, level: 2 })
    : made('foe', 'warrior')]),
  [...heroes.map(h => ({ creatureId: h.id, team: 'fighters' as const })), { creatureId: 'foe', team: 'goblins' as const }], { seed });
const until = (b: Battle, actor: string) => {
  while (!b.state.outcome && b.state.actor !== actor) { b.step(b.chosen()); }
};
const able = (b: Battle) => new Set(b.legalCommands().map(c => c.ability));
const use = (b: Battle, ability: string) => b.step(b.legalCommands().find(c => c.ability === ability)!);

describe('a perk that is its holder\'s own', () => {
  it('grants a technique their calling never had: each can be used in a fight by one who holds it, by no one else', () => {
    for (const p of PerkForms.declared()) {
      for (const e of p.effects.filter(x => x.verb === 'grant')) {
        const [without, holder] = [undefined, p.id].map(perk => {
          const b = fight([made('wren', 'thief', perk, 3)]);
          until(b, 'wren');
          return able(b).has(e.target!);
        });
        expect({ perk: p.id, without, holder }).toEqual({ perk: p.id, without: false, holder: true });
      }
    }
  });
  it('Second Wind gets health back once between rests', () => {
    const b = fight([made('wren', 'thief', 'second_breath', 3)]);
    until(b, 'wren');
    use(b, 'second_wind');
    expect(b.events.some(e => e.type === 'heal' && e.target === 'wren')).toBe(true);
    until(b, 'wren');
    expect(able(b).has('second_wind')).toBe(false);
  });
  it('Long Breath gets health back for three turns sat out, and can be had again', () => {
    const b = fight([made('wren', 'thief', 'sits_it_out', 3), made('tam', 'warrior')]);
    until(b, 'wren');
    use(b, 'long_breath');
    until(b, 'wren');
    const own = b.events.filter(e => 'target' in e && e.target === 'wren' || 'actor' in e && e.actor === 'wren');
    const mended = own.flatMap(e => e.type === 'heal' ? [e.amount!] : []).reduce((n, x) => n + x, 0);
    expect(mended).toBeGreaterThan(7);
    expect(own.filter(e => e.type === 'skip').length).toBe(2);
    expect(able(b).has('long_breath')).toBe(true);
  });
  it('Sharp Tongue leaves a foe who loses their temper nobody else to strike', () => {
    const b = fight([made('wren', 'thief', 'sharp_tongue'), made('tam', 'warrior')]);
    until(b, 'wren');
    use(b, 'taunt');
    const angry = b.state.combatants.find(f => f.id === 'foe')!.statuses.some(x => x.id === 'taunted');
    until(b, 'foe');
    const struck = new Set(b.legalCommands().map(c => c.target).filter(t => t === 'wren' || t === 'tam'));
    expect([angry, [...struck]]).toEqual([true, ['wren']]);
  });
  it('Sharp Tongue draws a heavy blow gathered against another off them (OR-3304)', () => {
    let drawn = 0;
    for (let i = 0; i < 12; i++) {
      const b = fight([made('wren', 'thief', 'sharp_tongue', 200), made('tam', 'cleric', undefined, 200)], `heavy-${i}`, 'hollow_stalker');
      const windup = () => b.state.combatants.find(f => f.id === 'foe')!.windup;
      for (let k = 0; k < 40 && !(b.state.actor === 'wren' && windup()?.target === 'tam' && able(b).has('taunt')); k++) {
        if (b.playerControls(b.state.actor)) { use(b, 'wait'); } else { b.step(b.chosen()); }
      }
      if (windup()?.target !== 'tam') { continue; }
      use(b, 'taunt');
      if (!b.state.combatants.find(f => f.id === 'foe')!.statuses.some(x => x.id === 'taunted')) { continue; }
      while (b.state.actor !== 'foe') { use(b, 'wait'); }
      expect(b.chosen().target).toBe('wren');
      drawn++;
    }
    expect(drawn).toBeGreaterThan(3);
  });
  it('Lands on Their Feet throws a one again, in a check', () => {
    const one = (perk?: string) => made('wren', 'thief', perk);
    const thrown = (c: Creature, seed: string) => Checks.make(catalog, [c], { skill: 'lore', difficulty: 15, seed })
      .flatMap(e => e.type === 'check' ? [e.die] : [])[0];
    const seeds = Array.from({ length: 80 }, (_, i) => `one-${i}`), ones = seeds.filter(s => thrown(one(), s) === 1);
    expect(ones.length).toBeGreaterThan(0);
    expect(ones.filter(s => thrown(one('lands_on_their_feet'), s) === 1).length).toBeLessThan(ones.length);
    // Any other throw stands.
    const rest = seeds.filter(s => !ones.includes(s));
    expect(rest.filter(s => thrown(one('lands_on_their_feet'), s) !== thrown(one(), s))).toEqual([]);
  });
  it('is not offered to one whose calling brings the technique, now or at a level to come, nor to one with the luck', () => {
    const adds = (classId: Calling, perk: string) => TraitPerks.adds(made('wren', classId), Traits.of(perk)!);
    expect((['thief', 'warrior', 'bard', 'monk'] as const).map(c =>
      ['second_breath', 'sharp_tongue', 'sits_it_out'].filter(p => adds(c, p)))).toEqual([
      ['second_breath', 'sharp_tongue', 'sits_it_out'], ['sits_it_out'], ['second_breath', 'sits_it_out'], ['sharp_tongue', 'sits_it_out']]);
    expect(TraitPerks.adds(made('wren', 'thief', 'lands_on_their_feet'), Traits.of('lands_on_their_feet')!)).toBe(false);
  });
  it('is said of its holder: of the player as "you", of a companion by their name, and never of the company', () => {
    const own = PerkForms.declared().map(p => [p, Traits.of(p.id)!] as const)
      .filter(([p, t]) => TraitPerks.from(p.offered) && TraitPerks.own(t)).map(([, t]) => t);
    expect(own.map(t => t.name).sort()).toEqual(['Iron Gut', 'Lands on Their Feet', 'Long Breath', 'Second Wind', 'Sharp Tongue']);
    expect(own.map(t => t.description!).filter(d => !/^You can (?!.*\byour?\b)/.test(d))).toEqual([]);
    expect(PerkText.lets(Traits.of('second_breath')!, 'Tib')).toBe('Tib can get some health back in a fight, once between rests.');
    expect(PerkText.lets(Traits.of('second_breath')!)).toBe('You can get some health back in a fight, once between rests.');
    expect(PerkText.lets(Traits.of('back_way')!, 'Tib')).toStartWith('With Tib along, you can ');
  });
});
