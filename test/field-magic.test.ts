import { describe, expect, it } from 'bun:test';
import { CharacterSheets } from '../src/presentation/character-sheet';
import { Content } from '../src/content';
import { CombatModel } from '../src/ui/combat-model';
import { Battle } from '../src/arena';
import { FieldUse } from '../src/campaign/field-use';
import { Items } from '../src/campaign/items';
import { Relief } from '../src/campaign/creature-sources/relief';
import { OutsideFight } from '../src/rules/outside-fight';
import { CombatProjection } from '../src/combat-projection';
import { CreatureStore } from '../src/creature-store';
import { AbilityUse } from '../src/ability-use';
import { Expressions } from '../src/rules/expressions';
import { WeaponMagic } from '../src/rules/weapon-magic';
import { Effects } from '../src/effects';
import { ItemCatalog } from '../src/item-catalog';
import { KindDefenses } from '../src/kind-defenses';
import { owner, storeOf, prepare, press, road } from './support/field-magic';
import { Parley } from '../src/parley';
import { Checks } from '../src/rules/checks';
import { PartyCapabilities } from '../src/rules/party-capabilities';
import { Spellcasting } from '../src/rules/spellcasting';
import { Fighting } from '../src/rules/fighting';
import { Tiny } from './support/tiny';
import { body, offered, play, start } from './support/mint';
import { adept, content, foe, lookup, trial } from './support/spell-trial';

describe('a borrowed body on the road', () => {
  it('descends a shaft with one casting at the obstacle and keeps the route open after expiry', async () => {
    const t = await Tiny.start(`
      Place keep "the keep" is settlement.
      Place cell "the well" is room within keep.
      Company party "You" of 1 at cell.
      Relation rope().
      Action descend "Descend the shaft and fix the rope" at cell {
        Requires capable(actor, climbing) and not rope().
        Time 1.
        On success { Assert rope(). } Result "The rope holds fast at the foot of the shaft.".
      }
      Goal false.`, { horizon: ['elements', 'probing'],
      party: [{ name: 'Wren', raceId: 'human', classId: 'mage', level: 13, traits: ['conjurer'] }] });
    await prepare(t, 'polymorph');
    const skill = () => t.world.test({ kind: 'call', name: 'capable', args: ['party', 'climbing'] });
    expect(skill()).toBe(false);
    const climb = t.journey.choices().find(c => c.command?.includes('+cast(polymorph__spider,'));
    expect(climb?.command).toContain('descend');
    await t.perform(climb!.command!);
    expect(skill()).toBe(true);
    expect(storeOf(t).get(owner).state.ready![3]).toEqual([]);
    expect(t.world.related('t__rope')).toHaveLength(1);
    await t.perform('wait');
    await t.perform('wait');
    expect(skill()).toBe(false);
    expect(t.world.related('t__rope')).toHaveLength(1);
  });
  it('offers only eligible bodies, carries a spider into a fight and loses it with time', async () => {
    const t = await road();
    await prepare(t, 'polymorph');
    const act = (spell: string, n: number) => `field_spell(t__member_party_1,${spell},t__member_party_${n})`;
    expect(offered(t, act('polymorph', 2))).toBeUndefined();
    expect(offered(t, act('polymorph__wolf', 2))).toBeUndefined();
    expect(offered(t, act('polymorph__eagle', 2))).toBeDefined();
    await press(t, act('polymorph__spider', 1));
    const saved = storeOf(t), store = new CreatureStore(saved.catalog, JSON.parse(JSON.stringify(saved.snapshot)));
    const c = store.get(owner);
    expect(c.state.ready![3]).toEqual([]);
    expect(c.state.learnedAbilities).not.toContain('polymorph__spider');
    expect(c.state.conditions.map(s => s.id)).toContain('spider_form');
    const fighter = CombatProjection.fighter(store.catalog, c, 'fighters');
    expect(Effects.scores(fighter).dexterity).toBe(17);
    const sheet = CharacterSheets.sheet(store.catalog, c);
    expect(sheet.qualities.find(q => q.id === 'dexterity')).toMatchObject({ score: 17, check: 3 });
    expect(sheet.skills.find(r => r.id === 'climbing')?.from).toBe('Spider Form');
    expect(sheet.does.find(a => a.id === 'polymorph')?.text).toContain('Spider (2 HD, climbing)');
    expect(store.catalog.quality(c, 'intelligence')).toBe(c.base.intelligence);
    expect(CombatProjection.creature(fighter, c).state.conditions).toEqual(c.state.conditions);
    FieldUse.advance(store, 1, []);
    FieldUse.advance(store, 2, []);
    expect(store.get(owner).state.conditions.map(s => s.id)).not.toContain('spider_form');
  });
});

describe('travel by a prepared spell', () => {
  it('lands both lists at a visited open square on this plane for one slot', async () => {
    for (const id of ['greater_teleport', 'greater_teleport_travel', 'teleport', 'teleport_travel', 'shadow_walk']) {
      const t = await road(id.endsWith('travel'));
      await prepare(t, id);
      const choices = t.journey.choices().map(c => c.command).filter(c => c?.startsWith(id + '('));
      expect(choices).toHaveLength(1);
      expect(choices[0]).toContain('t__square');
      await t.perform(choices[0]!);
      expect(t.where()).toBe('t__square');
      expect(t.campaign.events.at(-1)!.combat.filter(e => e.type === 'travel'))
        .toMatchObject([{ actor: owner, detail: 't__square' }]);
      expect(storeOf(t).get(owner).state.ready![lookup(id).spell!.level - 1]).toEqual([]);
      if (lookup(id).spell!.level === 7) { expect(offered(t, id + '(')).toBeUndefined(); }
      else { expect(offered(t, id + '(')).toContain('t__green'); }
    }
  });
  it('keeps a sanctuary and spends the prayer on return', async () => {
    const t = await road(true);
    await prepare(t, 'word_of_recall');
    await press(t, 'name_sanctuary(');
    expect(storeOf(t).get(owner).state.ready![5]).toContain('word_of_recall');
    expect(offered(t, 'word_of_recall(')).toBeUndefined();
    await press(t, 'go(t__path');
    expect(t.where()).toBe('t__cave');
    await press(t, 'word_of_recall(');
    expect(t.where()).toBe('t__green');
    expect(storeOf(t).get(owner).state.ready![5]).toEqual([]);
  });
  it('keeps a party too large to carry together and leaves the slot ready', async () => {
    const t = await road(false, 6);
    await prepare(t, 'greater_teleport');
    expect(offered(t, 'greater_teleport(')).toBeUndefined();
    expect(storeOf(t).get(owner).state.ready![6]).toContain('greater_teleport');
  });
});

describe('repairs in the field', () => {
  it('mends the vent of one solved coffer and takes the treasure without the frost', async () => {
    const t = await start('mint_4', '', body, 'mage');
    await prepare(t, 'mend_object');
    const spell = 'loose_at(t__member_party_1,mend_object,t__mint_4_box)';
    expect(offered(t, spell)).toBeUndefined();
    await play(t, '4_try0');
    await press(t, spell);
    expect(t.world.one('state', 't__mint_4_box')).toBe('t__open');
    expect(t.campaign.events.at(-1)!.combat.some(e => e.type === 'damage')).toBe(false);
    expect(offered(t, 't__mint_4_pry')).toBeUndefined();
    expect(offered(t, spell)).toBeUndefined();
    await play(t, 'take_out(t__mint_4_loot0');
    expect(t.screen.items.some(i => i.kind === 'golden_torc')).toBe(true);
  });
  it('reserves the broken wheel for Make Whole and lets a cleric mend the link', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room.
      Thing link "a split link" at yard { State cracked "Split.". State fixed "Whole.". }
      Thing wheel "a shattered wheel" at yard { State cracked "Broken.". State fixed "Whole.". }
      Initially Assert repairTo(link, cracked, fixed). Initially Assert smallBreak(link).
      Initially Assert repairTo(wheel, cracked, fixed).
      Company party "You" of 1 at yard. Goal false.`, { horizon: ['elements', 'probing', 'care'],
      party: [{ name: 'Ia', raceId: 'human', classId: 'cleric', level: 5, traits: ['oceanist'] }] });
    await prepare(t, 'make_whole', 'mend_object_divine');
    const cast = 'loose_at(t__member_party_1,';
    expect(offered(t, cast + 'mend_object_divine,t__wheel')).toBeUndefined();
    await press(t, cast + 'mend_object_divine,t__link');
    expect(t.world.one('state', 't__link')).toBe('t__fixed');
    expect(offered(t, cast + 'make_whole,t__link')).toBeUndefined();
    expect(t.world.one('state', 't__wheel')).toBe('t__cracked');
    await press(t, cast + 'make_whole,t__wheel');
    expect(t.world.one('state', 't__wheel')).toBe('t__fixed');
    expect(storeOf(t).get(owner).state.ready![1]).toEqual([]);
  });
});

const armed = (id: string, level = 17) => {
  const mage = adept([id], level);
  if (id.endsWith('_divine') || ['align_weapon', 'disrupting_weapon'].includes(id)) {
    mage.classId = 'cleric'; mage.wisdom = 22;
  }
  const hero = CombatProjection.creature(foe('hero')), other = CombatProjection.creature(foe('other'));
  hero.state.inventory = [{ id: 'a', definition: 'longsword', equipped: true }, { id: 'b', definition: 'longsword' }];
  return new CreatureStore(ItemCatalog.canon, [CombatProjection.creature(mage), hero, other]);
};
const wield = (s: CreatureStore, id = 'hero') =>
  Effects.combatant(CombatProjection.fighter(s.catalog, s.get(id), 'fighters'));
const enchant = (s: CreatureStore, ability: string) =>
  FieldUse.perform(s, ['mage', 'hero'], { caster: 'mage', target: 'hero', ability, seed: 'anvil' });

it('keeps Darkvision through a reload and removes it after six watches per level', () => {
  const s = armed('darkvision', 3);
  enchant(s, 'darkvision');
  expect(s.get('mage').state.ready![1]).toHaveLength(1);
  const again = new CreatureStore(s.catalog, JSON.parse(JSON.stringify(s.snapshot)));
  const sees = () => !!wield(again).modifiers.darkvision;
  expect(sees()).toBeTrue();
  for (let i = 1; i < 18; i++) { FieldUse.advance(again, i, []); }
  expect(sees()).toBeTrue();
  FieldUse.advance(again, 18, []);
  expect(sees()).toBeFalse();
});

describe('the effects of magic on a particular weapon', () => {
  it('widens the threat of the chosen blade without increasing its attack bonus', () => {
    const s = armed('keen_edge'), plain = wield(s);
    enchant(s, 'keen_edge');
    const blade = wield(s);
    expect(Fighting.toHit(blade)).toBe(Fighting.toHit(plain));
    expect(Fighting.attack(plain, plain, () => 19).critical).toBeFalse();
    expect(Fighting.attack(blade, plain, () => 19).critical).toBeTrue();
    expect(Fighting.attack(blade, plain, () => 18).critical).toBeFalse();
    expect(WeaponMagic.eligible({ ...plain.weapon, type: 'bludgeoning' }, 'keen_blade', [])).toBeFalse();
    expect(WeaponMagic.eligible({ ...plain.weapon, natural: true }, 'keen_blade', [])).toBeFalse();
    Items.equip(s, 'hero', 'b');
    expect(wield(s).modifiers.criticalRangeIncrease ?? 0).toBe(0);
  });
  it('chooses an alignment in combat and spends one prepared prayer', () => {
    const mage = { ...adept(['align_weapon']), classId: 'cleric', wisdom: 22 };
    mage.ready![1] = ['align_weapon', 'align_weapon'];
    mage.prepared![1] = [...mage.ready![1]];
    const fight = new Battle({ id: 'oath', combatants: [mage, foe()], abilities: Content.abilities }, 'oath');
    const choices = CombatModel.build(fight).abilities.filter(a => a.id.startsWith('align_weapon'));
    expect(choices.map(a => a.name).sort()).toEqual(['Align Weapon · Chaotic', 'Align Weapon · Evil',
      'Align Weapon · Good', 'Align Weapon · Lawful']);
    fight.step(fight.legalCommands().find(c => c.ability === 'align_weapon__lawful' && c.target === 'mage')!);
    const priest = fight.state.combatants.find(f => f.id === 'mage')!;
    expect(priest.ready![1]).toEqual(['align_weapon']);
    expect(Effects.combatant(priest).weapon.tags).toContain('lawful');
  });
  it('offers four alignments and passes only the corresponding defenses', () => {
    for (const option of ['good', 'evil', 'lawful', 'chaotic']) {
      const s = armed('align_weapon');
      enchant(s, option === 'good' ? 'align_weapon' : 'align_weapon__' + option);
      const { weapon } = wield(s), tags = Fighting.tags(weapon);
      expect(tags).toContain(option);
      expect(tags).not.toContain('magic');
      expect(s.get('mage').state.ready![1]).toHaveLength(1);
      expect(OutsideFight.helps(lookup('align_weapon'), s.get('hero'), s.catalog)).toBeFalse();
      const damage = (id: string, extra: string[] = []) => KindDefenses.through(content.creature(id, id, 'goblins'),
        { amount: 20, bonus: 0, type: 'slashing', tags: [...tags, ...extra] }, false).amount;
      // Devas and titans also resist two points of slashing damage.
      expect(damage('deva')).toBe(option === 'evil' ? 18 : 8);
      expect(damage('titan')).toBe(option === 'lawful' ? 18 : 3);
      for (const demon of ['marilith', 'balor']) {
        const reduced = demon === 'balor' ? 5 : 10;
        expect(damage(demon)).toBe(reduced);
        expect(damage(demon, ['cold_iron'])).toBe(option === 'good' ? 20 : reduced);
      }
    }
  });
  it('retains the priest’s disruption save and Hit Dice limit after a handoff and reload', () => {
    const s = armed('disrupting_weapon');
    enchant(s, 'disrupting_weapon');
    Items.transfer(s, { id: 'a', worn: true }, 'hero', 'other');
    const back = new CreatureStore(s.catalog, JSON.parse(JSON.stringify(s.snapshot)));
    const wielder = CombatProjection.fighter(back.catalog, back.get('other'), 'fighters');
    const { weapon } = Effects.combatant(wielder);
    expect(weapon.disruption).toEqual({ level: 17, difficulty: 21 });
    expect(weapon.enhancement).toBeUndefined();
    expect(WeaponMagic.eligible({ ...weapon, missile: true }, 'disrupting_blade', [])).toBeFalse();
    const hit = (level: number, face: number, living = false) => {
      const target = living ? foe() : content.creature('zombie', 'z', 'goblins');
      Object.assign(target, { level, hp: 300, maxHp: 300, wisdom: 1 });
      const { context } = trial(wielder, [target]);
      context.expressions = new Expressions('blade');
      context.expressions.number = () => face;
      AbilityUse.attack(wielder, target, context);
      return target.hp;
    };
    expect(hit(1, 1)).toBe(300);
    expect(hit(1, 20)).toBeGreaterThan(0);
    expect(hit(1, 15, true)).toBeGreaterThan(0);
    expect(hit(18, 15)).toBeGreaterThan(0);
    expect(hit(1, 15)).toBe(0);
  });
});

describe('magic on a particular weapon', () => {
  it('keeps the same enchanted blade through eagle form, a reload and expiry', () => {
    const s = armed('greater_magic_weapon'), lease = s.acquire(['mage']);
    try {
      lease.creatures[0]!.state.learnedAbilities.push('polymorph');
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    enchant(s, 'greater_magic_weapon');
    const before = wield(s).weapon;
    enchant(s, 'polymorph__eagle');
    const restored = new CreatureStore(s.catalog, JSON.parse(JSON.stringify(s.snapshot)));
    const hero = restored.get('hero'), f = CombatProjection.fighter(restored.catalog, hero, 'fighters');
    expect(f.equipment.routine?.map(w => w.id)).toEqual(['talons', 'talons', 'bite']);
    expect(wield(restored).weapon.enhancement).toBeUndefined();
    expect(OutsideFight.helps(lookup('magic_weapon'), hero, s.catalog)).toBe(false);
    FieldUse.advance(restored, 1, []);
    FieldUse.advance(restored, 2, []);
    expect(wield(restored).weapon).toEqual(before);
    expect(restored.get('hero').state.conditions.find(c => c.source === 'a')?.remaining).toBe(100);
  });
  it('offers an armed companion in the field and spends the slot on the blade', async () => {
    const t = await road();
    await prepare(t, 'greater_magic_weapon');
    const act = 'field_spell(t__member_party_1,greater_magic_weapon,t__member_party_2)';
    await press(t, act);
    expect(wield(storeOf(t), 't__party_2').weapon.enhancement).toBe(3);
    expect(storeOf(t).get(owner).state.ready![2]).toEqual([]);
    expect(offered(t, act)).toBeUndefined();
  });
  it('raises the carrier with the same charged wand and the blade’s remaining enchantment', () => {
    const s = armed('greater_magic_weapon');
    enchant(s, 'greater_magic_weapon');
    const wand = { id: 'rod', definition: 'wand_of_lightning', charges: 3 };
    const lease = s.acquire(['hero']);
    try {
      const hero = lease.creatures[0]!;
      hero.state.inventory!.push(wand);
      hero.state.hp = 0;
      hero.state.conditions.push({ id: 'slain', remaining: 1, clock: 'until-removed' });
      lease.commit([hero]);
    } finally { lease.release(); }
    const restored = new CreatureStore(s.catalog, JSON.parse(JSON.stringify(s.snapshot)));
    expect(FieldUse.raise(restored, 'hero')).toHaveLength(1);
    expect(FieldUse.raise(restored, 'hero')).toEqual([]);
    expect(wield(restored).weapon.enhancement).toBe(4);
    FieldUse.advance(restored, 0, []);
    Items.transfer(restored, { id: 'rod' }, 'hero', 'other');
    Items.transfer(restored, { id: 'a', worn: true }, 'hero', 'other');
    expect(restored.get('other').state.inventory).toContainEqual(expect.objectContaining(wand));
    expect(restored.get('other').state.conditions).toContainEqual(expect.objectContaining({ source: 'a', remaining: 101 }));
    expect(restored.get('hero').state.conditions).toEqual([]);
    expect(restored.get('hero').state.inventory!.map(i => i.id)).toEqual(['b']);
  });
  it('follows the blade between hands, passes the unicorn’s guard and expires', () => {
    for (const id of ['magic_weapon', 'magic_weapon_divine', 'greater_magic_weapon', 'greater_magic_weapon_divine']) {
      const greater = id.startsWith('greater'), n = greater ? 4 : 1;
      const s = armed(id), plain = wield(s);
      enchant(s, id);
      const w = wield(s);
      expect(Fighting.toHit(w) - Fighting.toHit(plain)).toBe(n);
      expect(Fighting.weaponDamage(w, 6, false).amount - Fighting.weaponDamage(plain, 6, false).amount).toBe(n);
      expect(Fighting.touchChance(w, plain, false)).toBe(Fighting.touchChance(plain, plain, false));
      const unicorn = content.creature('unicorn', 'u', 'goblins');
      expect(KindDefenses.through(unicorn, { amount: 14, bonus: 0, type: 'slashing', tags: Fighting.tags(w.weapon) },
        false).bypassed).toEqual([{ defense: 'reduction', amount: 10, by: 'magic' }]);
      Items.equip(s, 'hero', 'b');
      expect(wield(s).weapon.enhancement).toBeUndefined();
      Items.transfer(s, { id: 'a', worn: true }, 'hero', 'other');
      expect(wield(s, 'other').weapon.enhancement).toBe(n);
      const held = s.get('other').state.conditions.find(c => c.source === 'a')!;
      expect(held.remaining).toBe(greater ? 102 : 170);
      expect(held.dispellable).toBe(true);
      for (let i = 0; i < (greater ? 102 : 2); i++) { FieldUse.advance(s, i, []); }
      expect(wield(s, 'other').weapon.enhancement).toBeUndefined();
    }
  });
  it('keeps the stronger enchantment, caps it at five and clears it from the former bearer', () => {
    const id = 'greater_magic_weapon', s = armed(id, 20);
    const mage = s.acquire(['mage']);
    try {
      mage.creatures[0]!.state.learnedAbilities.push('magic_weapon');
      mage.commit(mage.creatures);
    } finally { mage.release(); }
    enchant(s, id);
    enchant(s, 'magic_weapon');
    expect(wield(s).weapon.enhancement).toBe(5);
    Items.drop(s, 'hero', 'a');
    expect(s.get('hero').state.conditions.filter(c => c.source === 'a')).toEqual([]);
  });
  it('keeps the blade and its remaining spell through a watch on the ground and a reload', () => {
    const s = armed('greater_magic_weapon'), lease = s.acquire(['hero']);
    try {
      lease.creatures[0]!.state.inventory![0]!.material = 'silver';
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    enchant(s, 'greater_magic_weapon');
    Items.drop(s, 'hero', 'a');
    const before = s.held();
    FieldUse.advance(s, 1, []);
    const back = new CreatureStore(s.catalog, s.snapshot, JSON.parse(JSON.stringify(s.loose.snapshot)));
    expect(() => Items.take(back, 'other', { id: 'a', definition: 'dagger' })).toThrow();
    expect(() => back.loose.collect('a', () => { throw new Error('rejected'); })).toThrow('rejected');
    Items.take(back, 'other', { id: 'a', definition: 'longsword' }, true);
    expect(() => Items.take(back, 'hero', { id: 'a', definition: 'longsword' })).toThrow('already owned');
    expect(wield(back, 'other').weapon.enhancement).toBe(4);
    expect(back.get('other').state.inventory![0]!.material).toBe('silver');
    expect(back.get('other').state.conditions.find(c => c.source === 'a')!.remaining).toBe(101);
    expect(back.loose.size).toBe(0);
    expect(before.loose.get('a')!.spells[0]!.remaining).toBe(102);
  });
  it('lets a short weapon spell run out while nobody holds the blade', () => {
    const s = armed('magic_weapon');
    enchant(s, 'magic_weapon');
    Items.drop(s, 'hero', 'a');
    FieldUse.advance(s, 1, []);
    expect(s.loose.get('a')!.spells[0]!.remaining).toBe(1);
    FieldUse.advance(s, 2, []);
    Items.take(s, 'hero', { id: 'a', definition: 'longsword' }, true);
    expect(wield(s).weapon.enhancement).toBeUndefined();
  });
  it('offers a held weapon, never a bare hand or an already magical blade', () => {
    const s = armed('magic_weapon');
    const targets = ['hero', 'other'].map(id => CombatProjection.fighter(s.catalog, s.get(id), 'fighters'));
    const magic = { ...foe('wonder'), team: 'fighters' as const };
    magic.equipment.weapon = { ...s.catalog.weapon('bolt_blade'), instance: 'bolt' };
    const b = new Battle({ id: 'hand', combatants: [adept(['magic_weapon']), ...targets, magic, foe()],
      abilities: Content.abilities }, 'hand');
    expect(b.legalCommands().filter(c => c.ability === 'magic_weapon').map(c => c.target)).toEqual(['mage', 'hero', 'foe']);
    b.step(b.legalCommands().find(c => c.ability === 'magic_weapon' && c.target === 'hero')!);
    const hero = b.state.combatants.find(f => f.id === 'hero')!;
    expect(Effects.combatant(hero).weapon.enhancement).toBe(1);
    expect(hero.statuses.find(s => s.id === 'enchanted_weapon')?.source).toBe('a');
  });
  it('uses the wand’s own level and charges in the field and keeps battle-only wards for battle', () => {
    const items = { twig: { name: 'twig', description: 'A slender twig.',
      category: 'consumable', use: 'Cast armor on ally.', charges: 2, casterLevel: 1, source: { kyr: true } } };
    const catalog = ItemCatalog.of({ items });
    const c = CombatProjection.creature(adept([]));
    c.state.inventory = [{ id: 'twig1', definition: 'twig' }];
    const s = new CreatureStore(catalog, [c]);
    Items.consume(s, { owner: 'mage', target: 'mage', id: 'twig1', seed: 'oak' });
    expect(s.get('mage').state.conditions).toContainEqual(expect.objectContaining({
      id: 'mage_armored', remaining: 6, casterLevel: 1 }));
    expect(s.get('mage').state.inventory![0]!.charges).toBe(1);
    expect(Relief.of(ItemCatalog.canon, 'wand_of_blur')).toBeUndefined();
  });
});

describe('wizard preparation and travel', () => {
  it('spends three extra spell levels across two casts and keeps the preparation personal', async () => {
    const t = await road();
    await prepare(t, 'mnemonic_enhancer', 'spider_climb', 'jump');
    const cast = 'field_spell(t__member_party_1,';
    expect(offered(t, cast + 'mnemonic_enhancer,t__member_party_2)')).toBeUndefined();
    await press(t, cast + 'mnemonic_enhancer,t__member_party_1)');
    const state = () => storeOf(t).get(owner).state;
    expect(state().ready![3]).toEqual([]);
    const before = structuredClone(state().ready);
    await press(t, cast + 'spider_climb,t__member_party_2)');
    expect(state().conditions.find(s => s.id === 'extra_preparation')?.amount).toBe(1);
    await press(t, cast + 'jump,t__member_party_2)');
    expect(state().ready).toEqual(before);
    expect(state().conditions.some(s => s.id === 'extra_preparation')).toBeFalse();
  });
  it('recalls a real cast through a reload and excludes spells learned or cast later', () => {
    const mage = adept(['mages_lucubration', 'spider_climb', 'jump', 'darkvision']);
    const recall = lookup('mages_lucubration');
    expect(Spellcasting.affordable(mage, recall)).toBeFalse();
    const { cast } = trial(mage, []);
    cast('spider_climb');
    cast('mages_lucubration');
    cast('jump');
    const c = CombatProjection.creature(mage);
    const store = new CreatureStore(ItemCatalog.canon, [JSON.parse(JSON.stringify(c))]);
    const back = CombatProjection.fighter(store.catalog, store.get('mage'), 'fighters');
    expect(back.ready![5]).toHaveLength(1);
    expect(back.ready![0]).toHaveLength(1);
    expect(back.statuses.find(s => s.id === 'recalled_spell')?.recalled).toEqual(['spider_climb']);
    trial(back, []).cast('spider_climb');
    expect(back.ready![1]).toHaveLength(1);
    expect(back.statuses.some(s => s.id === 'recalled_spell')).toBeFalse();
    trial(back, []).cast('spider_climb');
    expect(back.ready![1]).toHaveLength(0);
  });
  it('forgets a cast and unused preparation after a day', () => {
    const mage = adept(['mages_lucubration', 'mnemonic_enhancer']);
    trial(mage, []).cast('mnemonic_enhancer');
    const store = new CreatureStore(ItemCatalog.canon, [CombatProjection.creature(mage)]);
    for (let i = 1; i <= 143; i++) { FieldUse.advance(store, i, []); }
    expect(Spellcasting.affordable(store.get('mage').state, lookup('mages_lucubration'))).toBeTrue();
    FieldUse.advance(store, 144, []);
    expect(store.get('mage').state.conditions).toEqual([]);
    expect(Spellcasting.affordable(store.get('mage').state, lookup('mages_lucubration'))).toBeFalse();
  });
  it('climbs without a roll and crosses cracks as mist until the spell wears off', () => {
    for (const id of ['spider_climb', 'levitate', 'gaseous_form']) {
      const s = armed(id, 5);
      enchant(s, id);
      const hero = s.get('hero');
      expect(Checks.automatic(hero, 'climbing')).toBeTrue();
      expect(PartyCapabilities.brings(s.catalog, 'through_cracks', hero)).toBe(id === 'gaseous_form');
      expect(Spellcasting.affordable(hero.state, lookup('melee'))).toBe(id !== 'gaseous_form');
      if (id === 'gaseous_form') {
        const target = CombatProjection.fighter(s.catalog, hero, 'fighters');
        const hit = { amount: 12, bonus: 0, type: 'slashing' };
        expect(KindDefenses.through(target, hit, false).reduction).toBe(10);
        expect(KindDefenses.through(target, { ...hit, tags: ['magic'] }, false).reduction).toBe(0);
      }
      for (let i = 0; i < 5; i++) { FieldUse.advance(s, i, []); }
      expect(Checks.automatic(s.get('hero'), 'climbing')).toBeFalse();
    }
  });
  it('scales Jump at fifth and ninth level', () => {
    for (const level of [1, 4, 5, 8, 9, 17]) {
      const s = armed('jump', level);
      const modifier = () => Checks.bonus(s.catalog, s.get('hero'), 'jumping').modifier;
      const before = modifier();
      enchant(s, 'jump');
      expect(modifier() - before).toBe(level < 5 ? 10 : level < 9 ? 20 : 30);
    }
  });
  it('lets either spellbook grant two hours of underwater breathing per level', () => {
    for (const id of ['water_breathing', 'water_breathing_divine']) {
      const s = armed(id, 5);
      enchant(s, id);
      expect(PartyCapabilities.brings(s.catalog, 'breathe_underwater', s.get('hero'))).toBeTrue();
      expect(s.get('hero').state.conditions[0]?.remaining).toBe(30);
      expect(s.get('mage').state.conditions[0]?.remaining).toBe(30);
    }
  });
  it('opens parley across a language barrier with either version of Tongues', () => {
    for (const id of ['tongues', 'tongues_divine']) {
      const s = armed(id);
      const kobold = content.character('warrior', 'enemy', 'goblins', 'kobold');
      const heard = () => Parley.heard(s.catalog,
        [CombatProjection.fighter(s.catalog, s.get('hero'), 'fighters'), kobold], 1, false);
      expect(heard()).toBeFalse();
      enchant(s, id);
      expect(heard()).toBeTrue();
    }
  });
  it('improves the caster’s first escape attempt by one step', () => {
    const mage = adept(['expeditious_retreat']);
    trial(mage, []).cast('expeditious_retreat');
    const b = new Battle({ id: 'run', combatants: [mage, foe()], abilities: Content.abilities }, 'run');
    expect(b.flight()).toBe(0.75);
  });
});
