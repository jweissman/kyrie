import { describe, expect, it } from 'bun:test';
import { FightHand } from '../src/frame/fight-hand';
import { CombatModel } from '../src/ui/combat-model';
import { ChoiceList } from '../src/presentation/choice-list';
import { CompanyFight } from '../src/company-fight';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { adept } from './support/spell-trial';

const pick = (b: Battle, id: string) => b.legalCommands().find(c => c.ability === id)!;
const meet = (activeTime = false, knows: boolean | 'empty' | 'blocked' | 'faerie' = true) => {
  const hero = adept(['defend', 'magic_missile', 'time_stop', 'ethereal_jaunt', ...knows ? ['celerity'] : []]);
  if (knows === 'faerie') {
    hero.traits = [...hero.traits ?? [], 'enchanting'];
    hero.abilities.push('shapechange');
  }
  if (knows === 'empty') { hero.ready = hero.ready!.map(() => []); hero.slots!.fill(0); }
  if (knows === 'blocked') { hero.statuses.push({ id: 'broken_mind', remaining: 100 }); }
  const foe = new Content('f0').creature('zombie', 'f0', 'goblins', 1);
  foe.hp = foe.maxHp = 36;
  const b = new Battle({ id: 'pause', activeTime, rehearsed: activeTime,
    combatants: [hero, foe], abilities: Content.abilities }, 'heavy-0');
  for (let i = 0; i < 50 && !b.view.outcome && !b.pendingBlow; i++) {
    expect(pick(b, 'celerity')).toBeUndefined();
    b.step(b.playerControls(b.acting) ? pick(b, 'wait') : b.chosen());
  }
  expect(b.pendingBlow?.target).toBe('mage');
  return b;
};

describe('Celerity', () => {
  it('offers two answers in the hand and replays both choices through the controller', async () => {
    for (const active of [false, true]) {
      const b = meet(active), again = meet(active);
      const screen = CombatModel.build(b, undefined, undefined, { quick: true });
      const rows = FightHand.of(ChoiceList.combat(screen), false, active).levels.hand![0]!.rows;
      expect(rows.map(c => c.command)).toEqual(['celerity>', 'wait>']);
      expect(rows[0]!.note).toContain('Lose your next turn');
      for (const id of ['celerity', 'defend']) {
        const saved = await CompanyFight.play(b, async at => pick(at, id));
        await CompanyFight.play(again, async () => JSON.parse(JSON.stringify(saved)), true);
        expect(again.state).toEqual(b.state);
        expect(again.events).toEqual(b.events);
      }
    }
  });
  it('passes for free without shifting either clock or the striker’s dice', () => {
    for (const active of [false, true]) {
      const b = meet(active), direct = meet(active, false);
      expect(b.acting).toBe('mage');
      expect(b.legalCommands().map(c => c.ability)).toEqual(['wait', 'celerity']);
      expect(() => b.step(b.pendingBlow!)).toThrow();
      expect(b.step(pick(b, 'wait'))).toEqual(direct.step(direct.pendingBlow!));
      expect(b.view.turn).toBe(direct.view.turn);
      expect(b.view.clock).toEqual(direct.view.clock);
      expect(b.view.combatants[0]!.slots![3]).toBe(2);
    }
  });
  it('pays once, guards before the blow and loses exactly the next turn', () => {
    for (const active of [false, true]) {
      const b = meet(active), blow = b.pendingBlow!, cast = pick(b, 'celerity'), before = b.state;
      b.step(cast);
      expect(b.pendingBlow).toEqual(blow);
      expect(b.view.turn).toBe(before.turn);
      expect(b.view.clock).toEqual(before.clock);
      expect(b.view.combatants[0]!.slots![3]).toBe(1);
      expect(() => b.step(cast)).toThrow();
      expect(pick(b, 'time_stop')).toBeUndefined();
      const events = b.step(pick(b, 'defend'));
      const actions = events.flatMap(e => e.type === 'action' ? [e.command] : []);
      expect(actions.map(c => c.ability)).toEqual(['defend', blow.ability]);
      expect(actions[1]).toEqual(blow);
      expect(b.view.combatants[0]!.hp).toBe(before.combatants[0]!.hp);
      for (let i = 0; i < 20 && !b.view.outcome && b.acting !== 'mage'; i++) { b.act(); }
      expect(b.events.filter(e => e.type === 'skip' && e.actor === 'mage')).toMatchObject([{ held: 'dazed' }]);
      expect(b.view.combatants[0]!.statuses.some(s => s.id === 'dazed')).toBeFalse();
    }
  });
  it('borrows a body but loses just one turn even with Faerie Charm', () => {
    const b = meet(false, 'faerie');
    b.step(pick(b, 'celerity'));
    b.step(pick(b, 'shapechange__mouse'));
    for (let i = 0; i < 20 && !b.view.outcome && b.acting !== 'mage'; i++) { b.act(); }
    expect(b.events.filter(e => e.type === 'skip' && e.actor === 'mage')).toMatchObject([{ held: 'dazed' }]);
    b.step(pick(b, 'shapechange__become_eagle'));
    expect(b.view.combatants[0]!.slots![8]).toBe(1);
    expect(b.acting).toBe('mage');
  });
  it('never offers a reaction without a slot or under a casting ban', () => {
    for (const why of ['blocked', 'empty'] as const) {
      const b = meet(false, why);
      expect(b.acting).toBe('f0');
      expect(() => b.step({ actor: 'mage', ability: 'celerity', target: 'mage' })).toThrow();
    }
  });
  it('loses the original blow when the caster leaves the material plane', () => {
    for (const active of [false, true]) {
      const b = meet(active);
      b.step(pick(b, 'celerity'));
      const events = b.step(pick(b, 'ethereal_jaunt'));
      expect(events.filter(e => e.type === 'interrupt')).toHaveLength(1);
      expect(events.some(e => e.type === 'action' && e.command.actor === 'f0')).toBeFalse();
      expect(b.view.combatants[0]!.statuses.some(s => s.id === 'ethereal')).toBeTrue();
    }
  });
  it('spends a second spell separately and cancels a broken blow', () => {
    const b = meet(), blow = b.pendingBlow!;
    b.step(pick(b, 'celerity'));
    const events = b.step(pick(b, 'magic_missile'));
    expect(b.view.combatants[0]!.slots![0]).toBe(1);
    expect(events.some(e => e.type === 'action' && e.command.actor === blow.actor)).toBeFalse();
    expect(events.some(e => e.type === 'interrupt')).toBeTrue();
    expect(b.view.outcome).toBeNull();
  });
});
