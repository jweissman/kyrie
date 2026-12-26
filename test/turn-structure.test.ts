import { describe, expect, it } from 'bun:test';
import { CompanyFight } from '../src/company-fight';
import { CombatChoices } from '../src/ui/combat-choices';
import { Pressing } from '../src/pressing';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { CombatModel } from '../src/ui/combat-model';
import { ChoiceList } from '../src/presentation/choice-list';
import { FightHand } from '../src/frame/fight-hand';
import { Tactics } from '../src/tactics';
import type { Command, CompanyOrder, Fighter } from '../src/model';
import { CombatProjection } from '../src/combat-projection';
import { CreatureStore } from '../src/creature-store';
import { ItemCatalog } from '../src/item-catalog';

// Orsino's turn structure: how many times a creature acts in its turn (haste, slow), whether it chooses what it does
// (confusion), whose side it takes (charm), and who commands it (domination).
class Fight {
  static readonly content = new Content('turns');
  static make(statuses: { a?: string[]; b?: string[] } = {}) {
    // The company with plain weapons only, so nobody is knocked down before their turn comes round.
    const a = { ...this.content.character('warrior', 'a', 'fighters'), abilities: [],
      statuses: (statuses.a ?? []).map(id => ({ id, remaining: 3 })) };
    const a2 = { ...this.content.character('warrior', 'a2', 'fighters'), abilities: [] };
    // Wolves hardy enough to last until their turns come round.
    const b = { ...this.content.creature('wolf', 'b', 'goblins'), hp: 80, maxHp: 80,
      statuses: (statuses.b ?? []).map(id => ({ id, remaining: 3 })) };
    const b2 = { ...this.content.creature('wolf', 'b2', 'goblins'), hp: 80, maxHp: 80 };
    return new Battle({ id: 'turns', combatants: [a, a2, b, b2] as Fighter[], abilities: Content.abilities }, 'turns');
  }
  // Steps until the named creature is the one to act.
  static until(battle: Battle, id: string) {
    for (let i = 0; i < 20 && battle.state.actor !== id; i++) { battle.step(battle.chosen()); }
    expect(battle.state.actor).toBe(id);
  }
}

describe('turn structure', () => {
  it('lets a hasted creature act twice before its turn ends, and a slowed one still once', () => {
    const hasted = Fight.make({ a: ['haste'] });
    Fight.until(hasted, 'a');
    hasted.step(hasted.chosen());
    expect(hasted.state.actor).toBe('a');
    const slowed = Fight.make({ a: ['slow'] });
    Fight.until(slowed, 'a');
    slowed.step(slowed.chosen());
    expect(slowed.state.actor).not.toBe('a');
  });
  it('gives a confused creature one thing to do, fallen on at random, and says so', () => {
    const battle = Fight.make({ a: ['confused'] });
    Fight.until(battle, 'a');
    const [only, ...rest] = battle.legalCommands();
    expect(rest).toHaveLength(0);
    expect(battle.legalCommands()).toEqual([only!]);
    expect(battle.events.some(e => e.type === 'random' && e.actor === 'a')).toBe(true);
  });
  it('turns a charmed wolf on its own pack, and takes a charmed companion out of the company\'s command', () => {
    const wolf = Fight.make({ b: ['charmed'] });
    Fight.until(wolf, 'b');
    const bites = wolf.legalCommands().filter(c => c.ability === 'melee').map(c => c.target);
    expect(bites).toEqual(['b2']);
    const friend = Fight.make({ a: ['charmed'] });
    expect([friend.playerControls('a'), friend.playerControls('a2')]).toEqual([false, true]);
  });
  it('puts a dominated foe under the company\'s command, against its own side', () => {
    const battle = Fight.make({ b: ['dominated'] });
    expect([battle.playerControls('b'), battle.playerControls('b2')]).toEqual([true, false]);
    Fight.until(battle, 'b');
    expect(battle.legalCommands().filter(c => c.ability === 'melee').map(c => c.target)).toEqual(['b2']);
  });
});

describe('the company rehearsal', () => {
  const content = Fight.content;
  const medic = { ...content.character('warrior', 'medic', 'fighters'), speed: 9, abilities: ['cure'],
    slots: [1], maxSlots: [1], hp: 100, maxHp: 100 };
  const friend = { ...content.character('warrior', 'friend', 'fighters'), speed: 0, abilities: [], hp: 40, maxHp: 100 };
  const wolf = { ...content.creature('wolf', 'wolf', 'goblins'), abilities: [], speed: 0, hp: 100, maxHp: 100 };
  const company = [medic, friend, wolf];
  const store = () => new CreatureStore(ItemCatalog.canon, company.map(f => CombatProjection.creature(f)));
  const participants = company.map(f => ({ creatureId: f.id, team: f.team }));
  function opening(activeTime: boolean) {
    const battle = Battle.encounter(store(), participants, { seed: 'muster', rehearsed: true, activeTime });
    const sequence: { id: string; at: number }[] = [];
    for (let i = 0; i < 30; i++) {
      const { actor, clock } = battle.view;
      if (activeTime) { expect(clock?.fighters.find(f => f.id === actor)?.points).toBe(clock!.full); }
      else { expect(clock).toBeUndefined(); }
      sequence.push({ id: actor, at: clock?.tick ?? 0 });
      battle.step(battle.legalCommands().find(c => c.ability === 'wait') ?? battle.chosen());
    }
    battle.close();
    return sequence;
  }
  it('charges each meter until its fighter acts, carrying speed across rounds and ties across replays', () => {
    const timed = opening(true), ordinary = opening(false);
    expect(timed).toEqual(opening(true));
    expect(timed.map(t => t.at)).toEqual(timed.map(t => t.at).sort((a, b) => a - b));
    const turns = (s: typeof timed, id: string) => s.filter(t => t.id === id).length;
    expect(turns(timed, 'medic')).toBeGreaterThan(turns(timed, 'friend') * 1.5);
    expect(turns(ordinary, 'medic')).toBe(turns(ordinary, 'friend'));
    expect(() => Battle.encounter(store(), participants, { seed: 'live', activeTime: true })).toThrow('rehearsal');
  });
  it('lets a protector read a foe’s declared target and intercept a blow aimed at their companion', () => {
    const fighters = [medic, friend].map(f => ({ ...f, abilities: ['guard'], speed: 0 }));
    const b = new Battle({ id: 'guard', combatants: [...fighters, wolf], abilities: Content.abilities,
      moment: 'seen', activeTime: true, rehearsed: true }, 'shield');
    const exposed = b.view.intents!.wolf!.target;
    if (b.acting === exposed) { b.step(b.legalCommands().find(c => c.ability === 'wait')!); }
    const guard = b.acting, cover = b.chosen('hold');
    expect(b.view.clock!.fighters.find(f => f.id === guard)!.role).toBe('protector');
    expect(cover).toEqual({ actor: guard, ability: 'guard', target: exposed });
    b.step(cover);
    while (b.acting !== 'wolf') { b.step(b.legalCommands().find(c => c.ability === 'wait')!); }
    const witnessed = b.step(b.chosen('hold'));
    expect(witnessed.some(e => e.type === 'intercept' && e.actor === guard && e.target === exposed)).toBe(true);
    b.close();
  });
  it('spends a real healing slot to shelter a wounded companion, or keeps the slot and strikes', () => {
    const bodies = store(), before = bodies.snapshot, version = bodies.version;
    function act(order: CompanyOrder) {
      const b = Battle.encounter(bodies, participants, { seed: 'paired', rehearsed: true, activeTime: true });
      Fight.until(b, 'medic');
      expect(b.view.clock!.fighters.find(f => f.id === 'medic')!.role).toBe('healer');
      const command = b.chosen(order);
      expect(b.legalCommands()).toContainEqual(command);
      const events = b.step(command);
      const remaining = b.view.combatants.find(f => f.id === 'medic')!.slots![0];
      b.close();
      expect(bodies.snapshot).toEqual(before);
      expect(bodies.version).toBe(version);
      return { command, remaining, events };
    }
    const held = act('hold'), struck = act('strike');
    expect(held.command).toEqual({ actor: 'medic', ability: 'cure', target: 'friend' });
    expect(held.events.some(e => e.type === 'heal' && e.target === 'friend' && e.amount > 0)).toBe(true);
    expect(held.remaining).toBe(0);
    expect(struck.command.target).toBe('wolf');
    expect(struck.remaining).toBe(1);
  });
});

describe('commanding a live company', () => {
  const make = (hp = 70) => {
    const body = (id: string) => ({ ...Fight.content.character('warrior', id, 'fighters'),
      abilities: ['defend'], maxHp: 70, hp: 70 });
    const enemy = { ...Fight.content.creature('wolf', 'foe', 'goblins'), abilities: [], hp: 300, maxHp: 300 };
    const battle = new Battle({ id: 'company', moment: 'seen', abilities: Content.abilities,
      combatants: [body('you'), body('oath'), { ...body('spear'), hp }, enemy] }, 'live-company', 80);
    CompanyFight.join(battle, new Set(['you', 'oath']));
    return battle;
  };
  it('gives the protagonist and a sworn ally their own blows and lets a hireling carry out the company order', async () => {
    const b = make(), company = b.company!, asked = new Set<string>(), acted = new Set<string>();
    let hired = 0;
    while (b.acting && (hired < 2 || asked.size < 2)) {
      const id = b.acting;
      if (!b.playerControls(id)) { b.step(b.chosen()); continue; }
      let prompted = false;
      const c = await company.advance(async turn => {
        prompted = true;
        const legal = turn.legalCommands(), ids = CombatChoices.actions(legal, turn.repertoire).map(a => a.ability.id);
        expect(ids).toContain('company_hold');
        expect(ids).toContain('company_strike');
        if (id === 'spear') { expect(ids.sort()).toEqual(['company_hold', 'company_strike', 'flee']); }
        else { asked.add(id); expect(ids).toContain('melee'); }
        return legal.find(c => c.ability === 'company_hold')!;
      });
      if (!prompted) { expect(id).toBe('spear'); hired++; }
      acted.add(c.actor);
    }
    expect([...asked].sort()).toEqual(['oath', 'you']);
    expect(acted.size).toBe(3);
    expect(company.order).toBe('hold');
    expect(hired).toBe(2);
    expect(b.view.clock).toBeUndefined();
    expect(b.events.some(e => e.type === 'action' && e.command.actor === 'spear')).toBe(true);
    b.close();
  });
  it('stops at a threatened hireling with orders and a way out, and replays each chosen or autonomous action', async () => {
    const run = async (recorded?: Command[]) => {
      const b = make(1), company = b.company!, pressing = new Pressing();
      const commands: Command[] = [], stops: string[] = [];
      while (b.acting) {
        if (!b.playerControls(b.acting)) { b.step(b.chosen()); continue; }
        const command = await company.advance(async turn => {
          if (recorded) { return recorded[commands.length]!; }
          if (company.halted) {
            stops.push(company.halted);
            expect(pressing.next(turn, true).halted).toBe(company.halted);
            const legal = turn.legalCommands(), screen = CombatModel.build(turn, undefined, undefined, { quick: true });
            const hand = FightHand.of(ChoiceList.combat(screen));
            expect(hand.levels.hand![0]!.rows.map(c => c.label)).toEqual(['Company, strike', 'Company, hold', 'Flee']);
            expect(Tactics.choose(turn.view, legal).ability).toBe(`company_${company.order}`);
          }
          return turn.legalCommands().find(c => c.ability === 'company_hold')!;
        }, !!recorded);
        commands.push(command);
      }
      const result = { events: b.events, commands, stops };
      b.close(); return result;
    };
    const played = await run();
    expect(played.stops.length).toBeGreaterThan(0);
    const replay = await run(played.commands);
    expect(replay.events).toEqual(played.events);
    expect(replay.commands).toEqual(played.commands);
  });
});
