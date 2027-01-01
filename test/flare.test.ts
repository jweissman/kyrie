import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Canon } from '../src/canon/canon';
import { Content } from '../src/content';
import type { CombatEvent, Fighter } from '../src/model';
import { Effects } from '../src/effects';
import { SpellSelection } from '../src/rules/spell-selection';

const c = new Content('flare');
const flare = Content.abilities.find(a => a.id === 'flare')!;
const hardy = (f: Fighter): Fighter => ({ ...f, level: 3, hp: 200, maxHp: 200 });
const mage = (): Fighter => ({ ...hardy(c.character('mage', 'mage', 'fighters')), intelligence: 16,
  abilities: ['flare'], maxSlots: [], slots: [], prepared: [], ready: [] });
const fight = (seed: string) => {
  const battle = new Battle({ id: 'flare', combatants: [mage(), hardy(c.character('warrior', 'g1', 'goblins'))],
    abilities: Content.abilities }, seed, 200);
  for (let i = 0; i < 20 && battle.state.actor !== 'mage'; i++) {
    battle.step(battle.legalCommands().find(x => x.ability === 'wait') ?? battle.chosen());
  }
  return battle;
};
const saves = (events: CombatEvent[]) => events.flatMap(e => e.type === 'save' && !e.against ? [e] : []);

describe('Conflict › Fights that cost', () => {
  it('casts the SRD Flare cantrip to dazzle for a minute, one less sure to hit, then end', () => {
    expect(Canon.conditions.dazzled).toMatchObject({ modifiers: { toHit: -1 }, lifetime: 'encounter' });
    expect(SpellSelection.plan(Canon.traits.evoker!).cantrips).toContain('flare');
    expect(flare.spell).toEqual({ subschool: 'light',
      descriptors: ['light'], instantaneous: true,
      tradition: 'arcane', level: 0, range: 'close', school: 'evocation', resistance: true });
    const effect = flare.effects[0];
    expect(effect).toMatchObject({ kind: 'apply', status: 'dazzled', duration: 10, target: 'enemy',
      save: { kind: 'fortitude' } });

    let proved = false;
    for (const seed of 'abcdefgh') {
      const battle = fight(seed), cast = battle.step({ actor: 'mage', ability: 'flare', target: 'g1' });
      const save = saves(cast)[0];
      if (!save || save.type !== 'save' || save.success) { continue; }
      const foe = () => battle.state.combatants.find(f => f.id === 'g1')!;
      expect(Effects.modifiers(foe()).toHit).toBe(-1);
      const later: CombatEvent[] = [];
      for (let i = 0; i < 40 && foe().statuses.some(s => s.id === 'dazzled'); i++) {
        later.push(...battle.step(battle.legalCommands().find(x => x.ability === 'wait') ?? battle.chosen()));
      }
      expect(later.some(e => e.type === 'expire' && e.target === 'g1' && e.detail === 'dazzled')).toBe(true);
      expect(Effects.modifiers(foe()).toHit ?? 0).toBe(0);
      proved = true;
      break;
    }
    expect(proved).toBe(true);
  });
});
