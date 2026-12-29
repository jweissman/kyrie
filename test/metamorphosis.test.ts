import { ModuleWriter } from 'kyr-lang';
import { CombatChecks } from '../src/rules/combat-checks';
import { ItemCatalog } from '../src/item-catalog';
import { DoesRows } from '../src/presentation/does-rows';
import { WornSlots } from '../src/presentation/worn-slots';
import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { FieldUse } from '../src/campaign/field-use';
import { CombatProjection } from '../src/combat-projection';
import { CreatureStore } from '../src/creature-store';
import { Effects } from '../src/effects';
import { PartyCapabilities } from '../src/rules/party-capabilities';
import { owner, storeOf, prepare, press, road } from './support/field-magic';
import { offered } from './support/mint';
import { Tiny } from './support/tiny';
import { adept, foe, trial } from './support/spell-trial';

describe('Metamorphosis', () => {
  it('slips under a door as a mouse and leaves the bolt open when the form ends', async () => {
    const t = await Tiny.start(`
      Place keep "the keep" is settlement.
      Place cell "the passage" is room within keep.
      Company party "You" of 1 at cell.
      Place office "the rent office" is room within keep.
      Passage door "the door" is door between cell and office.
      Thing skelter_door "the rent-office door" on door {
        State locked blocking "The bolt shoots home.".
        State open "The door stands open.".
        Change unbolt "Slip beneath the door and tug the loop on the bolt" from locked to open needing through_cracks.
        Change pick "Pick the rent-office lock" from locked to open needing lockwork.
        Change force "Put a shoulder to the rent-office door" from locked to open needing brawn.
      }
      Goal false.`, { horizon: ['canon', 'probing'],
      party: [{ name: 'Wren', raceId: 'human', classId: 'mage', level: 13, traits: ['metamorph'] }] });
    await prepare(t, 'polymorph');
    const able = () => t.world.test({ kind: 'call', name: 'capable', args: ['party', 'through_cracks'] });
    expect(able()).toBeFalse();
    expect(offered(t, 'go(')).toBeUndefined();
    const slip = t.journey.choices().find(c => c.command?.includes('+cast(polymorph__mouse,'));
    expect(slip?.command).toContain('unbolt');
    await t.perform(slip!.command!);
    expect(able()).toBeTrue();
    expect(storeOf(t).get(owner).state.ready![3]).toEqual([]);
    await t.perform('wait');
    await t.perform('wait');
    expect(able()).toBeFalse();
    expect(offered(t, 'go(')).toContain('t__office');
    await press(t, 'go(');
  });
  it('takes shark form on the road at either spell duration and breathes underwater until expiry', async () => {
    for (const spell of ['polymorph', 'shapechange']) {
      const t = await road(false, 1, 17);
      await prepare(t, spell);
      const choice = spell + '__shark';
      await press(t, 'field_spell(t__member_party_1,' + choice + ',t__member_party_1)');
      const saved = storeOf(t), store = new CreatureStore(saved.catalog, JSON.parse(JSON.stringify(saved.snapshot)));
      const c = store.get(owner);
      const breathes = () => PartyCapabilities.brings(store.catalog, 'breathe_underwater', store.get(owner));
      expect(breathes()).toBeTrue();
      const f = CombatProjection.fighter(store.catalog, c, 'fighters');
      expect(f.equipment.weapon.id).toBe('bite');
      expect(Effects.scores(f)).toMatchObject({ strength: 13, dexterity: 15, constitution: 13 });
      const watches = spell === 'polymorph' ? 2 : 17;
      expect(c.state.conditions.find(s => s.id === 'shark_form')?.remaining).toBe(spell === 'polymorph' ? 170 : 1700);
      for (let i = 1; i < watches; i++) { FieldUse.advance(store, i, []); }
      expect(breathes()).toBeTrue();
      FieldUse.advance(store, watches, []);
      expect(breathes()).toBeFalse();
    }
  });
  it('borrows a wolf trip, a constrictor hold and spider venom only on landed bites', () => {
    for (const [form, status] of [['wolf', 'prone'], ['constrictor', 'held_fast'], ['spider', 'medium_spider_venom']] as const) {
      const id = 'polymorph', seen = new Set<boolean>();
      for (let n = 0; n < 80 && seen.size < 2; n++) {
        const mage = adept([id, 'melee']), victim = foe();
        const { cast, context } = trial(mage, [victim], form + n);
        cast(id + '__' + form);
        cast('melee', victim.id);
        const attack = context.events.find(e => e.type === 'attack')!;
        const effect = victim.statuses.find(s => s.id === status);
        if (!attack.success) { expect(effect).toBeUndefined(); seen.add(false); }
        if (!effect) { continue; }
        seen.add(true);
        if (form === 'spider') {
          expect(effect.clock).toBe('world-time');
          expect(context.events.some(e => e.type === 'save' && e.kind === 'poison')).toBeTrue();
        } else {
          expect(context.events.some(e => e.type === 'check' && e.success
            && e.skill === (form === 'wolf' ? 'trip' : 'grapple'))).toBeTrue();
        }
      }
      expect(seen.size, form).toBe(2);
    }
  });
  it('offers seven animal shapes and the dragon at the summit of both books', () => {
    for (const id of ['shapechange', 'shapechange_divine']) {
      const mage = adept([id]);
      if (id.endsWith('divine')) { mage.classId = 'cleric'; mage.wisdom = 22; }
      const battle = new Battle({ id, combatants: [mage, foe()], abilities: Content.abilities }, 'summit');
      const forms = battle.legalCommands().filter(c => c.ability.startsWith(id));
      expect(forms).toHaveLength(8);
      expect(forms.every(c => c.target === mage.id)).toBeTrue();
      battle.step(forms.find(c => c.ability.endsWith('__bear'))!);
      const changed = battle.state.combatants.find(f => f.id === mage.id)!;
      expect(changed.slots![8]).toBe(1);
      expect(changed.equipment.routine?.map(w => w.id)).toEqual(['claws', 'claws', 'bite']);
    }
  });
});

describe('One casting in many bodies', () => {
  it('switches once on later turns in both books without losing the ordinary action', () => {
    for (const id of ['shapechange', 'shapechange_divine']) {
      const mage = adept([id]);
      if (id.endsWith('divine')) { mage.classId = 'cleric'; mage.wisdom = 22; }
      mage.slots![8] = 1;
      mage.ready![8] = [id]; mage.prepared![8] = [id];
      const b = new Battle({ id, combatants: [mage, foe()], abilities: Content.abilities }, 'switch');
      const pick = (ability: string) => b.legalCommands().find(c => c.ability === ability);
      const self = () => b.state.combatants.find(f => f.id === mage.id)!;
      const body = () => self().statuses.find(s => s.shapechange === id)!;
      const next = () => { while (b.acting !== mage.id && !b.view.outcome) { b.act(); } };
      expect(pick(id + '__become_bear')).toBeUndefined();
      b.step(pick(id + '__eagle')!);
      next();
      for (const [form, status] of [['bear', 'polymorphed'], ['dragon', 'shapechanged'], ['shark', 'shark_form']] as const) {
        const before = body(), turn = b.view.turn;
        expect(before.dispelGroup).toBeDefined();
        b.step(pick(id + '__become_' + form)!);
        expect(body()).toEqual({ ...before, id: status });
        expect(self().slots![8]).toBe(0);
        expect(b.view.turn).toBe(turn);
        expect(b.offered.some(c => c.ability.includes('__become_'))).toBeFalse();
        expect(pick('melee')).toBeDefined();
        b.step(pick('wait')!);
        next();
      }
    }
  });
  it('changes on the road with an empty slot and keeps the original expiry across a reload', async () => {
    const t = await road(false, 1, 17);
    await prepare(t, 'shapechange');
    await press(t, 'field_spell(t__member_party_1,shapechange__mouse,t__member_party_1)');
    const store = storeOf(t), mouse = store.get(owner).state.conditions.find(s => s.id === 'mouse_form')!;
    expect(store.get(owner).state.ready![8]).toEqual([]);
    await press(t, 'field_spell(t__member_party_1,shapechange__become_shark,t__member_party_1)');
    FieldUse.advance(store, 1, []);
    const saved = new CreatureStore(store.catalog, JSON.parse(JSON.stringify(store.snapshot)));
    const shark = saved.get(owner).state.conditions.find(s => s.id === 'shark_form')!;
    expect(shark.dispelGroup).toBe(mouse.dispelGroup);
    expect(shark.remaining).toBeLessThan(mouse.remaining);
    expect(PartyCapabilities.brings(saved.catalog, 'through_cracks', saved.get(owner))).toBeFalse();
    expect(PartyCapabilities.brings(saved.catalog, 'breathe_underwater', saved.get(owner))).toBeTrue();
    FieldUse.perform(saved, [owner], { ability: 'shapechange__become_spider', caster: owner, target: owner, seed: 'web' });
    expect(saved.get(owner).state.conditions.find(s => s.id === 'spider_form')).toEqual({ ...shark, id: 'spider_form' });
    for (let i = 1; i <= 17; i++) { FieldUse.advance(saved, i, []); }
    expect(() => FieldUse.perform(saved, [owner],
      { ability: 'shapechange__become_mouse', caster: owner, target: owner, seed: 'late' })).toThrow();
  });
  it('charts a path by air while the company stays behind', async () => {
    const t = await road(false, 2, 17);
    await prepare(t, 'polymorph');
    expect(offered(t, 'fly_ahead(')).toBeUndefined();
    await press(t, 'field_spell(t__member_party_1,polymorph__eagle,t__member_party_2)');
    await press(t, 'fly_ahead(t__cave,t__member_party_2)');
    expect(t.world.test(ModuleWriter.call('at', 'party', 't__green'))).toBeTrue();
    expect(t.world.test(ModuleWriter.call('charted', 'party', 't__cave'))).toBeTrue();
    expect(t.world.test(ModuleWriter.call('been', 'party', 't__cave'))).toBeFalse();
    expect(offered(t, 'fly_ahead(')).toBeUndefined();
  });
  it('lists a staff’s power only while its bearer can use it', () => {
    const book = ItemCatalog.canon, c = CombatProjection.creature(adept(['shapechange', 'celerity']));
    c.state.inventory = [{ definition: 'staff_of_the_anchor', id: 'anchor', equipped: true }];
    const rows = (owner: typeof c) => DoesRows.of(book, owner).does;
    expect(rows(c).some(r => r.id === 'gravity_well')).toBeTrue();
    expect(rows(c).find(r => r.id === 'celerity')?.does).toContain('one action');
    expect(rows(c).find(r => r.id === 'shapechange')?.does).toContain('change once');
    const f = CombatProjection.fighter(book, c, 'fighters');
    const b = new Battle({ id: 'staff', combatants: [f, foe()], abilities: Content.abilities }, 'switch');
    const pick = (ability: string) => b.legalCommands().find(cmd => cmd.ability === ability);
    const sheet = () => rows(CombatProjection.creature(b.state.combatants[0]!, c)).map(r => r.id);
    b.step(pick('shapechange__mouse')!);
    for (let i = 0; i < 10 && b.acting !== f.id; i++) { b.act(); }
    expect(sheet()).not.toContain('gravity_well');
    expect(pick('gravity_well')).toBeUndefined();
    b.step(pick('shapechange__become_dragon')!);
    expect(sheet()).toContain('gravity_well');
    expect(pick('gravity_well')).toBeDefined();
  });
  it('melds armour, shield and weapon hooks until the animal returns to its own body', () => {
    const book = ItemCatalog.canon, c = CombatProjection.creature(adept(['polymorph', 'shapechange']));
    c.state.inventory = ['chainmail', 'round_shield', 'longsword_of_flames', 'boots_of_elvenkind'].map(definition =>
      ({ id: 'owned_' + definition, definition, equipped: true }));
    const f = CombatProjection.fighter(book, c, 'fighters'), gear = structuredClone(f.equipment);
    expect(gear).toMatchObject({ armorAc: 5, shield: 1 });
    expect(gear.hooks.onAttackHit).toHaveLength(1);
    expect(CombatChecks.bonus(f, 'stealth', 'dexterity').trained).toBeGreaterThan(0);
    const { cast } = trial(f, [foe()]);
    cast('polymorph__wolf');
    expect(f.equipment).toMatchObject({ armorAc: 0, hooks: {}, modifiers: {} });
    expect(f.equipment.shield).toBeUndefined();
    expect(CombatChecks.bonus(f, 'stealth', 'dexterity').trained).toBe(0);
    const held = CombatProjection.creature(f, c);
    expect(held.state.inventory).toEqual(c.state.inventory);
    expect(WornSlots.of(book, held).filter(s => s.item?.stowed)).toHaveLength(4);
    expect(PartyCapabilities.brings(book, 'stealth', held)).toBeFalse();
    const restored = CombatProjection.fighter(book, held, 'fighters');
    const { context, cast: again } = trial(restored, [foe()]);
    expect(() => again('shapechange__become_eagle')).toThrow();
    restored.statuses.find(s => s.id === 'wolf_form')!.remaining = 0;
    Effects.expire(restored, () => true, context);
    expect(restored.equipment).toEqual(gear);
    expect(CombatChecks.bonus(restored, 'stealth', 'dexterity').trained).toBeGreaterThan(0);
  });
});
