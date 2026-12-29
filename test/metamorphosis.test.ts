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
