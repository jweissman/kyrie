import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { Creation } from '../src/rules/creation';
import type { Fighter } from '../src/model';

// Zephyrwild, Orsino's eighth-level prayer of the Ocean
// (doc/architecture/mission-22/beta/spells-orsino.md (archived: docs-prune-2026-12-28); OR-9873):
// a swift wind that carries the caster and every ally, hasted, flying and enlightened, for three turns. Orsino aims it
// at the caster and the allies, which Kyr had read as no target; it is the whole company's. This spec is its proof
// slice: an oceanist reaches it, and casting it in a fight lays all three on the company and on no foe.
const c = new Content('zephyrwild');
const hardy = (f: Fighter): Fighter => ({ ...f, level: 15, hp: 300, maxHp: 300 });
const slots = [0, 0, 0, 0, 0, 0, 0, 1];
const cleric = (): Fighter => ({ ...hardy(c.character('cleric', 'cleric', 'fighters')), abilities: ['zephyrwild'],
  maxSlots: slots, slots: [...slots], prepared: [[], [], [], [], [], [], [], ['zephyrwild']],
  ready: [[], [], [], [], [], [], [], ['zephyrwild']] });
const cast = () => {
  const b = new Battle({ id: 'zephyrwild', combatants: [hardy(c.character('warrior', 'warrior', 'fighters')), cleric(),
    hardy(c.character('warrior', 'g1', 'goblins'))], abilities: Content.abilities }, 'zephyrwild', 200);
  for (let i = 0; i < 40 && b.state.actor !== 'cleric'; i++) {
    b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
  }
  b.step(b.legalCommands().find(x => x.ability === 'zephyrwild')!);
  return b;
};
const under = (b: Battle, status: string) => b.state.combatants.filter(f => f.statuses.some(s => s.id === status))
  .map(f => f.id).sort();
describe('Zephyrwild, brought over from Orsino', () => {
  it('carries the caster and every ally, hasted, flying and enlightened, and no foe', () => {
    const b = cast();
    for (const status of ['haste', 'flight', 'enlightened']) { expect([status, under(b, status)]).toEqual([status, ['cleric', 'warrior']]); }
    expect(b.state.combatants.find(f => f.id === 'cleric')!.slots).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });
  it('is an eighth-level prayer of the Ocean, open to its clerics and played', () => {
    const z = Content.abilities.find(a => a.id === 'zephyrwild')!;
    expect([z.spell, z.effects.map(e => [e.kind, e.target])]).toEqual([{ subschool: 'motion', tradition: 'divine', level: 8, domain: 'ocean' },
      [['apply', 'party'], ['apply', 'party'], ['apply', 'party']]]);
    expect(Creation.spellbook('divine', 8, 'ocean')).toContain('zephyrwild');
  });
});
