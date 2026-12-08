import { describe, expect, it } from 'bun:test';
import { Battle } from '../../../src/arena';
import { Content } from '../../../src/content';
import { Targeting } from '../../../src/rules/targeting';
import type { Fighter } from '../../../src/model';
import abilities from '../../../data/catalog/orsino/abilities.json';

// One out of reach (Orsino's untargetable: Globe of Invulnerability's and Aegis of Faith's invulnerable, a time-walker)
// is aimed at by no one but itself while it lasts (the content-wiring audit's tenth rank, 3 December): the two spells
// had been unsupported for want of it.
const c = new Content('out-of-reach');
const table = (abilities as { abilities: Record<string, { unsupported?: object }> }).abilities;
const warded = (f: Fighter): Fighter => ({ ...f, statuses: [{ id: 'invulnerable', remaining: 5 }] });

describe('Conflict › Out of reach', () => {
  it('Globe of Invulnerability and Aegis of Faith are executable', () => {
    expect([table.invulnerability!.unsupported, table.aegis!.unsupported]).toEqual([undefined, undefined]);
  });
  it('the warded is no one a foe can aim at, nor caught with the rest; it can still aim at itself', () => {
    const me = c.character('warrior', 'me', 'fighters'), ward = warded(c.character('mage', 'ward', 'goblins'));
    const other = c.character('warrior', 'other', 'goblins');
    const fighters = [me, ward, other];
    expect(Targeting.candidates('enemy', me, fighters).map(f => f.id)).toEqual(['other']);
    expect(Targeting.candidates('enemies', me, fighters).map(f => f.id)).toEqual(['other']);
    expect(Targeting.candidates('self', ward, fighters).map(f => f.id)).toEqual(['ward']);
    expect(Targeting.candidates('enemy', me, [me, other]).map(f => f.id)).toEqual(['other']);
  });
  it('in a fight, no blow is offered at the warded one', () => {
    // A seed where 'me' comes to a turn standing (on 'reach', with initiative rolled once a fight, it fell first).
    const b = new Battle({ id: 'reach', combatants: [c.character('warrior', 'me', 'fighters'),
      warded(c.character('mage', 'ward', 'goblins')), c.character('warrior', 'other', 'goblins')],
    abilities: Content.abilities }, 'reach-1', 50);
    for (let i = 0; i < 10 && b.state.actor !== 'me'; i++) { b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen()); }
    const aimed = b.legalCommands().filter(x => x.actor === 'me').map(x => x.target);
    expect(aimed).toContain('other');
    expect(aimed).not.toContain('ward');
  });
});
