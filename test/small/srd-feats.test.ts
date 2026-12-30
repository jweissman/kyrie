import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { Effects } from '../../src/effects';
import { ItemCatalog } from '../../src/item-catalog';
import { CombatProjection } from '../../src/combat-projection';
import { Advancement } from '../../src/rules/advancement';
import { Checks } from '../../src/rules/checks';
import { Traits } from '../../src/ports/traits';
import { PerkText } from '../../src/presentation/perk-text';
import { SrdFeatManifest } from '../../scripts/srd-feat-manifest';
import { Fighting } from '../../src/rules/fighting';
import type { Creature } from '../../src/creature';

// The SRD's feats as perks (OR-7738, DR-087; data/rules/perks.mercy, data/sources/srd35/feat-concordance.json): each
// changes its holder's fighting or checks, is offered on its prerequisite, and is said by its effect.
const content = new Content('srd-feats'), catalog = ItemCatalog.canon;
type Made = { classId: string; level?: number; wields?: string; qualities?: Record<string, number> };
const made = (id: string, m: Made, feats: string[] = []): Creature => {
  const c = content.createCreature(catalog, id, { raceId: 'human', classId: m.classId, level: m.level ?? 4 });
  Object.assign(c.base, m.qualities ?? {});
  const armed = (c.state.inventory ?? []).filter(i => !(i.equipped && catalog.get(i.definition).weapon));
  if (m.wields) { c.state.inventory = [...armed, { id: `${id}__wielded`, definition: m.wields, equipped: true }]; }
  for (const f of feats) { Advancement.bestow(c, f); }
  return c;
};
const fights = (c: Creature) => Effects.combatant(CombatProjection.fighter(catalog, c, 'fighters')).modifiers;
// What a feat adds to a number of its holder's fighting, beside one made the same without it.
// The same life made twice (a made life's kit and nature are drawn by its id).
const adds = (key: 'ac' | 'initiative' | 'toHit' | 'criticalRangeIncrease', m: Made, ...feats: string[]) =>
  (fights(made('subject', m, feats))[key] ?? 0) - (fights(made('subject', m))[key] ?? 0);
const harm = (m: Made, ...feats: string[]) => fights(made('subject', m, feats)).bonusDamage;
const offered = (m: Made, held: string[] = []) => {
  const c = made('asked', m, held);
  c.state.advances = { qualities: 0, spells: 0, perks: 1 };
  return Advancement.perksOffered(c);
};
const axe: Made = { classId: 'warrior', wields: 'battleaxe' }, bow: Made = { classId: 'ranger', wields: 'longbow' };
// A fight of one who holds a feat against one foe that outlasts it, brought to the holder's turn.
const fight = (feat: string) => {
  const [wren, foe] = [made('wren', axe, [feat]), made('foe', axe)];
  for (const c of [wren, foe]) { c.base.maxHp = c.state.hp = 300; }
  const b = Battle.encounter(new CreatureStore(catalog, [wren, foe]),
    [{ creatureId: 'wren', team: 'fighters' as const }, { creatureId: 'foe', team: 'goblins' as const }], { seed: feat });
  const turn = () => { while (!b.state.outcome && b.state.actor !== 'wren') { b.step(b.chosen()); } };
  // What wren's act lays and rolls: the conditions laid, by whom they are borne, and the blow's bonus to hit.
  const act = (ability: string) => {
    turn();
    const from = b.events.length;
    b.step(b.legalCommands().find(c => c.ability === ability)!);
    const own = b.events.slice(from).filter(e => 'actor' in e && e.actor === 'wren');
    return { laid: own.flatMap(e => (e.type === 'status' ? [`${e.detail} on ${e.target}`] : [])),
      toHit: own.flatMap(e => (e.type === 'attack' ? [e.toHit] : []))[0] };
  };
  return { act };
};

describe('the SRD\'s feats, taken as perks', () => {
  it('Improved Initiative is four on the initiative, and Dodge one on the armour class', () => {
    expect([adds('initiative', axe, 'improved_initiative'), adds('ac', axe, 'sidestep')]).toEqual([4, -1]);
  });
  it('Weapon Focus is one to hit with its kind in hand, in a fight as it is projected, and none with another', () => {
    expect([adds('toHit', axe, 'focus_axe'), adds('toHit', { ...axe, wields: 'longsword' }, 'focus_axe')]).toEqual([1, 0]);
  });
  it('Point Blank Shot is one to hit and one more harm with what is shot, and nothing with a blade in hand', () => {
    expect([adds('toHit', bow, 'point_blank_shot'), harm(bow, 'point_blank_shot')]).toEqual([1, '1']);
    expect([adds('toHit', axe, 'point_blank_shot'), harm(axe, 'point_blank_shot')]).toEqual([0, undefined]);
  });
  it('Weapon Specialization is two more harm with its kind of weapon, the greater two again, and none with another', () => {
    const kept = ['focus_axe', 'specialization_axe'];
    expect(harm(axe, ...kept)).toBe('2');
    expect(harm({ ...axe, level: 12 }, ...kept, 'greater_focus_axe', 'greater_specialization_axe')).toBe('2 + 2');
    expect(harm({ ...axe, wields: 'longsword' }, ...kept)).toBeUndefined();
  });
  it('Improved Critical tells on one face more of the die with its kind of weapon', () => {
    expect(adds('criticalRangeIncrease', axe, 'focus_axe', 'improved_critical_axe')).toBe(1);
    expect(adds('criticalRangeIncrease', { ...axe, wields: 'longsword' }, 'focus_axe', 'improved_critical_axe')).toBe(0);
  });
  it('Blind-Fight throws once more for a melee blow lost to concealment, and never for one that is shot', () => {
    const hidden = { ...Effects.combatant(CombatProjection.fighter(catalog, made('foe', axe), 'goblins')) };
    hidden.modifiers = { ...hidden.modifiers, concealment: 50 };
    const struck = (m: Made, feats: string[], thrown: number[]) => {
      const blind = Effects.combatant(CombatProjection.fighter(catalog, made('subject', m, feats), 'fighters'));
      return Fighting.attack({ ...blind, modifiers: { ...blind.modifiers, toHit: 40 } }, hidden, () => 10,
        () => thrown.shift()!).success;
    };
    expect([struck(axe, [], [30, 90]), struck(axe, ['blind_fight'], [30, 90]), struck(axe, ['blind_fight'], [30, 40]),
      struck(bow, ['blind_fight'], [30, 90])]).toEqual([false, true, false, false]);
  });
  it('Diehard is four on the save against death, and Spell Penetration two and two on the throw against resistance', () => {
    const saves = (feats: string[]) => fights(made('subject', axe, feats)).saves?.death ?? 0;
    expect(saves(['diehard']) - saves([])).toBe(4);
    const mage: Made = { classId: 'mage' };
    expect([[], ['spell_penetration'], ['spell_penetration', 'greater_spell_penetration']]
      .map(feats => fights(made('subject', mage, feats)).spellPenetration ?? 0)).toEqual([0, 2, 4]);
  });
  it('Power Attack and Combat Expertise are acts: a stance laid, a blow two harder to land, the stance gone by the next', () => {
    for (const [feat, ability, stance] of [['hard_hitter', 'power_attack', 'swinging_hard'],
      ['wary_fighter', 'combat_expertise', 'fighting_warily']] as const) {
      const f = fight(feat), [traded, plain] = [f.act(ability), f.act('melee')];
      expect({ feat, laid: traded.laid, less: plain.toHit! - traded.toHit! })
        .toEqual({ feat, laid: [`${stance} on wren`, ...feat === 'hard_hitter' ? ['shred on foe'] : []], less: 2 });
    }
    expect([Content.statuses.swinging_hard!.modifiers, Content.statuses.fighting_warily!.modifiers])
      .toEqual([{ toHit: -2, bonusMeleeDamage: '2' }, { toHit: -2, ac: -2 }]);
  });
  it('a feat of two skills raises both checks by two', () => {
    const plain = made('plain', axe), deft = made('deft', axe, ['nimble_fingers']);
    expect(['trapwork', 'lockwork'].map(skill => Checks.bonus(catalog, deft, skill).racial
      - Checks.bonus(catalog, plain, skill).racial)).toEqual([2, 2]);
    expect(Checks.bonus(catalog, made('plain', axe, ['skill_focus_lockwork']), 'lockwork').racial
      - Checks.bonus(catalog, plain, 'lockwork').racial).toBe(3);
  });
  it('is offered on its prerequisite: a level, a calling, an ability score and the feat it stands on', () => {
    const able = { strength: 10, dexterity: 13, intelligence: 13 };
    const open = (id: string, m: Made, held: string[] = []) => {
      const c = made('asked', m, held), on = Traits.of(id)!.perk!.offered;
      return Array.isArray(on) && on.every(x => Advancement.holds(c, x));
    };
    expect([open('sidestep', { ...axe, qualities: { dexterity: 12 } }), open('sidestep', { ...axe, qualities: able })])
      .toEqual([false, true]);
    expect([open('specialization_axe', axe), open('specialization_axe', axe, ['focus_axe']),
      open('specialization_axe', { ...bow, wields: 'battleaxe' }, ['focus_axe'])]).toEqual([false, true, false]);
    const chain = ['sidestep', 'wary_fighter'];
    expect([open('whirlwind_attack', { ...axe, qualities: able }), open('whirlwind_attack', { ...axe, qualities: able },
      chain), open('whirlwind_attack', { ...axe, level: 3, qualities: able }, chain)]).toEqual([false, true, false]);
    expect([open('cleaving', { ...axe, qualities: { strength: 13 } }),
      open('cleaving', { ...axe, qualities: { strength: 13 } }, ['hard_hitter'])]).toEqual([false, true]);
    expect([open('improved_critical_axe', axe, ['focus_axe']), open('improved_critical_axe', { ...axe, level: 8 },
      ['focus_axe'])]).toEqual([false, true]);
    expect(offered(axe, ['focus_axe'])).toContain('specialization_axe');
    const thief: Made = { classId: 'thief' };
    expect([open('skill_focus_stealth', thief), open('skill_focus_stealth', axe), open('skill_focus_astronomy', thief)])
      .toEqual([true, false, false]);
  });
  it('is said as what it does', () => {
    const said = (id: string) => `${Traits.of(id)!.description} ${PerkText.changes(Traits.of(id)!)}`;
    expect(said('specialization_axe')).toContain('every axe blow does 2 more harm');
    expect(said('improved_critical_axe')).toContain('19');
    expect(said('sidestep')).toContain('+1 to armour class');
  });
  it('every counterpart the concordance names is a perk or a trait the rules hold', () => {
    const named = Object.values(SrdFeatManifest.map).flat().map(m => m.id.replace('?w', 'axe').replace('?s', 'lockwork'));
    expect(named.filter(id => !Traits.of(id))).toEqual([]);
    expect(named.length).toBeGreaterThanOrEqual(32);
  });
});
