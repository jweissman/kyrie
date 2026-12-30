import { describe, expect, it } from 'bun:test';
import { adept, foe, trial, lookup } from './support/spell-trial';
import { AbilityUse } from '../src/ability-use';
import { Expressions } from '../src/rules/expressions';
import { SpellAreas } from '../src/spell-areas';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { Effects } from '../src/effects';
import { Fighting } from '../src/rules/fighting';
import { Positions } from '../src/rules/positions';
import type { CombatEvent, Fighter } from '../src/model';

// Entangle, the SRD's (doc/architecture/mission-22/srd-proving-cases.md (archived: docs-prune-2026-12-28), case 31):
// grass and roots rise in a burst,
// on friend and foe, a Reflex save at the spell’s difficulty for a first-level spell, and whoever fails is held fast,
// striking and dodging badly, for a minute a casting level (case 46), where Orsino's held three against 15
// and the caster's whole level. This spec is its play-identity test.
const c = new Content('entangle');
const vines = Content.abilities.find(a => a.id === 'entangle')!;
const hardy = (f: Fighter): Fighter => ({ ...f, level: 3, hp: 400, maxHp: 400 });
const cleric = (): Fighter => ({ ...hardy(c.character('cleric', 'cleric', 'fighters')), wisdom: 16,
  abilities: ['entangle'], maxSlots: [0, 1], slots: [0, 1], prepared: [[], ['entangle']], ready: [[], ['entangle']] });
const battle = (seed: string) => {
  const b = new Battle({ id: 'vines', combatants: [hardy(c.character('warrior', 'warrior', 'fighters')), cleric(),
    hardy(c.character('warrior', 'g1', 'goblins')), hardy(c.character('warrior', 'g2', 'goblins'))],
  abilities: Content.abilities }, seed, 200);
  for (let i = 0; i < 40 && b.state.actor !== 'cleric'; i++) {
    b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
  }
  return b;
};
const saves = (events: CombatEvent[]) => events.flatMap(e => e.type === 'save' && !e.against ? [e] : []);
const held = (b: Battle) => b.state.combatants.flatMap(f => f.statuses.filter(s => s.id === 'entangled')
  .map(s => [f.id, s.remaining]));
describe('Entangle, by the SRD\'s numbers', () => {
  it('charges one slot and tests the caster before a persistent area can form', () => {
    for (const trained of [false, true]) {
      const actor = { ...adept(['incendiary_cloud']), constitution: 10, skills: trained ? ['concentration'] : [] };
      const mark = foe(), { context } = trial(actor, [mark]);
      context.areas = new SpellAreas();
      actor.statuses.push({ id: 'entangled', remaining: 2 });
      expect(Effects.scores(actor).dexterity).toBe(actor.dexterity - 4);
      const dice = new Expressions('vines');
      dice.numberAt = () => 17;
      const result = AbilityUse.perform(lookup('incendiary_cloud'), mark.id, dice, context);
      expect(context.events.filter(e => e.type === 'check')).toMatchObject([{
        actor: actor.id, skill: 'concentration', difficulty: 23, die: 17, trained: trained ? 6 : 0, success: trained,
      }]);
      expect(actor.slots![7]).toBe(1);
      expect(context.areas.read()).toHaveLength(trained ? 1 : 0);
      expect(mark.hp < 300).toBe(trained);
      if (!trained) {
        expect(result.outcome).toBe('failure');
        expect(context.events.map(e => e.type)).toEqual(['action', 'check']);
        expect(context.aim).toBeUndefined();
        expect(context.spell).toBeUndefined();
      }
    }
  });
  it('loses an interrupted Implosion without leaving a free continuation', () => {
    const actor = { ...adept(['implosion']), constitution: 10 }, mark = foe();
    actor.statuses.push({ id: 'entangled', remaining: 1 });
    const { context } = trial(actor, [mark]);
    AbilityUse.perform(lookup('implosion'), mark.id, new Expressions('failed'), context);
    expect(context.events.at(-1)).toMatchObject({ type: 'check', difficulty: 24, success: false });
    expect([actor.slots![8], actor.channel, mark.hp]).toEqual([1, undefined, 300]);
  });
  it('is a first-level transmutation of Nature, a burst saved against with Reflex at the spell’s difficulty', () => {
    const e = vines.effects[0]!;
    expect([vines.spell!.level, vines.spell!.school, vines.spell!.domain, Positions.area(vines), e.save?.kind])
      .toEqual([1, 'transmutation', 'nature', 'burst', 'reflex']);
    // Wisdom 16 and the third level: 11 plus 3; the warrior beside the foes is caught too.
    const rolls = saves(battle('a').step({ actor: 'cleric', ability: 'entangle', target: 'g1' }));
    expect(rolls.map(r => r.type === 'save' && [r.target, r.difficulty]))
      .toEqual([['warrior', 14], ['g1', 14], ['g2', 14]]);
  });
  it('holds whoever fails for a minute a level (thirty rounds at the third), two worse to hit, and not whoever saves', () => {
    const seen = new Set<boolean>();
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
      // Held as laid, for thirty rounds (the status's event): the step may run on into the next round, which ticks
      // down whoever has had its turn, so the state is read for who is held, the event for how long.
      const b = battle(seed), events = b.step({ actor: 'cleric', ability: 'entangle', target: 'g1' }), rolls = saves(events);
      const failed = rolls.flatMap(r => r.type === 'save' && !r.success ? [r.target] : []);
      rolls.forEach(r => seen.add(r.type === 'save' && !!r.success));
      expect(events.flatMap(e => e.type === 'status' && e.detail === 'entangled' ? [[e.target, e.amount]] : []))
        .toEqual(failed.map(id => [id, 30]));
      expect(held(b).map(([id]) => id)).toEqual(failed);
      for (const id of failed) {
        const f = b.state.combatants.find(x => x.id === id)!, mark = Effects.combatant(b.state.combatants[0]!);
        expect(Fighting.chance(Effects.combatant(f), mark))
          .toBeLessThan(Fighting.chance(Effects.combatant({ ...f, statuses: [] }), mark));
      }
    }
    expect([...seen].sort()).toEqual([false, true]);
  });
});
