import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { AbilityUse } from '../../src/ability-use';
import { Expressions } from '../../src/rules/expressions';
import { Content } from '../../src/content';
import { HeavyBlow } from '../../src/heavy-blow';
import type { CombatEvent, Command } from '../../src/model';
import { RunnerFight } from '../../src/cli/runner-fight';
import { FightHand } from '../../src/frame/fight-hand';
import { ChoiceList } from '../../src/presentation/choice-list';
import { CombatModel } from '../../src/ui/combat-model';
import { CombatTelling } from '../../src/ui/combat-telling';
import { Foregone } from '../../src/ui/foregone';

// A heavy blow and what answers it (HeavyBlow; OR-3304, OR-10938, the owner's "Fights are dull", 28 December): a foe
// gathers one as a round opens and it lands as the next opens; a guard turns it and leaves the striker open, a quarter
// of its strength taken breaks it, and left alone it lands whole.
type Way = (b: Battle) => Command;
const fight = (kind: string, n: number, seed: string, { level = 1, calling = 'warrior' } = {}): Battle => new Battle({
  id: 'bout', combatants: [new Content('w').character(calling, 'w', 'fighters', 'human'),
    ...Array.from({ length: n }, (_, i) => new Content(`f${i}`).creature(kind, `f${i}`, 'goblins', level))],
  abilities: Content.abilities }, `heavy-${seed}`);
const seeds = Array.from({ length: 16 }, (_, i) => String(i));
const does = (b: Battle, ability: string, target?: string) =>
  b.legalCommands().find(c => c.ability === ability && (!target || c.target === target));
const gathered = (b: Battle) => HeavyBlow.gathering(b.state.combatants, 'fighters');
// Every fight of the seeds played, the company's turns by the way given; seen is called at each of them.
const play = (b: Battle, way: Way, seen?: (b: Battle) => void) => {
  for (let i = 0; i < 80 && !b.state.outcome; i++) {
    const ours = b.playerControls(b.state.actor);
    if (ours) { seen?.(b); }
    b.step(ours ? way(b) : b.chosen());
  }
  return b;
};
const waits: Way = b => does(b, 'wait')!, best: Way = b => b.chosen();
const guards: Way = b => (gathered(b).length ? does(b, 'defend') : undefined) ?? does(b, 'wait')!;
// The blows landed: each act of an ability that is gathered first, with the events that came of it.
const landings = (events: readonly CombatEvent[]) => events.flatMap((e, i) => {
  if (e.type !== 'action' || !Content.ability(e.command.ability)?.windup) { return []; }
  const end = events.findIndex((x, k) => k > i && x.type === 'action');
  return [{ at: i, by: e.command.actor, came: events.slice(i, end < 0 ? undefined : end) }];
});
const harm = (came: readonly CombatEvent[]) => came.reduce((n, e) => n + (e.type === 'damage' && e.target === 'w' ? e.amount : 0), 0);

describe('before a heavy blow lands', () => {
  it('can pause at a declared blow and pass without changing either clock or the draws', () => {
    for (const activeTime of [false, true]) {
      const make = () => new Battle({ id: 'pause', activeTime, rehearsed: activeTime, combatants: [
        new Content('w').character('warrior', 'w', 'fighters', 'human'),
        new Content('f0').creature('zombie', 'f0', 'goblins', 1)
      ], abilities: Content.abilities }, 'heavy-0');
      const direct = make(), paused = make();
      let seen = 0;
      for (let i = 0; i < 50 && !direct.state.outcome; i++) {
        const ours = direct.playerControls(direct.acting);
        const command = ours ? waits(direct) : direct.chosen();
        const pending = paused.pendingBlow;
        if (pending) {
          seen++;
          expect(pending).toEqual(command);
          const actor = paused.state.combatants.find(f => f.id === pending.actor)!;
          expect(HeavyBlow.lands(actor, { ...pending, target: actor.id })).toBeFalse();
          pending.target = 'changed';
          expect(paused.pendingBlow).toEqual(command);
        }
        const expected = direct.step(command);
        expect(paused.step(paused.pendingBlow ?? (ours ? waits(paused) : paused.chosen()))).toEqual(expected);
        expect(paused.state).toEqual(direct.state);
      }
      expect(seen).toBeGreaterThan(0);
    }
  });

  it('charges exactly one lost turn for an owner-turn daze under either clock', () => {
    for (const activeTime of [false, true]) {
      const hero = new Content('owed').character('warrior', 'w', 'fighters', 'human');
      hero.hp = hero.maxHp = 100;
      hero.statuses.push({ id: 'dazed', clock: 'owner-turn', remaining: 1 });
      hero.statuses.push({ id: 'dark_sighted', clock: 'owner-turn', remaining: 2 });
      const b = new Battle({ id: 'owed', activeTime, rehearsed: activeTime,
        combatants: [hero, new Content('f0').creature('zombie', 'f0', 'goblins', 1)],
        abilities: Content.abilities }, 'heavy-0');
      for (let i = 0; i < 20 && b.acting !== 'w' && !b.state.outcome; i++) { b.act(); }
      expect(b.acting).toBe('w');
      expect(b.events.filter(e => e.type === 'skip' && e.actor === 'w')).toMatchObject([{ held: 'dazed' }]);
      const held = () => b.state.combatants.find(f => f.id === 'w')!.statuses;
      expect(held().find(s => s.id === 'dazed')).toBeUndefined();
      expect(held().find(s => s.id === 'dark_sighted')?.remaining).toBe(1);
      b.step(waits(b));
      expect(held().find(s => s.id === 'dark_sighted')).toBeUndefined();
    }
  });

  it('rehearses a last instant guard against the declared target on a detached state', () => {
    const b = fight('zombie', 1, '0');
    for (let i = 0; i < 40 && !b.state.outcome && !b.pendingBlow; i++) {
      b.step(b.playerControls(b.acting) ? waits(b) : b.chosen());
    }
    const pending = b.pendingBlow!;
    expect(pending).toBeDefined();
    const before = b.state, fighters = b.state.combatants;
    const guard = fighters.find(f => f.id === pending.target)!;
    const striker = fighters.find(f => f.id === pending.actor)!;
    const expressions = new Expressions('guard'), events: CombatEvent[] = [];
    const context = { fighters, turn: before.turn, expressions, events, content: new Content('guard'),
      abilities: Content.abilities.map(a => a.id), retreat: false, location: null };
    AbilityUse.perform(Content.ability('defend')!, guard.id, expressions, { ...context, actor: guard });
    const start = events.length;
    const landing = { ...context, actor: striker, gathered: true };
    AbilityUse.perform(Content.ability(pending.ability)!, guard.id, expressions, landing);
    HeavyBlow.overreached(striker, start, landing);
    expect(HeavyBlow.braced(guard)).toBeTrue();
    expect(striker.statuses.some(s => s.id === 'overreached')).toBeTrue();
    expect(b.state).toEqual(before);
  });

});

describe('a heavy blow', () => {
  it('is gathered by one of a band at a time, and leaves you one turn to answer it', () => {
    let blows = 0;
    for (const seed of seeds) {
      const b = play(fight('zombie', 3, seed), waits, x => { expect(gathered(x).length).toBeLessThanOrEqual(1); });
      for (const { at, by } of landings(b.events)) {
        const from = b.events.slice(0, at).findLastIndex(e => e.type === 'windup' && e.actor === by);
        const turns = b.events.slice(from, at).filter(e => e.type === 'action' && e.command.actor === 'w');
        expect(turns).toHaveLength(1);
        blows++;
      }
    }
    expect(blows).toBeGreaterThan(8);
  });
  it('is turned by a guard, which leaves the striker open on your next turn', () => {
    let met = 0;
    for (const seed of seeds) {
      const b = fight('hollow_stalker', 1, seed, { level: 2 });
      let braced = false;
      play(b, guards, x => {
        if (!braced) { braced = !!gathered(x).length && !!does(x, 'defend'); return; }
        braced = false;
        const last = landings(x.events).at(-1);
        if (!last) { return; }
        expect(harm(last.came)).toBe(0);
        expect(x.state.combatants.find(f => f.id === 'f0')!.statuses.map(s => s.id)).toContain('overreached');
        expect(CombatTelling.since(x.events, last.at, x.state).map(t => t.text).join(' ')).toMatch(/guard turns it/);
        met++;
      });
    }
    expect(met).toBeGreaterThan(4);
  });
  it('lands whole on one who leaves it alone', () => {
    const all = seeds.flatMap(seed => landings(play(fight('hollow_stalker', 1, seed, { level: 2 }), waits).events));
    expect(Math.max(...all.map(l => harm(l.came)))).toBeGreaterThan(5);
  });
  // A wolf had gathered itself to leap at a thief of seven hit points, which two bites take, and she broke the leap or
  // outlived it: the packs that gather were beaten by her alone the oftener for it (test/lone-thief-bands,
  // 25 December). The dead gather at anyone, so that the smallest has something to answer too.
  it('is gathered by no beast at one so frail that two of its bites would bring them down, and by the dead at anyone', () => {
    const at = (kind: string, calling: string) => seeds
      .flatMap(seed => play(fight(kind, 2, seed, { calling }), waits).events)
      .filter(e => e.type === 'windup').length;
    expect(at('wolf', 'warrior')).toBeGreaterThan(8);
    expect(at('wolf', 'mage')).toBe(0);
    expect(at('zombie', 'mage')).toBeGreaterThan(8);
  });
  // By several blows as by one, since 25 December (OR-11142): a quarter by one alone was past any of a first-level
  // company against a foe of thirty hit points.
  it('is broken by harm that comes to a quarter of its striker\'s strength, by one blow or by several', () => {
    let once = 0, several = 0, held = 0;
    for (const seed of seeds) {
      const three = ['w', 'x', 'y'].map(id => new Content(id).character('warrior', id, 'fighters', 'human'));
      const b = new Battle({ id: 'bout', combatants: [...three, new Content('f0').creature('hollow_stalker', 'f0',
        'goblins', 4)], abilities: Content.abilities }, `heavy-${seed}`);
      for (let i = 0; i < 80 && !b.state.outcome; i++) {
        const [foe] = gathered(b), ours = b.playerControls(b.state.actor), from = b.events.length;
        b.step(!ours ? b.chosen() : (foe && does(b, 'melee', foe.id)) ?? does(b, 'wait')!);
        const after = b.state.combatants.find(f => f.id === 'f0')!, took = HeavyBlow.harm(b.events.slice(from), 'f0');
        if (!ours || !foe || !took || !after.hp) { continue; }
        const before = foe.windup!.taken ?? 0, breaks = before + took >= Math.ceil(foe.maxHp / HeavyBlow.share);
        expect(b.events.slice(from).some(e => e.type === 'interrupt' && e.actor === 'f0')).toBe(breaks);
        expect(after.windup?.taken).toBe(breaks ? undefined : before + took);
        if (!breaks) { held++; } else if (before) { several++; } else { once++; }
      }
    }
    expect([once > 0, several > 0, held > 0]).toEqual([true, true, true]);
  });
  it('is lost when another goads its striker onto themselves, told so, and the row says the odds of it', () => {
    let lost = 0, said = 0;
    for (const seed of seeds) {
      const two = ['w', 'm'].map(id => new Content(id).character('warrior', id, 'fighters', 'human'));
      const b = new Battle({ id: 'bout', combatants: [...two.map(f => ({ ...f, abilities: [...f.abilities, 'taunt'] })),
        new Content('f0').creature('hollow_stalker', 'f0', 'goblins', 1)], abilities: Content.abilities }, `goad-${seed}`);
      for (let i = 0; i < 40 && !b.state.outcome; i++) {
        const [foe] = gathered(b), { actor } = b.state, ours = b.playerControls(actor), from = b.events.length;
        const goad = ours && foe ? does(b, 'taunt', foe.id) : undefined, aimed = foe?.windup?.target === actor;
        if (goad) {
          const rows = ChoiceList.combat(CombatModel.build(b, undefined, undefined, { quick: true }));
          const row = ChoiceList.find(rows, 'ability:taunt');
          expect(!!row?.stake).toBe(!aimed);
          if (row?.stake) { expect(row.stake).toMatch(/breaks its /); said++; }
        }
        b.step(goad ?? (ours ? does(b, 'wait')! : b.chosen()));
        const now = b.state.combatants.find(f => f.id === 'f0')!, held = now.statuses.some(s => s.id === 'taunted' && s.by === actor);
        if (!goad || !held) { continue; }
        expect(!!now.windup).toBe(aimed);
        if (aimed) { continue; }
        expect(CombatTelling.since(b.events, from, b.state).map(t => t.text).join(' ')).toMatch(/turns on .*, and the .* it was gathering is lost/);
        lost++;
      }
    }
    expect([lost > 0, said > 0]).toEqual([true, true]);
  });
  it('raises what answers it among the four rows for that turn alone, with what it does', () => {
    let risen = 0, quiet = 0;
    const seen = (b: Battle) => {
      const screen = CombatModel.build(b, undefined, undefined, { quick: true });
      const hand = FightHand.of(ChoiceList.combat(screen), false), rows = hand.levels[FightHand.top]![0]!.rows;
      expect(rows.length).toBeLessThanOrEqual(4);
      const answer = rows.find(r => r.stake && !/melee|ranged/.test(r.id));
      if (gathered(b).length && does(b, 'defend')) { expect([answer?.stake, answer?.stakeBrief])
        .toEqual([expect.stringMatching(/^turns its .* aside$/), 'turns it aside']); risen++; }
      if (!gathered(b).length) { expect(rows.filter(r => r.stake)).toEqual([]); quiet++; }
    };
    for (const seed of seeds.slice(0, 6)) { play(fight('zombie', 2, seed), best, seen); }
    expect([risen > 0, quiet > 0]).toEqual([true, true]);
  });
});

describe('a fight that comes at you', () => {
  const rat = (level: number, kind = 'rat') => new Battle({ id: 'bout', combatants: [
    { ...new Content('w').character('warrior', 'w', 'fighters', 'human'), hp: 80, maxHp: 80, level },
    new Content('f0').creature(kind, 'f0', 'goblins', 1)], abilities: Content.abilities, moment: 'seen' }, 'met');
  it('is fought through and told in a line where it is easily won, no turn of it asked', async () => {
    const runner = new RunnerFight(), b = rat(10);
    expect(Foregone.met(b)).toBe('slight');
    while (!b.state.outcome) { b.step(b.playerControls(b.state.actor) ? await runner.controller(b) : b.chosen()); }
    expect([b.state.outcome, runner.fighting]).toEqual(['fighters', false]);
  });
  // Every row the fight offers is taken when it is chosen, the turn after a Cleave as before it (OR-8843: "Cleave at
  // Rat 2" offered and refused).
  it('takes every row it offers', async () => {
    const you = { ...new Content('w').character('warrior', 'w', 'fighters', 'human'), hp: 60, maxHp: 60 };
    const wolves = ['f0', 'f1', 'f2'].map(id => new Content(id).creature('wolf', id, 'goblins', 1));
    const two = new Battle({ id: 'bout', combatants: [you, ...wolves], abilities: Content.abilities, moment: 'seen' }, 'two');
    let turns = 0;
    while (!two.state.outcome && turns < 6) {
      if (!two.playerControls(two.state.actor)) { two.step(two.chosen()); continue; }
      turns++;
      const offered = async () => { const r = new RunnerFight(), asked = r.controller(two); return { r, asked }; };
      const ids = (await offered()).r.choices().map(c => c.id);
      expect(ids.length).toBeGreaterThan(3);
      for (const id of ids) { expect([id, (await offered()).r.choose(id)]).toEqual([id, true]); }
      const { r, asked } = await offered();
      r.choose(ids.find(id => id.startsWith('fight:cleave:')) ?? ids[0]!);
      two.step(await asked);
    }
    expect(turns).toBeGreaterThan(1);
  });
  it('is asked where it could be lost, and once you have acted', () => {
    const hard = rat(1, 'owlbear'), easy = rat(10);
    expect(Foregone.met(hard)).not.toBe('slight');
    while (!easy.playerControls(easy.state.actor)) { easy.step(easy.chosen()); }
    easy.step(does(easy, 'wait')!);
    expect(Foregone.met(easy)).toBeUndefined();
  });
});
