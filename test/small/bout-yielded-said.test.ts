import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { CombatModel } from '../../src/ui/combat-model';
import type { Fighter } from '../../src/model';

// A bout to yielding (Morale.yielded) leaves the one beaten a little life: beaten, not killed. The fight's rows had
// drawn them by that life alone, a foe "hurt" with its bar not empty, and the page asked to go on (the owner's
// playtest, 13 December, OR-8422: "the 'defeated' enemy still shows positive hp"). Each one who yielded is said so.
const c = new Content('bout');
const frail = (f: Fighter): Fighter => ({ ...f, hp: 2, maxHp: 12 });
const bout = () => {
  const battle = new Battle({ id: 'bout', combatants: [c.character('warrior', 'h', 'fighters'),
    frail(c.character('warrior', 'g', 'goblins'))], abilities: Content.abilities, terms: { yields: true } }, 'bout');
  for (let n = 0; !battle.state.outcome && n < 200; n++) { battle.step(battle.chosen()); }
  return battle;
};

describe('one beaten in a bout', () => {
  it('is said to yield, with the little life the bout leaves', () => {
    const screen = CombatModel.build(bout()), beaten = [...screen.foes, ...screen.allies].filter(f => f.yielded);
    expect(screen.outcome).not.toBeNull();
    expect(beaten.length).toBeGreaterThan(0);
    expect(beaten.every(f => f.hp === 1 && !f.down)).toBe(true);
  });
  it('and no one is said to yield in a fight to the death', () => {
    const battle = new Battle({ id: 'death', combatants: [c.character('warrior', 'h', 'fighters'),
      frail(c.character('warrior', 'g', 'goblins'))], abilities: Content.abilities }, 'bout');
    for (let n = 0; !battle.state.outcome && n < 200; n++) { battle.step(battle.chosen()); }
    expect(CombatModel.build(battle).foes.some(f => f.yielded)).toBe(false);
  });
});
