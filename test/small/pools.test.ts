import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import type { ConditionInstance } from '../../src/creature';
import type { EffectContext } from '../../src/effect-context';
import { Effects } from '../../src/effects';
import type { CombatEvent, Fighter } from '../../src/model';
import { PoolsTold } from '../../src/presentation/pools-told';
import { Expressions } from '../../src/rules/expressions';
import { Pools } from '../../src/rules/pools';
import { CombatModel } from '../../src/ui/combat-model';
import { CombatTelling } from '../../src/ui/combat-telling';

// What stands before anyone's hit points, told apart by its kind (Pools; OR-11181, DR-402, the owner's "we should
// carefully differentiate temp hp from barrier from absorb-like effects"): a guard's barrier first, then an absorption
// of that kind of harm, then temporary hit points, the better of two and never both.
class Stands {
  static readonly content = new Content('pools');
  static who(id = 'w', level = 1): Fighter {
    return { ...this.content.character('commoner', id, 'fighters', 'human'), level, hp: 60, maxHp: 60, statuses: [] };
  }
  static context(actor: Fighter, castingLevel = 1): EffectContext & { events: CombatEvent[] } {
    return { actor, fighters: [actor], turn: 1, events: [], content: this.content, abilities: [], retreat: false,
      location: null, expressions: new Expressions('pools'), castingLevel };
  }
  static under(status: string, { level = 1, shield = 0 } = {}): Fighter {
    const who = this.who('w', level);
    if (shield) { who.equipment = { ...who.equipment!, shield }; }
    Effects.condition({ kind: 'apply', status, duration: 3, target: 'self' }, who, this.context(who, level));
    return who;
  }
  static fight(seed: string): Battle {
    return new Battle({ id: 'bout', combatants: [this.content.character('warrior', 'w', 'fighters', 'human'),
      ...[0, 1, 2].map(i => new Content(`f${i}`).creature('zombie', `f${i}`, 'goblins', 1))],
    abilities: Content.abilities }, `pools:${seed}`, 200);
  }
}
const held = (given: Partial<ConditionInstance>): ConditionInstance => ({ id: 'x', remaining: 3, ...given });
describe('what stands before anyone\'s hit points', () => {
  it('is spent a barrier first, then an absorption of that harm, then temporary hit points', () => {
    const on = () => [held({ tempHp: 4 }), held({ absorbs: { fire: 6 } }), held({ barrier: 5 })];
    expect(Pools.take(on(), 20, 'fire')).toEqual({ barrier: 5, absorption: 6, temporary: 4 });
    expect(Pools.take(on(), 20, 'cold')).toEqual({ barrier: 5, temporary: 4 });
    expect(Pools.take(on(), 7, 'fire')).toEqual({ barrier: 5, absorption: 2 });
    expect(PoolsTold.kept(Pools.take(on(), 20, 'fire')))
      .toEqual(['5 on the barrier', '6 absorbed', '4 off temporary hit points']);
  });
  it('does not add temporary hit points: the better holds, and what is left of the lesser outlasts it', () => {
    const on = [held({ tempHp: 10 }), held({ tempHp: 6 })];
    expect(Pools.standing(on, 'temporary')).toBe(10);
    expect(Pools.take(on, 4)).toEqual({ temporary: 4 });
    expect(on.map(s => s.tempHp)).toEqual([6, 2]);
    expect(Pools.take(on, 20)).toEqual({ temporary: 6 });
  });
  it('absorbs fire alone under Protection from Fire, twelve a level, and ends when it is full', () => {
    const who = Stands.under('protected_from_fire', { level: 2 }), context = Stands.context(who);
    Effects.damage(who, { amount: 10, type: 'force' }, context);
    Effects.damage(who, { amount: 20, type: 'fire' }, context);
    expect([who.hp, who.statuses[0]?.absorbs]).toEqual([50, { fire: 4 }]);
    Effects.damage(who, { amount: 20, type: 'fire' }, context);
    expect(who.hp).toBe(34);
    expect(who.statuses.map(s => s.id)).toEqual(['burning']);
    expect(context.events.some(e => e.type === 'expire' && e.detail === 'protected_from_fire')).toBe(true);
  });
  it('takes ten from each blow of a weapon under Stoneskin, but adamantine\'s, and nothing from fire', () => {
    const took = (type: string, tags: string[] = []) => {
      const who = Stands.under('stoneskin');
      Effects.damage(who, { amount: 14, type, tags }, Stands.context(who));
      return 60 - who.hp;
    };
    expect([took('slashing'), took('slashing', ['adamantine']), took('fire')]).toEqual([4, 14, 14]);
  });
  it('stands before no death', () => {
    const who = Stands.under('defending');
    Effects.apply({ kind: 'kill', target: 'enemy' }, who, 0, Stands.context(who));
    expect(who.hp).toBe(0);
  });
});
describe('Defend', () => {
  it('puts up a barrier of five at first level, growing slowly, and more behind a shield', () => {
    const barrier = (level: number, shield = 0) => Pools.standing(Stands.under('defending', { level, shield }).statuses, 'barrier');
    expect([barrier(1), barrier(4), barrier(12), barrier(1, 2)]).toEqual([5, 6, 8, 7]);
  });
  it('stands on its holder\'s row until their next turn, and each blow it takes names it', () => {
    let up = 0, took = 0;
    for (const seed of ['1', '2', '3']) {
      const b = Stands.fight(seed), row = () => CombatModel.build(b).allies.find(a => a.id === 'w')!;
      for (let i = 0; i < 200 && !b.state.outcome; i++) {
        if (!b.playerControls(b.state.actor)) { b.step(b.chosen()); continue; }
        expect(row().barrier).toBeUndefined();
        const guard = b.legalCommands().find(c => c.ability === 'defend');
        b.step(guard ?? b.legalCommands().find(c => c.ability === 'wait')!);
        if (guard && !b.state.outcome) { expect(row().barrier).toBe(5); up++; }
      }
      for (const t of CombatTelling.exchanges(b.events, b.state)) {
        for (const r of (t.blows ?? []).filter(x => x.kept?.barrier)) {
          expect(t.text).toMatch(r.applied ? new RegExp(`for ${r.told} past \\S+ guard`) : /guard takes it/);
          took++;
        }
      }
    }
    expect([up > 4, took > 2]).toEqual([true, true]);
  });
});
