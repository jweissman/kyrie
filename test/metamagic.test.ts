import { describe, expect, it } from 'bun:test';
import source from '../data/sources/srd35/spells.json';
import concordance from '../data/sources/srd35/concordance.json';
import { Battle } from '../src/battle';
import { Content } from '../src/content';
import { ItemCatalog } from '../src/item-catalog';
import { Effects } from '../src/effects';
import { Advancement } from '../src/rules/advancement';
import { Metamagic } from '../src/rules/metamagic';
import { Spellcasting } from '../src/rules/spellcasting';
import { CombatModel } from '../src/ui/combat-model';
import { ChoiceList } from '../src/presentation/choice-list';
import { adept, content, foe, lookup, trial } from './support/spell-trial';

const feats = ['extend_spell', 'empower_spell', 'maximize_spell'];
const trained = (abilities: string[], level = 13) => ({ ...adept(abilities, level), traits: [...feats] });
const fight = (mage: ReturnType<typeof adept>, target = foe()) =>
  new Battle({ id: 'metamagic', combatants: [mage, target], abilities: Content.abilities }, 'spell');
const commands = (b: Battle) => b.legalCommands().map(c => c.ability);
const choose = (b: Battle, id: string) => b.step(b.legalCommands().find(c => c.ability === id)!);
const screen = (b: Battle) => CombatModel.build(b, undefined, undefined, { quick: true });

describe('metamagic at the moment of casting', () => {
  it('offers each feat at advancement to a caster with a suitable spell and a slot after rest', () => {
    const seen = new Set<string>();
    for (let i = 0; seen.size < 3 && i < 50; i++) {
      const c = content.createCreature(ItemCatalog.canon, 'wren' + i, { classId: 'mage', raceId: 'human', level: 9 });
      c.base.abilities = ['fireball', 'fire_shield', 'magic_missile'];
      c.state.advances = { qualities: 0, spells: 0, perks: 1 };
      const feat = Advancement.perks(c).find(f => feats.includes(f) && !seen.has(f));
      if (!feat) { continue; }
      Advancement.perk(c, feat);
      expect(c.traits).toContain(feat);
      seen.add(feat);
      expect(Metamagic.offers(feat, { ...c, base: { ...c.base, maxSlots: [] } })).toBe(false);
    }
    expect(seen).toEqual(new Set(feats));
  });
  it('previews the higher slot and capped damage, keeps the original save and pays once', () => {
    const id = 'maximize_spell__fireball', b = fight(trained(['fireball']));
    const view = screen(b);
    expect(view.abilities.find(a => a.id === id)).toMatchObject({ name: 'Maximized Fireball', price: '6th-level slot',
      spell: { level: 6, ready: 8 }, targets: [{ id: 'foe', harm: [30, 60] }] });
    const rows = ChoiceList.combat(view).find(group => group.id === 'spells')!.choices;
    expect(rows.find(r => r.command === id + '>foe')?.note).toContain('6th-level slot');
    expect(rows.find(r => r.command === id + '>foe')?.emblem).toBe(rows.find(r => r.command === 'fireball>foe')?.emblem);
    expect(commands(b)).toContain('fireball');
    const cast = choose(b, id);
    expect(cast.find(e => e.type === 'save')).toMatchObject({ die: 20, success: true });
    expect(cast.find(e => e.type === 'damage')).toMatchObject({ amount: 30, modifiers: { halfSave: true } });
    const full = trial(trained(['fireball']), [foe()], 'core');
    full.cast(id, 'foe');
    expect(full.context.events.find(e => e.type === 'save')).toMatchObject({ success: false });
    expect(full.context.events.find(e => e.type === 'damage')).toMatchObject({ amount: 60 });
    const ordinary = choose(fight(trained(['fireball'])), 'fireball');
    for (const events of [cast, ordinary]) {
      expect(events.find(e => e.type === 'save')).toMatchObject({ kind: 'reflex', difficulty: 10 + 3 + 6, modifier: -5 });
    }
    const caster = b.state.combatants.find(f => f.id === 'mage')!;
    expect(caster.slots).toEqual([2, 2, 2, 2, 2, 1, 2, 2, 2]);
    expect(caster.abilities).not.toContain(id);
    expect(lookup(id).spell).toEqual(lookup('fireball').spell);
    expect(lookup('fireball').effects[0]).toMatchObject({ amount: { expression: 'roll(cappedLevel(10), 6)' } });
    expect(choose(fight(trained(['fireball'])), id)).toEqual(cast);
  });
  it('maximizes the dice on each missile and still halves a saved fireball', () => {
    const events = choose(fight(trained(['magic_missile'])), 'maximize_spell__magic_missile');
    expect(events.flatMap(e => e.type === 'damage' ? [e.amount] : [])).toEqual([5, 5, 5, 5, 5]);
    const fast = { ...foe(), dexterity: 65 };
    const cast = choose(fight(trained(['fireball']), fast), 'maximize_spell__fireball');
    expect(cast.find(e => e.type === 'damage')).toMatchObject({ amount: 30 });
  });
  it('empowers a single normal healing roll including its capped bonus and shares the original cooldown', () => {
    const heal = (id: string) => {
      const c = trained(['cure']);
      c.classId = 'cleric'; c.hp = 100;
      trial(c, [foe()]).cast(id);
      expect(c.cooldowns.cure).toBe(1);
      return c.hp - 100;
    };
    expect(heal('empower_spell__cure')).toBe(Math.floor(heal('cure') * 1.5));
    expect(heal('maximize_spell__cure')).toBe(13);
    expect(lookup('maximize_spell__heal')).toBeUndefined();
  });
  it('doubles a timed ward, without changing its strength or extending an instantaneous or concentration spell', () => {
    const c = trained(['fire_shield']);
    trial(c, [foe()]).cast('extend_spell__fire_shield');
    expect(c.statuses).toContainEqual(expect.objectContaining({ id: 'warm_shield', remaining: 26 }));
    expect(Effects.modifiers(c).resistances?.cold).toBe(0.5);
    expect(c.slots![4]).toBe(1);
    for (const id of ['flare', 'fireball', 'shout', 'silent_image', 'curse', 'flesh_to_stone', 'calm_emotions']) {
      expect(lookup('extend_spell__' + id)).toBeUndefined();
    }
  });
  it('keeps a summoned creature twice as long and leaves a normal casting alone', () => {
    for (const [id, rounds] of [['extend_spell__summon_monster', 26], ['summon_monster', 13]] as const) {
      const c = trained(['summon_monster']);
      const { cast, context } = trial(c, [foe()]);
      cast(id);
      expect(context.fighters.find(f => f.summoner === c.id)?.summonedRounds).toBe(rounds);
    }
  });
  it('charges for a modified cantrip even on a missed touch, then falls back to a higher ready slot', () => {
    const c = trained(['ray_of_frost']);
    const id = 'maximize_spell__ray_of_frost';
    c.ready![2] = []; c.slots![2] = 0;
    const enemy = { ...foe(), dexterity: 200 };
    const { cast, context } = trial(c, [enemy]);
    expect(Spellcasting.slotFor(c, lookup(id))).toBe(3);
    const row = screen(fight(c)).abilities.find(a => a.id === id);
    expect(row?.price).toBe('4th-level slot');
    expect(row?.text).toContain('Takes a fourth-level slot.');
    cast(id, 'foe');
    expect(c.slots![3]).toBe(1);
    expect(context.events.find(e => e.type === 'attack')).toMatchObject({ success: false });
    expect(enemy.hp).toBe(300);
    expect(Spellcasting.needsSlot(lookup('ray_of_frost'))).toBe(false);
  });
  it('offers no extension for an instant, a permanent effect or a concentration spell in the SRD', () => {
    const spells = source.spells as Record<string, { duration: string }>;
    const fixed = Object.entries(concordance.spells).filter(([, key]) =>
      /^(instantaneous|permanent|concentration)/i.test(spells[key]!.duration));
    expect(fixed.filter(([id]) => lookup('extend_spell__' + id))).toEqual([]);
  });
  it('rejects a forged command and excludes innate, unaffordable and stacked forms', () => {
    const c = trained(['magic_missile', 'fireball'], 9), id = 'maximize_spell__fireball';
    c.innate = ['magic_missile'];
    const b = fight(c);
    expect(commands(b)).toContain('empower_spell__fireball');
    expect(commands(b)).not.toContain(id);
    expect(commands(b)).not.toContain('empower_spell__magic_missile');
    expect(lookup('maximize_spell__empower_spell__fireball')).toBeUndefined();
    const untrained = fight(adept(['fireball']));
    expect(() => untrained.step({ actor: 'mage', ability: id, target: 'foe' })).toThrow('Illegal combat command');
    const spent = trained(['fireball']);
    spent.ready = spent.ready!.map((r, i) => i < 4 ? r : []);
    spent.slots = spent.ready.map(r => r.length);
    expect(commands(fight(spent)).filter(k => k.endsWith('fireball'))).toEqual(['fireball']);
  });
});
