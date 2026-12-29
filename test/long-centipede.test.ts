import { Targeting } from '../src/rules/targeting';
import { Summoning } from '../src/summoning';
import { Muster } from '../src/muster';
import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { AbilityUse } from '../src/ability-use';
import { Battle } from '../src/arena';
import { Canon } from '../src/canon/canon';
import { CombatProjection } from '../src/combat-projection';
import { Content } from '../src/content';
import { CreatureFidelity } from '../src/cli/srd-creature-fidelity';
import { Effects, type EffectContext } from '../src/effects';
import { Expressions } from '../src/rules/expressions';
import { Fighting } from '../src/rules/fighting';
import { CreatureSchema, type Creature } from '../src/creature';
import type { Fighter } from '../src/model';

// The long centipede by the SRD Medium monstrous centipede's numbers (mission-22/srd-proving-cases.md, case 63): a
// breed of Orsino's centipede, the old drain's under the first town. Four hit points at any rank; a bite of 1d6-1
// at the SRD's +2; AC 14 as Westernesse 7; saves of +2, +2 and +0; its poison a save against 10 or 1d3 off Dexterity
// (Numbed, a day on the world's clock), and a watch later a second save or 1d3 more, which accrues.
const c = new Content('long-centipede');
const kinds = ['fortitude', 'reflex', 'will'];
const sheet = (k: Creature) => {
  const f = CombatProjection.fighter(ItemCatalog.canon, k, 'goblins'), scores = Effects.scores(f) as Record<string, number>;
  return { hp: k.base.maxHp, armour: Fighting.armorClass(Effects.combatant(f)), blow: f.equipment.weapon.damage,
    saves: kinds.map(s => Fighting.statMod(scores[Canon.rules.saveKinds[s]!]!) + f.level + Effects.saveModifier(f, s)),
    abilities: k.base.abilities };
};
// One bitten, hardy enough to take bites, and frail in the Constitution a poison is saved by.
const bitten = (): Fighter => ({ ...c.character('warrior', 'w', 'fighters'), hp: 400, maxHp: 400, constitution: 3 });
const field = (f: Fighter, seed: string): EffectContext => ({ fighters: [f], turn: 1, events: [],
  expressions: new Expressions(seed), lapse: AbilityUse.lapse.bind(AbilityUse), content: c, abilities: [],
  retreat: false, location: null });
// A fight until the centipede's bite has laid its venom, and the one it bit as the fight leaves them.
const bite = (seed: string): Fighter | undefined => {
  const b = new Battle({ id: 'drain', combatants: [bitten(), c.creature('centipede/long', 'g', 'goblins', 2)],
    abilities: Content.abilities }, seed, 200);
  for (let i = 0; i < 40; i++) {
    const w = b.state.combatants.find(f => f.id === 'w')!;
    if (w.statuses.some(s => s.id === 'centipede_venom')) { return w; }
    if (b.state.actor === 'w') { b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen()); }
    else { b.step(b.chosen()); }
  }
  return undefined;
};
it('darkvision spares its bearer alone when the company has no light', () => {
  const party = ['centipede/long', 'beetle/fire', 'bat', 'human'].map(raceId =>
    c.createCreature(ItemCatalog.canon, raceId.replace('/', '_'), { raceId }));
  const fight = (dark: boolean) => new Muster(ItemCatalog.canon, party,
    party.map(k => ({ creatureId: k.id, team: 'fighters' })), { dark }).fighters;
  const lit = fight(false), dark = fight(true);
  expect(dark.every(f => f.statuses.some(s => s.id === 'in_the_dark'))).toBeTrue();
  expect(dark.map(f => !!Effects.modifiers(f).darkvision)).toEqual([true, true, true, false]);
  expect(dark.map((f, i) => Fighting.toHit(Effects.combatant(f)) - Fighting.toHit(Effects.combatant(lit[i]!))))
    .toEqual([0, 0, 0, -2]);
});

it('carries darkvision from ancestry into a fight on either side', () => {
  for (const race of ['dwarf', 'goblin', 'gnoll', 'kobold', 'minotaur', 'ogre', 'troll', 'human']) {
    for (const team of ['fighters', 'goblins'] as const) {
      const f = c.character('commoner', race, team, race);
      const lit = Fighting.toHit(Effects.combatant(f));
      f.statuses.push({ id: 'in_the_dark', remaining: 1, clock: 'until-removed' });
      expect(Fighting.toHit(Effects.combatant(f)) - lit).toBe(race === 'human' ? -2 : 0);
    }
  }
});

it('darkness reaches both sides and creatures called into the fight', () => {
  const make = (raceId: string) => c.createCreature(ItemCatalog.canon, raceId, { raceId });
  const ours = [make('human')], foes = [make('hound'), make('ghoul')];
  const fight = (dark: boolean) => new Muster(ItemCatalog.canon, [...ours, ...foes], Muster.opposed(ours, foes),
    { dark }).fighters;
  const hit = (f: Fighter) => Fighting.toHit(Effects.combatant(f));
  const lit = fight(false), dark = fight(true);
  expect(dark.map((f, i) => hit(f) - hit(lit[i]!))).toEqual([-2, -2, 0]);
  expect(Effects.modifiers(dark[2]!).seeInvisible).toBeFalsy();
  const context = field(dark[2]!, 'night');
  Summoning.call({ kind: 'summon', creature: 'hound', target: 'self' }, dark[2]!, context);
  const called = context.fighters[1]!;
  expect(called.statuses.filter(s => s.id === 'in_the_dark')).toHaveLength(1);
  const before = hit(called);
  called.statuses = [];
  expect(hit(called)).toBe(before + 2);
  expect(dark[2]!.statuses.some(s => s.id === 'in_the_dark')).toBeTrue();
});

it('blindsight finds invisible foes on the same plane and bypasses visual concealment', () => {
  const foe = bitten(), ghoul = c.creature('ghoul', 'ghoul', 'goblins', 1);
  foe.statuses.push({ id: 'greater_invisible', remaining: 3 });
  const hidden = { ...Effects.combatant(foe), modifiers: { concealment: 50 } };
  expect(Targeting.candidates('enemy', ghoul, [foe])).toEqual([]);
  expect(Fighting.concealment(Effects.combatant(ghoul), hidden)).toBe(50);
  for (const id of ['ooze', 'yrthak', 'dolphin/porpoise', 'whale/killer_whale']) {
    const hunter = c.creature(id, 'hunter', 'goblins', 1);
    expect(Targeting.candidates('enemy', hunter, [foe])).toEqual([foe]);
    expect(Fighting.concealment(Effects.combatant(hunter), hidden)).toBe(0);
    foe.statuses.push({ id: 'ethereal', remaining: 2 });
    expect(Targeting.candidates('enemy', hunter, [foe])).toEqual([]);
    expect(Targeting.reaches(hunter, foe, { kind: 'damage', target: 'enemy',
      amount: { kind: 'literal', value: 1 }, damageType: 'force' })).toBeFalse();
    foe.statuses.pop();
  }
});

describe('the long centipede by the SRD\'s numbers', () => {
  it('is the same centipede at every rank: 4, AC 7, a bite of 1d6, saves +2, +2, +0, without Orsino\'s venom', () => {
    const ranks = [1, 2, 5].map(level => sheet(c.createCreature(ItemCatalog.canon, `k${level}`, { raceId: 'centipede/long', level })));
    expect(ranks[1]).toEqual(ranks[0]!);
    expect(ranks[2]).toEqual(ranks[0]!);
    expect(ranks[0]).toMatchObject({ hp: 4, armour: 7, blow: '1d6', saves: [2, 2, 0] });
    expect(ranks[0]!.abilities).not.toContain('venomous_bite');
  });
  it('bites for 1d6-1 with a minimum of one', () => {
    const centipede = Effects.combatant(c.creature('centipede/long', 'k', 'goblins', 2));
    expect(centipede.weapon.damageBonus).toBe(-1);
    expect([1, 2, 6].map(rolled => Fighting.weaponDamage(centipede, rolled, false).amount)).toEqual([1, 1, 5]);
  });
  it('lays its venom where its bite lands: Numbed unless saved, and the venom working on, both on the world\'s clock', () => {
    const struck = 'abcdefgh'.split('').map(bite).filter((w): w is Fighter => !!w);
    expect(struck.length).toBeGreaterThan(0);
    for (const w of struck) {
      expect(w.statuses.find(s => s.id === 'centipede_venom')).toMatchObject({ remaining: 1, clock: 'world-time' });
      const numbed = w.statuses.find(s => s.id === 'numbed');
      if (!numbed) { continue; }
      expect(numbed).toMatchObject({ remaining: 144, clock: 'world-time' });
      expect(numbed.amount).toBeGreaterThanOrEqual(1);
      expect(Effects.scores(w).dexterity).toBe(Math.max(1, bitten().dexterity - numbed.amount!));
    }
    expect(struck.some(w => w.statuses.some(s => s.id === 'numbed'))).toBe(true);
  });
  it('works on a watch later, a second save or more off Dexterity added to what it took, and all of it back in a day', () => {
    const w: Fighter = { ...bitten(), statuses: [{ id: 'numbed', remaining: 144, clock: 'world-time', amount: 2 },
      { id: 'centipede_venom', remaining: 1, clock: 'world-time' }] };
    const ctx = field(w, 'watch');
    Effects.advance(w, 'world-time', ctx);
    const save = ctx.events.find(e => e.type === 'save');
    expect(save).toMatchObject({ kind: 'poison', difficulty: 10 });
    const numbed = w.statuses.filter(s => s.id === 'numbed');
    expect(numbed.length).toBe(1);
    const more = numbed[0]!.amount! - 2;
    expect(save!.success ? more === 0 : more >= 1 && more <= 3).toBe(true);
    // A second dose is a day from now; none, and the first runs on.
    expect(numbed[0]!.remaining).toBe(save!.success ? 143 : 144);
    expect(w.statuses.some(s => s.id === 'centipede_venom')).toBe(false);
    for (let i = 0; i < 144; i++) { Effects.advance(w, 'world-time', ctx); }
    expect(w.statuses).toEqual([]);
    expect(Effects.scores(w).dexterity).toBe(bitten().dexterity);
  });
  it('is ended before it works by what ends a poison by its kind (Cleanse), and what it laid stays', () => {
    const cleanse = (Canon.abilities.cleanse!.effects ?? []).find(e => e.kind === 'remove')!;
    if (cleanse.kind !== 'remove') { throw new Error('Cleanse removes'); }
    expect([Effects.removes(cleanse, 'centipede_venom'), Effects.removes(cleanse, 'numbed')]).toEqual([true, false]);
  });
  it('is the old drain\'s centipede under the first town, named by its base and its breed', () => {
    const drain = readFileSync('data/generation/town/undertown.kyrt', 'utf8');
    expect(drain).toContain('Species centipede. Variant long. Numbers 1. Level 2. Temperament territorial. Lair {t}_u_drain.');
    expect(drain).not.toContain('great_centipede');
  });
  it('passes the census in structure and resolution, its poison carried; Orsino\'s great centipede does not', () => {
    const row = CreatureFidelity.row('centipede/long');
    expect(row.grades).toEqual({ structural: 'pass', resolution: 'pass', identity: 'proved' });
    expect(row.specials.verdict).toBe('exact');
    expect(CreatureFidelity.row('centipede/great').grades.resolution).toBe('fail');
  });
});

describe('venomous breeds', () => {
  const families = [
    ['centipede', 'numbed', 'dexterity', [10, 10, 0, 11, 14, 17, 23], [1, 2, 0, 4, 6, 8, 12]],
    ['spider', 'venom_weak', 'strength', [10, 0, 12, 13, 16, 20, 28], [2, 0, 4, 6, 8, 12, 16]],
    ['viper', 'venom_sick', 'constitution', [10, 10, 11, 11, 14], [6, 6, 6, 6, 6]]
  ] as const;
  const sizes = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan', 'colossal'];
  const strike = (id: string, victim: Fighter, seed: string) => {
    const actor = c.creature(id, 'beast', 'goblins', 1);
    const ctx = { ...field(victim, seed), actor, fighters: [actor, victim] };
    AbilityUse.perform(Content.ability('melee')!, victim.id, ctx.expressions!, ctx);
    return ctx.events;
  };
  it('carries each breed’s own venom through the bite and the next watch', () => {
    for (const [family, status, stat, dcs, maxima] of families) {
      for (const [i, dc] of dcs.entries()) {
        if (!dc) { continue; } // The long centipede and pit spider have individual proofs.
        const breed = sizes[i] + '_' + family, id = (family === 'viper' ? 'snake' : family) + '/' + breed;
        const row = CreatureFidelity.row(id);
        const vision = Effects.modifiers(c.creature(id, 'watcher', 'goblins', 1)).darkvision;
        expect(!!vision, id).toBe(family !== 'viper');
        expect(CreatureFidelity.faithful(row), id).toBe(true);
        expect(row.specials.verdict, id).toBe('exact');
        const victim = bitten(), before = Effects.scores(victim)[stat];
        for (let attempt = 0; attempt < 40 && !victim.statuses.some(s => s.id === status); attempt++) {
          const events = strike(id, victim, 'dose-' + attempt);
          for (const e of events) {
            if (e.type === 'save' && e.kind === 'poison') { expect(e.difficulty, id).toBe(dc); }
          }
        }
        const loss = victim.statuses.find(s => s.id === status)?.amount;
        expect(loss, id).toBeGreaterThan(0);
        expect(loss!, id).toBeLessThanOrEqual(maxima[i]!);
        expect(Effects.scores(victim)[stat], id).toBe(Math.max(1, before - loss!));
        const doses = victim.statuses.filter(s => s.id === breed + '_venom').length;
        expect(doses, id).toBeGreaterThan(0);
        const restored = JSON.parse(JSON.stringify(victim)) as Fighter, ctx = field(restored, 'after');
        Effects.advance(restored, 'world-time', ctx);
        expect(ctx.events.flatMap(e => e.type === 'save' && e.kind === 'poison' ? [e.difficulty] : []), id)
          .toEqual(Array(doses).fill(dc));
      }
    }
  });
  it('lets every web spinner entangle prey separately from its bite', () => {
    for (const size of sizes.filter(s => s !== 'small')) {
      const actor = c.creature('spider/' + size + '_spider', 'beast', 'goblins', 1);
      const victim = { ...bitten(), dexterity: 1 };
      expect(actor.abilities).toContain('ensnare');
      for (let i = 0; i < 8 && !victim.statuses.length; i++) {
        const ctx = { ...field(victim, 'web-' + i), actor, fighters: [actor, victim] };
        AbilityUse.perform(Content.ability('ensnare')!, victim.id, ctx.expressions!, ctx);
      }
      expect(victim.statuses.map(s => s.id)).toEqual(['entangled']);
    }
  });
  it('saves independent doses, permits cleansing before onset and heals the injury separately', () => {
    const hero = c.createCreature(ItemCatalog.canon, 'patient', { classId: 'warrior', raceId: 'human' });
    const dose = { id: 'medium_viper_venom', remaining: 1, clock: 'world-time' as const };
    hero.state.conditions = [dose, { ...dose }, { ...dose, id: 'venom_sick', amount: 2, remaining: 144 }];
    CreatureSchema.validate(hero, ItemCatalog.canon);
    const victim = CombatProjection.fighter(ItemCatalog.canon, hero, 'fighters');
    hero.state.conditions.push({ ...dose, id: 'venom_sick' });
    expect(() => CreatureSchema.validate(hero, ItemCatalog.canon)).toThrow('Invalid creature conditions');
    const ctx = { ...field(victim, 'cure'), actor: victim };
    const cure = (id: string) => Effects.apply(Canon.abilities[id]!.effects!.find(e => e.kind === 'remove')!,
      victim, 0, ctx);
    cure('cleanse');
    Effects.advance(victim, 'world-time', ctx);
    expect(ctx.events.some(e => e.type === 'save')).toBe(false);
    expect(victim.statuses.map(s => s.id)).toEqual(['venom_sick']);
    cure('heal');
    expect(victim.statuses).toEqual([]);
  });
  it('blocks a penetrating bite and its delayed venom through the dretch’s own poison immunity', () => {
    const victim = c.creature('fiend/dretch', 'dretch', 'fighters', 1);
    victim.hp = victim.maxHp = 500;
    let wound = false;
    for (let i = 0; i < 80 && !wound; i++) {
      const events = strike('snake/huge_viper', victim, 'fang-' + i);
      wound = events.some(e => e.type === 'damage' && e.amount > 0);
      if (wound) {
        expect(events).toContainEqual(expect.objectContaining({ type: 'save', kind: 'poison', immune: true }));
      }
    }
    expect(wound).toBe(true);
    expect(victim.statuses.some(s => s.id === 'venom_sick' || s.id === 'huge_viper_venom')).toBe(false);
  });
  it('lowers a fixed creature’s Fortitude until its Constitution recovers', () => {
    const victim = c.creature('owlbear/fell', 'bear', 'fighters', 17);
    const fortitude = () => Fighting.statMod(Effects.scores(victim).constitution)
      + victim.level + Effects.saveModifier(victim, 'fortitude');
    expect(fortitude()).toBe(9);
    victim.statuses.push({ id: 'venom_sick', amount: 4, remaining: 1, clock: 'world-time' });
    expect(fortitude()).toBe(7);
    Effects.advance(victim, 'world-time', field(victim, 'recover'));
    expect(fortitude()).toBe(9);
  });
  it('keeps two doses independent and blocks both stages on an immune or unwounded target', () => {
    for (const shield of ['none', 'immune', 'guard']) {
      const victim = bitten();
      if (shield === 'immune') { victim.equipment.modifiers.immune = ['poison']; }
      if (shield === 'guard') { victim.equipment.modifiers.damageReduction = 100; }
      let hits = 0;
      for (let i = 0; hits < 2 && i < 40; i++) {
        const events = strike('snake/medium_viper', victim, 'ward-' + i);
        if (events.some(e => e.type === 'attack' && e.success)) { hits++; }
      }
      expect(hits).toBe(2);
      const count = shield === 'none' ? 2 : 0;
      expect(victim.statuses.filter(s => s.id === 'medium_viper_venom'), shield).toHaveLength(count);
      const ctx = field(victim, 'later');
      Effects.advance(victim, 'world-time', ctx);
      expect(ctx.events.filter(e => e.type === 'save' && e.kind === 'poison')).toHaveLength(count);
      if (!count) { expect(victim.statuses.some(s => s.id === 'venom_sick')).toBe(false); }
    }
  });
});
