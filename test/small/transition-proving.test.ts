import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { AbilityParser, KyrBound, KyrInterpreter, ModuleParser, Transitions, World, type Module, type Operator,
  type Predicate, type Transition } from 'kyr-lang';
import { FantasyVerbs } from '../../src/canon/fantasy-verbs';
import { Effects } from '../../src/effects';
import type { EffectContext } from '../../src/effect-context';
import { FightCapabilities } from '../../src/fight-capabilities';
import type { Fighter } from '../../src/model';
import { Tiny } from '../support/tiny';

// Kyr's transition IR proved on the ground-up note's three cases
// (packages/kyr-lang/doc/design/ground-up-kyr.md (archived: docs-prune-2026-12-28), §19;
// the lead's answers: state stays facts and measures and a capability returns changes; a command only selects and
// invokes a declared transition; the first path is the portal stone's counterweight): a World change needing either
// of two means, a Heal-style Effect operation, and invoke(target), each through the one lifecycle (Transitions) and
// its one trace, each against the path that does it today.
const read = (file: string) => readFileSync(`packages/kyr-lang/src/examples/${file}`, 'utf8');
const checked = (text: string): Module => {
  const c = KyrInterpreter.check(text);
  if ('error' in c) { throw new Error(c.error); }
  return c.module;
};
// The reference's acts as it took them before they were transitions, kept as the oracle the IR is held to: each
// binding of an act's parameters to the entities of their types, offered where its Requires holds and the World admits
// its On success changes, taken by making them as one moment.
const bindings = (m: Module, a: Operator) => (a.parameters ?? []).reduce<Record<string, string>[]>((all, p) =>
  all.flatMap(b => m.entities.filter(e => p.type === 'entity' || e.type === p.type).map(e => ({ ...b, [p.name]: e.id }))),
[{}]);
const direct = (w: World, m: Module) => m.actions.filter(a => !a.resolve).flatMap(a => bindings(m, a)
  .filter(b => w.test(a.requires, b) && w.admits(a.success.map(c => KyrBound.change(c, b))))
  .map(b => ({ id: `${a.id}(${(a.parameters ?? []).map(p => b[p.name]).join(', ')})`,
    after: w.apply(a.success.map(c => KyrBound.change(c, b))) })));
describe('a World act as a transition', () => {
  for (const file of ['door.kyr', 'lamps.kyr', 'cell.kyr']) {
    it(`offers and does what the direct changes did, in every world ${file} reaches`, () => {
      const m = checked(read(file)), seen = new Set<string>();
      let frontier = [KyrInterpreter.start(m)];
      for (let depth = 0; depth < 8 && frontier.length; depth++) {
        const next: KyrInterpreter[] = [];
        for (const run of frontier.filter(r => !seen.has(r.world.key()))) {
          seen.add(run.world.key());
          const oracle = direct(run.world, m), offered = run.offered();
          expect(offered.map(o => o.id)).toEqual(oracle.map(o => o.id));
          for (const [i, act] of offered.entries()) {
            const { next: after, trace } = run.take(act.id);
            expect(trace.changed).toEqual(oracle[i]!.after.changes(run.world));
            next.push(after);
          }
        }
        frontier = next;
      }
      expect(seen.size).toBeGreaterThan(1);
    });
  }
});
// The counterweight (the owner's sev-0 of 30 November, test/small/means-apart): the kernel's change of a thing
// (data/rules/passages.kyr's change_thing) given this change, done by brawn or by a crowbar as one transition.
const stair = `
  Place top "the stair-head" is room at 0, 0 indoors.
  Thing gear "the portal stone's counterweight" at top {
    State seized "The counterweight hangs jammed in its slot.".
    State turning "The counterweight runs free in its slot.".
    Change free "Lever the jammed counterweight free" from seized to turning needing brawn or crowbar.
  }
  Initially Assert state(gear, seized).
  Company party "You" of 1 at top.
  Goal false.`;
// The means the kernel writes as an existential in its Requires (equippedFor: needs(how, ?n) and meets(actor, ?n)),
// taken out of it to be the transition's choice, each means its own, so that the trace says which it was done by.
const without = (p: Predicate, name: string): Predicate => p.kind === 'and'
  ? { ...p, left: without(p.left, name), right: without(p.right, name) }
  : p.kind === 'call' && p.name === name ? { kind: 'boolean', value: true } : p;
const lever = (w: World): Transition => {
  const how = 't__gear_free', [thing, origin, result] = ['changeOf', 'changeFrom', 'changeTo']
    .map(r => w.related(r, how)[0]!.args[1]!);
  const means = w.related('needs', how).map(n => n.args[1]!)
    .map(n => ({ label: n, when: { kind: 'call' as const, name: 'meets', args: ['actor', n] } }));
  const kernel = Transitions.ofOperator(w.module.actions.find(a => a.id === 'change_thing')!);
  return Transitions.specialized({ ...kernel, requires: without(kernel.requires, 'equippedFor') },
    { how, thing: thing!, origin: origin!, result: result! }, means);
};
const gear = (w: World) => [...w.related('state', 't__gear'), ...w.related('changedBy', 't__gear')].map(World.format);
describe('a World change needing either of two means, as one transition', () => {
  it('is one transition, done by its first means that holds, to what the host does', async () => {
    const t = await Tiny.start(stair, { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }],
      horizon: ['probing', 'belongings'] });
    t.journey.give('crowbar');
    t.look();
    const ir = lever(t.world), { world: after, trace } = Transitions.run(t.world, ir, { actor: 'party' });
    expect(ir.parameters.map(p => p.name)).toEqual(['actor']);
    expect([trace.outcome, trace.means, trace.events[0]!.kind]).toEqual(['committed', 'brawn', 'Operator']);
    expect(trace.phases).toEqual(['ground', 'require', 'resolve', 'plan', 'admit', 'commit', 'emit']);
    await t.perform('change_thing(t__gear_free)');
    expect(gear(after)).toEqual(gear(t.world));
    expect(gear(after)).toEqual(['state(t__gear, t__turning)', 'changedBy(t__gear, party)']);
  });
  it('is refused at its means where neither holds, as the host shows it unavailable', async () => {
    const t = await Tiny.start(stair, { party: [{ name: 'Ilse', raceId: 'human', classId: 'cleric' }],
      horizon: ['probing', 'belongings'] });
    const { trace } = Transitions.run(t.world, lever(t.world), { actor: 'party' });
    const brawny = t.world.test({ kind: 'call', name: 'meets', args: ['party', 'brawn'] });
    expect(trace.outcome).toBe(brawny ? 'committed' : 'refused');
    if (!brawny) { expect(trace.phases).toEqual(['ground', 'require']); }
    const offered = [...t.screen.things].flatMap(r => r.acts ?? []).flatMap(a => [a, ...a.children ?? []])
      .filter(a => a.label === 'Lever the jammed counterweight free');
    expect(offered.map(a => !a.disabled)).toEqual([brawny]);
  });
});
// Heal: Effect Kyr's sentence made a transition invoking the fight's heal (FightCapabilities), which gives back the
// change to the target's hp; held to the fight's own heal of a fighter (Effects.apply) for each body and roll.
const ward = ModuleParser.parse(`Module ward "A ward" {
  Kind member. Entity wenna: member "Wenna". Measure hp(member). Goal true.
}`);
const cure = Transitions.ofEffect('cure', AbilityParser.parse('cure', 'Cure', 'Heal (2d4) health to ally.',
  FantasyVerbs.resolve).effects[0]!);
describe('an Effect operation as a transition', () => {
  it('heals as the fight heals, by a change it gives back, never by a body it changes', () => {
    for (const [hp, maxHp] of [[0, 10], [1, 10], [7, 10], [10, 10]] as const) {
      for (const rolled of [0, 2, 8]) {
        const fighter = { id: 'wenna', hp, maxHp, statuses: [] } as unknown as Fighter;
        const context = { source: { id: 'x', kind: 'ability' }, events: [], turn: 0 } as unknown as EffectContext;
        Effects.apply({ kind: 'heal', amount: { kind: 'literal', value: rolled }, target: 'ally' }, fighter, rolled, context);
        const world = new World(ward, { relations: [], measures: [{ call: { kind: 'call', name: 'hp', args: ['wenna'] },
          value: hp }] });
        const { world: after, trace } = Transitions.invoke([cure], world, { transition: 'cure', args: { target: 'wenna' } },
          { capabilities: FightCapabilities.of(() => ({ maxHp })), roll: e => { expect(e).toBe('2d4'); return rolled; } });
        expect(after.number({ kind: 'call', name: 'hp', args: ['wenna'] })).toBe(fighter.hp);
        expect(trace.events.slice(1).map(e => [e.kind, e.capability, e.detail?.amount]))
          .toEqual(context.events.map(e => ['heal', 'heal', (e as { amount: number }).amount]));
        expect(world.number({ kind: 'call', name: 'hp', args: ['wenna'] })).toBe(hp);
      }
    }
  });
});
// invoke(target): a command naming a declared transition and its argument, the same entry for an act and an effect.
describe('invoke(target)', () => {
  it('takes the act the reference takes, and heals the target named', () => {
    const m = checked(read('door.kyr')), run = KyrInterpreter.start(m);
    const declared = [...m.actions.map(a => Transitions.ofOperator(a)), cure];
    const { world, trace } = Transitions.invoke(declared, run.world, { transition: 'take', args: { actor: 'party' } });
    const taken = run.take('take(party)');
    expect(trace.changes).toEqual(taken.trace.changed);
    expect(world.key()).toBe(run.world.apply(m.actions[0]!.success.map(c => KyrBound.change(c, { actor: 'party' })))
      .key());
    expect(Transitions.invoke(declared, run.world, { transition: 'take', args: { actor: 'key' } }).trace)
      .toMatchObject({ outcome: 'refused', phases: [] });
    expect(() => Transitions.invoke(declared, run.world, { transition: 'fly', args: {} })).toThrow('no transition fly');
  });
});
