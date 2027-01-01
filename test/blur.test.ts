import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { Effects } from '../src/effects';
import { Fighting } from '../src/rules/fighting';
import type { Fighter } from '../src/model';

// Blur by the SRD's numbers (doc/architecture/mission-22/srd-proving-cases.md (archived: docs-prune-2026-12-28), case
// 49): second level, illusion, on
// the caster or one ally, concealment for a minute a casting level: one blow in five that would land goes astray.
const c = new Content('blur');
const blur = Content.abilities.find(a => a.id === 'blur')!;
const hardy = (f: Fighter, level = 3): Fighter => ({ ...f, level, hp: 300, maxHp: 300 });
const mage = (): Fighter => ({ ...hardy(c.character('mage', 'mage', 'fighters')), abilities: ['blur'],
  maxSlots: [0, 1], slots: [0, 1], prepared: [[], ['blur']], ready: [[], ['blur']] });
const battle = (seed: string) => {
  const b = new Battle({ id: 'blur', combatants: [mage(), hardy(c.character('warrior', 'w', 'fighters')),
    hardy(c.character('warrior', 'g1', 'goblins'))], abilities: Content.abilities }, seed, 200);
  for (let i = 0; i < 40 && b.state.actor !== 'mage'; i++) {
    b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
  }
  return b;
};
describe('Blur, by the SRD\'s numbers', () => {
  it('is a second-level illusion on the caster or a companion, a minute a casting level', () => {
    expect(blur.spell).toEqual({ willingAllies: true, resistance: true,
      subschool: 'glamer', tradition: 'arcane', level: 2, range: 'touch', school: 'illusion' });
    expect(blur.effects).toEqual([{ kind: 'apply', status: 'concealed', target: 'creature', onResist: 'negate',
      duration: { kind: 'deem', expression: '10 * #castingLevel' } }]);
    const b = battle('a');
    expect(b.legalCommands().filter(x => x.ability === 'blur').map(x => x.target).sort()).toEqual(['g1', 'mage', 'w']);
  });
  it('turns one blow in five that would land, for thirty rounds at the third casting level', () => {
    const b = battle('b');
    b.step({ actor: 'mage', ability: 'blur', target: 'w' });
    const w = b.state.combatants.find(f => f.id === 'w')!;
    expect(w.statuses.find(s => s.id === 'concealed')?.remaining).toBe(30);
    const foe = Effects.combatant(b.state.combatants.find(f => f.id === 'g1')!);
    const plain = Fighting.chance(foe, Effects.combatant({ ...w, statuses: [] }));
    expect(Fighting.chance(foe, Effects.combatant(w))).toBeCloseTo(plain * 16 / 20, 5);
  });
});

describe('SRD concealment spells', () => {
  it('Displacement gives one ally 50% concealment for a round per level', () => {
    const caster = { ...hardy(c.character('mage', 'mage', 'fighters'), 5), abilities: ['displacement'],
      maxSlots: [0, 0, 1], slots: [0, 0, 1], prepared: [[], [], ['displacement']], ready: [[], [], ['displacement']] };
    const ally = hardy(c.character('warrior', 'w', 'fighters'), 5);
    const enemy = hardy(c.character('warrior', 'g1', 'goblins'), 5);
    const b = new Battle({ id: 'displacement', combatants: [caster, ally, enemy], abilities: Content.abilities },
      'displacement', 200);
    for (let turn = 0; turn < 40 && b.state.actor !== 'mage'; turn++) {
      b.step(b.legalCommands().find(command => command.ability === 'wait') ?? b.chosen());
    }
    const one = (id: string) => b.state.combatants.find(f => f.id === id)!;
    const displacement = Content.abilities.find(ability => ability.id === 'displacement')!;
    expect(displacement.spell).toEqual({ willingAllies: true, resistance: true,
      subschool: 'glamer', tradition: 'arcane', level: 3, range: 'touch', school: 'illusion' });
    expect(b.legalCommands().filter(command => command.ability === 'displacement').map(command => command.target).sort())
      .toEqual(['g1', 'mage', 'w']);
    const foe = Effects.combatant(one('g1'));
    const before = Fighting.chance(foe, Effects.combatant({ ...one('w'), statuses: [] }));

    b.step({ actor: 'mage', ability: 'displacement', target: 'w' });

    expect(one('w').statuses.find(status => status.id === 'displaced')?.remaining).toBe(5);
    expect(Effects.modifiers(one('w')).concealment).toBe(50);
    expect(Fighting.chance(foe, Effects.combatant(one('w')))).toBeCloseTo(before / 2, 5);
    expect(one('mage').slots).toEqual([0, 0, 0]);
  });
});
