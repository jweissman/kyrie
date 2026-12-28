import { trial, foe, lookup } from './support/spell-trial';
import { DoesRows } from '../src/presentation/does-rows';
import { SpellAreas } from '../src/spell-areas';
import { StatBlockCheck } from '../src/canon/stat-block-check';
import { Spellcasting } from '../src/rules/spellcasting';
import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/battle';
import { Content } from '../src/content';
import { CreatureStore } from '../src/creature-store';
import { FieldUse } from '../src/campaign/field-use';
import { DailyUses } from '../src/rules/daily-uses';
import { MechanicsText } from '../src/presentation/mechanics-text';
import type { Creature } from '../src/creature';

// Uses a day (the owner, 7 November): a dragon breathes three times a day, and a monster's own spells (a ghoul's
// paralysing touch) are drawn from Orsino's spells a day for a creature with no calling (2 + its level); spent in one
// fight they are still spent in the next, kept on the creature, and a night's rest gives them back.
const c = new Content('daily');
const tough = (x: Creature): Creature => ({ ...x, base: { ...x.base, maxHp: 900 }, state: { ...x.state, hp: 900 } });
const store = (kind: string, level: number) => new CreatureStore(ItemCatalog.canon, [
  tough(c.createCreature(ItemCatalog.canon, 'foe', { raceId: kind, level }, 'foe')),
  tough(c.createCreature(ItemCatalog.canon, 'hero', { raceId: 'human', classId: 'warrior', level: 5 }, 'hero'))]);
// A fight of a few rounds, the hero only waiting; whether the foe could use the ability on its turns, and what it did.
const fight = (s: CreatureStore, ability: string, seed: string, turns = 12) => {
  // The hero is not under test: whole for every fight, so that no fight ends before the foe has had its turns.
  const lease = s.acquire(['hero']), hero = s.get('hero');
  s.commit(lease, [{ ...hero, state: { ...hero.state, hp: 900 } }]); s.release(lease);
  const b = Battle.encounter(s, [{ creatureId: 'foe', team: 'goblins' }, { creatureId: 'hero', team: 'fighters' }],
    { seed, maxTurns: 200 });
  let offered = false;
  for (let i = 0; i < turns && !b.state.outcome; i++) {
    const legal = b.legalCommands();
    if (b.state.actor === 'foe' && legal.some(x => x.ability === ability)) { offered = true; }
    b.step(b.state.actor === 'hero' ? legal.find(x => x.ability === 'wait')! : b.chosen());
  }
  // Its spells draw on one store a day: what it cast of any of them counts against it (see DailyUses).
  const spells = Content.abilities.filter(a => a.spell).map(a => a.id);
  const counted = spells.includes(ability) ? spells : [ability];
  const used = b.events.filter(e => e.type === 'action' && e.command.actor === 'foe' && counted.includes(e.command.ability));
  b.close();
  return { offered, used: used.length };
};
const rest = (s: CreatureStore) => FieldUse.perform(s, ['foe'], { ability: 'camp_recovery', caster: 'foe',
  target: 'foe', seed: 'night', service: 'recover' });

describe('uses a day', () => {
  it('a dragon breathes three times a day: spent over fights, kept between them, and back after a night\'s rest', () => {
    const s = store('dragon/red_lineage', 5);
    let breaths = 0;
    for (let n = 0; n < 4 && breaths < 3; n++) { breaths += fight(s, 'breathe_fire', `day1-${n}`, 30).used; }
    expect(breaths).toBe(3);
    expect(s.get('foe').state.daily).toEqual({ used: { breathe_fire: 3 } });
    // Spent for the day: the next fight offers it no breath at all.
    expect(fight(s, 'breathe_fire', 'day1-spent', 30)).toEqual({ offered: false, used: 0 });
    // The day's uses go into a saved game with the creature, and come out of it.
    expect(new CreatureStore(ItemCatalog.canon, [structuredClone(s.get('foe'))]).get('foe').state.daily).toEqual({ used: { breathe_fire: 3 } });
    const rested = rest(s);
    expect(rested.some(e => e.type === 'gain' && e.detail === 'uses' && e.amount === 3)).toBe(true);
    expect(s.get('foe').state.daily).toBeUndefined();
    expect(fight(s, 'breathe_fire', 'day2', 30).used).toBeGreaterThan(0);
  });
  it('counts innate casts independently of slots and rejects overspending without changing either pool', () => {
    const spell = { id: 'fireball', spell: { level: 3 }, uses: 2 };
    const user = { level: 1, innate: ['fireball'], mana: 0, ready: [['open']], slots: [1] };
    expect(Spellcasting.casts(user, spell)).toBe(2);
    Spellcasting.spend(user, spell);
    expect(Spellcasting.casts(user, spell)).toBe(1);
    Spellcasting.spend(user, spell);
    expect(Spellcasting.casts(user, spell)).toBe(0);
    expect(() => Spellcasting.spend(user, spell)).toThrow('No daily uses');
    expect(user).toMatchObject({ slots: [1], daily: { cast: 2, used: { fireball: 2 } } });
    const student = { ...user, innate: [], daily: {} };
    expect(() => Spellcasting.spend(student, spell)).toThrow('No ready slot');
    expect(student.daily).toEqual({});
  });
  it('a ghoul casts its powers (touch, curse, drain) from its spells a day (2 + its level), then claws, until it rests', () => {
    const s = store('ghoul', 3);
    expect(DailyUses.castings(3)).toBe(5);
    let touches = 0;
    for (let n = 0; n < 8 && touches < 5; n++) { touches += fight(s, 'paralyzing_touch', `ghoul-${n}`, 40).used; }
    expect(touches).toBe(5);
    expect(s.get('foe').state.daily).toEqual({ cast: 5 });
    expect(fight(s, 'paralyzing_touch', 'ghoul-spent', 40)).toEqual({ offered: false, used: 0 });
    rest(s);
    expect(fight(s, 'paralyzing_touch', 'ghoul-rested', 40).offered).toBe(true);
  });
  it('a night in the open gives back one, as it gives back one slot', () => {
    const user = { daily: { cast: 2, used: { breathe_fire: 1 } } };
    expect(DailyUses.restore(user, 1)).toBe(1);
    expect(user.daily).toEqual({ cast: 1, used: { breathe_fire: 1 } });
  });
  it('is said where the power is described', () => {
    const breath = Content.abilities.find(a => a.id === 'breathe_fire')!;
    expect(MechanicsText.full(breath)).toContain('3 times a day, until a night\'s rest.');
  });
});

describe('spell-like powers', () => {
  it('uses the creature’s caster level and Charisma at every rank', () => {
    for (const [kind, remaining, difficulty] of [['fiend/dretch', 2, 13], ['mephit/ooze_mephit', 6, 15],
      ['mephit/water_mephit', 6, 15]] as const) {
      for (const rank of [1, 17]) {
        const actor = c.creature(kind, 'user', 'fighters', rank);
        const { context, cast } = trial(actor, [foe()]);
        context.areas = new SpellAreas();
        cast('stinking_cloud', 'foe');
        expect(context.areas.read()).toMatchObject([{ remaining }]);
        expect(context.events).toContainEqual(expect.objectContaining({ type: 'save', difficulty }));
        expect(context.castingLevel).toBeUndefined();
        expect(actor.daily).toEqual({ used: { stinking_cloud: 1 } });
      }
    }
  });
  it('checks resistance at level two and spends only Scare', () => {
    const actor = c.creature('fiend/dretch', 'user', 'fighters', 17);
    const { context, cast } = trial(actor, [c.creature('pixie', 'foe', 'goblins', 1), foe('other')]);
    cast('scare', 'foe');
    expect(context.events).toContainEqual(expect.objectContaining({ type: 'resist', level: 2, target: 'foe' }));
    expect(context.events.some(e => e.type === 'save' && e.target === 'other')).toBe(false);
    expect(actor.daily).toEqual({ used: { scare: 1 } });
    expect(Spellcasting.casts(actor, lookup('scare'))).toBe(0);
    expect(Spellcasting.casts(actor, lookup('stinking_cloud'))).toBe(1);
  });
  it('keeps separate powers through fights and restores each once per day', () => {
    const encounter = (s: CreatureStore) => {
      const battle = Battle.encounter(s, [{ creatureId: 'foe', team: 'goblins' }, { creatureId: 'hero', team: 'fighters' }],
        { seed: 'dretch' });
      if (battle.state.actor === 'hero') { battle.step(battle.legalCommands().find(x => x.ability === 'wait')!); }
      expect(battle.state.actor).toBe('foe');
      return battle;
    };
    const s = store('fiend/dretch', 1);
    const first = encounter(s);
    first.step(first.legalCommands().find(x => x.ability === 'scare')!);
    first.close();
    const saved = new CreatureStore(ItemCatalog.canon, JSON.parse(JSON.stringify([s.get('hero'), s.get('foe')])));
    const rows = DoesRows.of(ItemCatalog.canon, saved.get('foe')).does;
    expect(rows.find(r => r.id === 'scare')).toMatchObject({ from: 'innate', dc: 12, left: 0 });
    expect(rows.find(r => r.id === 'stinking_cloud')).toMatchObject({ from: 'innate', dc: 13, left: 1 });
    const next = encounter(saved);
    expect(next.legalCommands().some(x => x.ability === 'scare')).toBe(false);
    next.step(next.legalCommands().find(x => x.ability === 'stinking_cloud')!);
    next.close();
    rest(saved);
    expect(saved.get('foe').state.daily?.used).toEqual({ scare: 1, stinking_cloud: 1 });
    const night = (day: number) => FieldUse.perform(saved, ['foe'], { ability: 'camp_recovery', caster: 'foe',
      target: 'foe', seed: 'night', service: 'recover', recovery: { kind: 'night', day } });
    night(7);
    expect(saved.get('foe').state.daily).toEqual({ restoredOn: 7 });
    const again = encounter(saved);
    again.step(again.legalCommands().find(x => x.ability === 'scare')!);
    again.close();
    night(7);
    expect(saved.get('foe').state.daily?.used).toEqual({ scare: 1 });
    night(8);
    expect(saved.get('foe').state.daily).toEqual({ restoredOn: 8 });
  });
  it('rejects unknown powers and invalid allowances', () => {
    const spells = { scare: { spell: {} } };
    expect(StatBlockCheck.powers({ scare: { castingLevel: 2, uses: 1 } }, spells)).toEqual([]);
    expect(StatBlockCheck.powers({ wait: { castingLevel: 2, uses: 1 } }, spells)).toHaveLength(1);
    for (const power of [{ castingLevel: 2, uses: 0 }, { castingLevel: 1.5, uses: 1 }]) {
      expect(StatBlockCheck.powers({ scare: power }, spells)).toHaveLength(1);
    }
  });
});
