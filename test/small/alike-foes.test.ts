import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Battle } from '../../src/arena';
import { CombatProjection } from '../../src/combat-projection';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import type { Fighter } from '../../src/model';
import type { CombatScreen } from '../../src/presentation/screen-types';
import { CombatModel } from '../../src/ui/combat-model';
import { ToldApart } from '../../src/ui/told-apart';
import { FightStage } from '../../web/reader/stage/fight-stage';

// Foes of one kind, each picked out by one name wherever the player looks for one, from the first round (OR-11490; the
// impatient presser of 24 December, P100: "Which beetle? Neither the list ('Beetle 1', 'Beetle 2') nor the picture
// says"): its card, the target's row, whom another foe means to stand before, the round's order. The telling numbers
// and counts none of them (the owner, 4 December, OR-7456).
class Alike {
  static foe(id: string, name: string, variations: string[] = []): Fighter {
    return { ...CombatProjection.fighter(ItemCatalog.canon, new Content(id).createCreature(ItemCatalog.canon, id,
      { raceId: 'human', classId: 'warrior', level: 3, variations }), 'goblins'), name };
  }
  static fight(): Battle {
    const ours = new Content('c').character('warrior', 'c', 'fighters', 'human');
    return new Battle({ id: 'bout', combatants: [{ ...ours, name: 'Ilse', maxHp: 90, hp: 90 },
      Alike.foe('a', 'the outlaw'), Alike.foe('b', 'the outlaw', ['heavy_handed']), Alike.foe('d', 'the captain')],
    abilities: Content.abilities }, 'alike');
  }
  static cards(c: CombatScreen): string {
    return renderToStaticMarkup(createElement('ul', {}, c.foes.map(f => createElement(FightStage.Card, { key: f.id, fighter: f,
      foe: true })))).replace(/<[^>]+>/g, '|');
  }
}
describe('foes of one kind', () => {
  it('have each one name from the first round, on the card, as a target, as whom another guards and in the order', () => {
    const b = Alike.fight(), guarded: string[] = [], told: string[] = [];
    for (let i = 0; i < 60 && !b.state.outcome; i++) {
      const c = CombatModel.build(b, undefined, undefined, { quick: true }), cards = Alike.cards(c);
      expect([...new Set([...cards.matchAll(/Outlaw \d|The outlaw|The captain/g)].map(m => m[0]))])
        .toEqual(['Outlaw 1', 'Outlaw 2', 'The captain']);
      expect(c.order.filter(n => /outlaw/i.test(n) && !/^Outlaw [12]$/.test(n))).toEqual([]);
      const targets = c.abilities.flatMap(a => a.targets.map(t => t.name));
      expect(targets.filter(n => /outlaw/i.test(n) && !/Outlaw [12]/.test(n))).toEqual([]);
      guarded.push(...c.foes.flatMap(f => f.intent?.startsWith('Guard') ? [f.intent] : []));
      told.push(...c.exchanges.map(e => e.text));
      b.step(b.chosen());
    }
    expect([...new Set(guarded)]).toEqual(expect.arrayContaining(['Guard → Outlaw 2']));
    expect(told.filter(t => /outlaw \d|(second|third) outlaw/i.test(t))).toEqual([]);
  });
  it('keep them when one of them has gone', () => {
    const b = Alike.fight(), { state } = b, gone = state.combatants.find(f => f.id === 'a')!;
    const left = { ...state, combatants: state.combatants.filter(f => f !== gone), departed: [gone] };
    expect(CombatModel.told(b, left).get('b')).toBe('Outlaw 2');
  });
  it('are told of as one and another, of two and of more', () => {
    const two = ['the second bat'], more = [...two, 'the third bat'];
    expect(ToldApart.said('The bat bites Tam. The second bat falls. The second bat was the last.', two))
      .toBe('The bat bites Tam. Another bat falls. That bat was the last.');
    expect(ToldApart.said('The second bat falls. The bat runs. The second bat is still.', two))
      .toBe('Another bat falls. The bat runs. The other bat is still.');
    expect(ToldApart.said('The second bat falls. The third bat falls. The second bat is still.', more))
      .toBe('Another bat falls. Another bat falls. Another bat is still.');
    expect(ToldApart.said('It falls on the second bat.', two, 'Tam swings at the second bat')).toBe('It falls on that bat.');
    expect(ToldApart.said('The second of the gate-watch falls, and the second of the gate-watch is still.',
      ['the second of the gate-watch'])).toBe('Another of the gate-watch falls, and that one of the gate-watch is still.');
  });
});
