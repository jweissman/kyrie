import { describe, expect, it } from 'bun:test';
import emblems from '../../data/paintings/emblems.json';
import { Loadouts } from '../../src/rules/loadouts';
import { PerkForms } from '../../src/canon/perk-forms';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { CombatProjection } from '../../src/combat-projection';
import { Effects } from '../../src/effects';
import { Fighting } from '../../src/rules/fighting';
import { Checks } from '../../src/rules/checks';
import { Searching } from '../../src/rules/searching';
import { Advancement } from '../../src/rules/advancement';
import { TraitPerks } from '../../src/rules/trait-perks';
import { PartyCapabilities } from '../../src/rules/party-capabilities';
import { Traits } from '../../src/ports/traits';
import { Callings } from '../../src/ports/callings';
import type { Creature } from '../../src/creature';
import { MercyPerks, type PerkEffect } from 'kyr-lang';

// The perks declared in Mercy (data/rules/perks.mercy; OR-6090–OR-6095): each held as a trait, its colour read from
// what its effects touch, its glyph its own, and each effect proved, in a fragment, to change what its holder can do.
const content = new Content('perks'), catalog = ItemCatalog.canon;
const made = (id: string, traits: string[] = [], more: Partial<Creature> = {}): Creature => {
  const c = content.createCreature(catalog, id, { raceId: 'human', classId: 'warrior' });
  return { ...c, ...more, traits: [...c.traits ?? [], ...traits] };
};
const fighter = (c: Creature) => CombatProjection.fighter(catalog, c, 'fighters');
const declared = PerkForms.declared();
// A fighter with a weapon of a kind in hand, or one that is shot (`missiles`).
const armed = (f: ReturnType<typeof fighter>, named: string) => Effects.combatant({ ...f, equipment: { ...f.equipment,
  weapon: { ...f.equipment.weapon, kind: named, ...named === 'missiles' ? { missile: true } : {} } } });
// What an effect changes, for one holding the perk and one not: a number the rules read, or whether they can at all.
const reading = (e: PerkEffect, c: Creature): number => {
  const f = fighter(c);
  switch (e.verb) {
    case 'teach': return PartyCapabilities.skilled(catalog, e.target!, c) ? 1 : 0;
    case 'prove': return Checks.maker(catalog, [made('rival', [], { base: { ...c.base, intelligence: 18, dexterity: 18,
      wisdom: 18 } }), c], e.target!) === c ? 1 : 0;
    case 'grant': return c.base.abilities.includes(e.target!) ? 1 : 0;
    case 'carry': return (c.traits ?? []).some(t => Loadouts.of(t).includes(e.target!)) ? 1 : 0;
    case 'reroll': { const die = [1, 20]; return Fighting.natural(() => die.shift()!, Effects.modifiers(f)); }
    case 'checks': return Checks.racial(c, e.target!);
    case 'saves': return Effects.saveModifier(f, e.target);
    case 'quality': return Effects.scores(f)[e.target as 'strength'];
    case 'initiative': return Effects.modifiers(f).initiative ?? 0;
    case 'search': return Searching.score(c);
    case 'hits': return Fighting.toHit(armed(f, e.target!));
    case 'harm': return `${armed(f, e.target!).modifiers.bonusDamage ?? 0}`.split('+').reduce((n, x) => n + Number(x), 0);
    case 'threat': return armed(f, e.target!).modifiers.criticalRangeIncrease ?? 0;
    case 'guard': return -Fighting.armorClass(Effects.combatant({ ...f, equipment: { ...f.equipment,
      armor: { type: e.target! } } }));
    case 'armour': return -Fighting.armorClass(Effects.combatant(f));
    case 'unseen': return Effects.modifiers(f).rerollConcealment ? 1 : 0;
    case 'penetration': return Effects.modifiers(f).spellPenetration ?? 0;
  }
};

describe('the perk form', () => {
  it('migrates the five creation perks unchanged, held as traits, their families read from their effects', () => {
    expect(Traits.of('far_seeing')).toMatchObject({ category: 'perk', skills: ['insight'], modifiers: { saves: { will: 1 } } });
    expect(Traits.of('keen_eyed')).toMatchObject({ skills: ['lore'] });
    expect(Traits.of('tactician')).toMatchObject({ modifiers: { initiative: 2 } });
    expect(Traits.of('haggler')).toMatchObject({ skills: ['persuasion'] });
    expect(Traits.of('mathematician')).toMatchObject({ skills: ['lockwork', 'mathematics'],
      automaticChecks: ['mathematics'], modifiers: { attributes: { intelligence: 1 } } });
    expect(declared.filter(p => p.offered === 'creation').map(p => [p.id, PerkForms.tone(p)])).toEqual([
      ['far_seeing', 'gold'], ['keen_eyed', 'blue'], ['tactician', 'red'], ['haggler', 'green'], ['mathematician', 'violet'],
      ['condemned', 'gold']]);
  });
  it('gives every major perk a glyph of the emblems, and no two perks the same one', () => {
    const known = new Set(Object.values(emblems.sets).flatMap(s => Object.keys(s.paths)));
    const glyphs = declared.flatMap(p => p.glyph ? [p.glyph] : []);
    expect(declared.filter(p => MercyPerks.glyphed(p.tier) && !p.glyph).map(p => p.id)).toEqual([]);
    expect(glyphs.filter(g => !known.has(g))).toEqual([]);
    expect(glyphs.filter((g, i) => glyphs.indexOf(g) !== i)).toEqual([]);
  });
  it('writes a focus once for every kind of weapon and every type of armour the catalog has', () => {
    for (const w of PerkForms.domains.weaponkind!) { expect(Traits.of(`focus_${w}`)?.perks?.[0]?.weapon?.kind).toBe(w); }
    for (const a of PerkForms.domains.armourtype!) { expect(Traits.of(`guard_${a}`)?.perks?.[0]?.armor?.type).toBe(a); }
  });
  it('gives each quality a boost and a trade-off that lowers it, and each Atlas colour a perception perk', () => {
    for (const q of ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma']) {
      const touching = declared.filter(p => p.effects.some(e => e.verb === 'quality' && e.target === q));
      expect(touching.some(p => p.kind === 'boost' && p.effects.every(e => (e.by ?? 1) > 0))).toBe(true);
      expect(touching.some(p => p.kind === 'trade-off' && p.effects.some(e => e.target === q && e.by! < 0))).toBe(true);
    }
    const perception = declared.filter(p => p.kind === 'boost' && p.tier === 'minor' && Array.isArray(p.offered)
      && !p.effects.some(e => e.verb === 'quality')).map(p => PerkForms.tone(p));
    expect(new Set(perception)).toEqual(new Set(['gold', 'blue', 'red', 'green', 'violet']));
  });
  it('maps the three SRD save feats to level-two perks with their corresponding +2 modifier', () => {
    const saveFeats = [
      ['great_fortitude', ['fortitude', 'poison', 'disease']],
      ['iron_will', ['will', 'charm', 'fear', 'sleep']],
      ['lightning_reflexes', ['reflex']],
    ] as const;
    for (const [id, saves] of saveFeats) {
      const perk = declared.find(p => p.id === id)!;
      const gates = Array.isArray(perk.offered) ? perk.offered : [];
      expect(gates.some(g => g.kind === 'level' && g.n === 2)).toBe(true);
      const without = made(`without_${id}`), holder = made(`with_${id}`, [id]);
      holder.base.level = 2;
      expect(Advancement.holds(holder, gates.find(g => g.kind === 'level')!)).toBe(true);
      for (const save of saves) {
        expect(Effects.saveModifier(fighter(holder), save) - Effects.saveModifier(fighter(without), save)).toBe(2);
      }
    }
  });
  it('expands Greater Weapon Focus with the matching Weapon Focus prerequisite', () => {
    const expanded = declared.filter(p => p.id.startsWith('greater_focus_'));
    expect(expanded.map(p => p.id).sort()).toEqual(PerkForms.domains.weaponkind!.map(kind => `greater_focus_${kind}`).sort());
    expect(new Set(expanded.map(p => p.says)).size).toBe(expanded.length);
    expect(expanded.some(p => p.says?.includes('?w'))).toBe(false);
    for (const kind of PerkForms.domains.weaponkind!) {
      const perk = declared.find(p => p.id === `greater_focus_${kind}`)!;
      const gates = Array.isArray(perk.offered) ? perk.offered : [];
      const prerequisite = gates.find(g => g.kind === 'holding')!;
      expect(prerequisite.values).toEqual([`focus_${kind}`]);
      const holder = made(`greater_focus_${kind}_holder`, [`focus_${kind}`]);
      holder.base.level = 8;
      expect(gates.every(gate => Advancement.holds(holder, gate))).toBe(true);
      const effect = { verb: 'hits' as const, target: kind, by: 1 };
      expect(reading(effect, made(`greater_focus_${kind}`, [perk.id]))
        - reading(effect, made(`greater_focus_${kind}`))).toBe(1);
    }
  });
  it('changes play by every effect of every perk: its holder can do what one without it cannot', () => {
    // The same life with the perk and without it.
    const without = made('subject');
    for (const p of declared) {
      const holder = made('subject');
      expect(Advancement.bestow(holder, p.id)).toBe(true);
      for (const e of p.effects) {
        const [a, b] = [reading(e, without), reading(e, holder)];
        if ((e.verb === 'teach' || e.verb === 'grant') && a === 1) { continue; }
        expect({ perk: p.id, effect: e, changed: (b - a) * Math.sign(e.by ?? 1) > 0 })
          .toEqual({ perk: p.id, effect: e, changed: true });
      }
    }
  });
});

describe('a perk at every level', () => {
  it('offers at least one perk at every level gained, for every calling, and takes it', () => {
    for (const classId of Object.keys(Callings.table())) {
      const c = content.createCreature(catalog, `lv_${classId}`, { raceId: 'human', classId: classId as 'warrior' });
      for (let level = 2; level <= 20; level++) {
        c.state.experience = Advancement.threshold(level);
        Advancement.train(c, 'perks');
        const offered = Advancement.perks(c);
        expect({ classId, level, offered: offered.length > 0 }).toEqual({ classId, level, offered: true });
        expect(offered.length).toBeLessThanOrEqual(Advancement.perksAtOnce);
        Advancement.perk(c, offered[0]!);
        expect(c.traits).toContain(offered[0]);
        expect(Advancement.perks(c)).toEqual([]);
      }
    }
  });
  it('offers "Howdy, Sheriff" only to a life of the law begun in the desert, first among the rest', () => {
    const at = (more: Partial<Creature>) => {
      const c = { ...made('sheriff'), ...more };
      c.state.experience = Advancement.threshold(2);
      Advancement.train(c, 'perks');
      return Advancement.perks(c).filter(id => !TraitPerks.of(Traits.of(id)));
    };
    expect(at({ terrain: 'desert', backgroundId: 'reeve' })[0]).toBe('howdy_sheriff');
    expect(at({ terrain: 'desert', professionId: 'lawyer' })[0]).toBe('howdy_sheriff');
    expect(at({ terrain: 'marsh', backgroundId: 'reeve' })).not.toContain('howdy_sheriff');
    expect(at({ terrain: 'desert', backgroundId: 'farmer' })).not.toContain('howdy_sheriff');
  });
});
