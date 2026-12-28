import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { KyrCommand, KyrInterpreter, type KyrDice, type Module, type World } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// Kyr's reference interpreter (OR-2221;
// packages/kyr-lang/doc/design/direction-2026-11-28-kyr-product.md (archived: docs-prune-2026-12-28),
// packages/kyr-lang/doc/reference/semantics.md): a module, a World and an act to the next World and a trace of why, on
// the language alone. Its hello-world is a room, a key and a door (packages/kyr-lang/src/examples/door.kyr), checked
// and run by bin/kyrie kyr; its semantics are the two lamps' (lamps.kyr). And it is the oracle Kyrie's runtime is held
// to: each example played on Kyrie's runtime (Tiny, the kernel alone) by the same acts comes to the same facts of the
// module's own after every act.
const read = (file: string) => readFileSync(`packages/kyr-lang/src/examples/${file}`, 'utf8');
const module = (file: string): Module => {
  const checked = KyrInterpreter.check(read(file));
  if ('error' in checked) { throw new Error(checked.error); }
  return checked.module;
};
const door = ['Pick up the key', 'Unlock the door', 'Open the door', 'Go out into the yard'];
// What the reference does not execute of the door, said by check and run alike (KyrCoverage): the places' kinds and the
// company's size are the host's; an act's watch is its transition's (lang5-1201: Takes, the host's clock reading it).
const hosts = 'not executed by the reference, the host\'s: Module.budget, PlaceDefinition.kind, '
  + 'PlaceDefinition.shelter, CompanyDeclaration.size';
// A world's facts and measures of the module's own (its relations and measures, and where its entities are), as the
// reference writes them; a host's ids under its prefix (door__, and door__own_ where its kernel has the name) read so.
const own = (m: Module, world: World, prefix = '') => {
  const plain = (s: string) => prefix && s.startsWith(`${prefix}own_`) ? s.slice(prefix.length + 4)
    : prefix && s.startsWith(prefix) ? s.slice(prefix.length) : s;
  const names = new Set([...m.relations, ...m.measures].map(s => s.name).filter(n => n !== 'at'));
  const ids = new Set(m.entities.map(e => e.id));
  const { relations, measures } = world.snapshot;
  // Of what a rule has done once, the module's own rules' alone: the host has some of its own (the first place stood
  // in).
  return [...relations.filter(r => !r.name.endsWith('_once') || r.name.startsWith(prefix))
    .map(r => ({ name: plain(r.name), args: r.args.map(plain) }))
    .filter(r => names.has(r.name) || r.name.endsWith('_once') || (r.name === 'at' && ids.has(r.args[0]!)))
    .map(r => `${r.name}(${r.args.join(', ')})`),
  ...measures.map(x => ({ name: plain(x.call.name), args: x.call.args.map(plain), value: x.value }))
    .filter(x => names.has(x.name)).map(x => `${x.name}(${x.args.join(', ')}) = ${x.value}`)].sort();
};
describe('Kyr\'s reference interpreter', () => {
  it('checks the door and offers what its world allows, by its guards', () => {
    expect(KyrCommand.main(['check', 'door.kyr'], read)).toEqual({ lines: ['door.kyr: ok', `  ${hosts}`],
      status: 0 });
    const run = KyrInterpreter.start(module('door.kyr'));
    expect(run.offered().map(a => [a.id, a.label])).toEqual([['take(party)', 'Pick up the key']]);
    expect(run.reached).toBe(false);
    expect(() => run.take('open(party)')).toThrow('open(party) is not offered here; offered: take(party)');
  });
  it('runs the door to its goal, each act\'s changes told and each rule after it with why', () => {
    const { lines, status } = KyrCommand.main(['run', 'door.kyr', ...door], read);
    expect(status).toBe(0);
    expect(lines).toEqual([`door.kyr: ${hosts}`, '> take(party)', '  The key is cold, and heavier than it looks.', '  - at(key, cell)',
      '  + holding(party, key)', '> unlock(party)', '  The lock turns over with a clank.', '  - locked(door)',
      '> open(party)', '  The door swings out onto daylight.', '  - shut(door)', '> leave(party)', '  - at(party, cell)',
      '  + at(party, yard)', '  outside fired, because at(party, yard) and not outside_once()',
      '    You are out, under the open sky.', '    + free(party)', '    + outside_once()', 'The goal is reached.']);
  });
  it('says what is wrong with a module at its line', () => {
    const wrong = (from: string, to: string) => KyrCommand.main(['check', 'door.kyr'], f => read(f).replace(from, to));
    const unknown = wrong('at(actor, cell) and holding', 'at(actor, cel) and holding');
    expect(unknown).toEqual({ status: 1, lines: [
      'door.kyr:17:41: Invalid argument cel in at(actor, cel): no place of that name; the places are cell, yard'] });
    const parse = wrong('shut(door) and not locked', 'shut(door) not locked');
    expect(parse.status).toBe(1);
    expect(parse.lines[0]).toStartWith('door.kyr:22:45: Invalid Kyr module:');
    expect(KyrCommand.main(['run'], read).status).toBe(2);
  });
  it('reads an act\'s If before its changes, fires a rule once for each binding, and asks a query', () => {
    const { next, trace } = KyrInterpreter.start(module('lamps.kyr')).take('Light the lamps');
    expect(trace.changed).toEqual(['+ lit(brass)', '+ lit(tin)']);
    expect(trace.fired.map(f => [f.rule, f.binding, f.said])).toEqual([['glow', { '?l': 'brass' }, 'The brass lamp glows.'],
      ['glow', { '?l': 'tin' }, 'The tin lamp glows.']]);
    expect(trace.fired[0]!.because).toEqual(['lit(brass)', 'lamp(brass)', 'not glowing(brass)']);
    expect(next.reached).toBe(true);
    expect(next.offered()).toEqual([]);
  });
  // Only rules that settle are asked past the first pass (OR-7793): those that undo each other, for ever, are refused.
  it('refuses rules that never come to rest, naming them', () => {
    const restless = read('lamps.kyr').replace('Goal bright(hall).', `Rules settle. Rule dim when glowing(brass) { Retract glowing(brass). }
  Goal bright(hall).`).replace('and not glowing(?l) says', 'says');
    const checked = KyrInterpreter.check(restless);
    if ('error' in checked) { throw new Error(checked.error); }
    expect(() => KyrInterpreter.start(checked.module).take('Light the lamps')).toThrow('glow, dim still firing');
  });
  // An act resolved by a check (OR-8592): offered as any act, its outcome the dice's, drawn by the act's identity and
  // its attempt; failed, its On failure made and its Otherwise said; and on the host, forced either way, the same
  // facts.
  it('makes a check by its dice: the stuck door, failed and then forced', async () => {
    const m = module('stuck.kyr'), drawn: string[] = [];
    const dice = (outcomes: boolean[]): KyrDice => ({ check: (act, attempt, call) => {
      drawn.push(`${act}#${attempt} ${call.name}(${call.args.join(', ')})`); return outcomes[attempt]!;
    } });
    const run = KyrInterpreter.start(m, undefined, dice([false, true]));
    expect(run.offered().map(a => a.label)).toEqual(['Put your shoulder to the door']);
    const failed = run.take('force(party)');
    expect([failed.trace.came, failed.trace.said, failed.trace.changed]).toEqual(['not off',
      'The door holds, and your shoulder aches.', ['+ bruises(party) = 1']]);
    const forced = failed.next.take('force(party)');
    expect([forced.trace.came, forced.trace.changed]).toEqual(['off', ['- stuck(party)']]);
    expect(drawn).toEqual(['force(party)#0 check(party, brawn, dc_hard)', 'force(party)#1 check(party, brawn, dc_hard)']);
    // The reference's own dice: the same draw for the same act and attempt, every time.
    expect(KyrCommand.main(['run', 'stuck.kyr', 'force(party)'], read).lines.slice(1, 3)).toEqual([
      `> force(party) (the check came ${KyrInterpreter.start(m).take('force(party)').trace.came})`,
      expect.stringMatching(/^ {2}The door (gives|holds)/)]);
    const drawnOwn = () => KyrInterpreter.start(m).take('force(party)').trace.came;
    expect(drawnOwn()).toBe(drawnOwn());
    // The host, its checks forced as the reference's dice fell, by the kernel's capability and difficulty.
    const host = await Tiny.start(read('stuck.kyr').replace(/ {2}Kind capability\.[^\n]*\n/, ''), { horizon: [] });
    let ref = KyrInterpreter.start(m, undefined, dice([false, true]));
    for (const roll of ['fail', 'pass'] as const) {
      host.journey.roll(roll);
      await host.play('Put your shoulder to the door');
      ref = ref.take('force(party)').next;
      expect(own(m, host.world, `${m.id}__`)).toEqual(own(m, ref.world));
    }
    host.journey.roll(undefined);
    await host.play('Go out into the yard');
    expect(own(m, host.world, `${m.id}__`)).toEqual(own(m, ref.take('leave(party)').next.world));
  });
  // The manual's first chapter's cell (packages/kyr-lang/doc/manual/tutorial.md) both ways: out quietly, and heard and
  // caught.
  const cell = ['Search the straw', 'Pick up the key', 'Unlock the door'];
  for (const [file, acts, reached] of [['door.kyr', door, true], ['lamps.kyr', ['Light the lamps'], true],
    ['cell.kyr', [...cell.slice(0, 2), 'Oil the hinges from the cup', ...cell.slice(2), 'Open the door',
      'Go out into the yard'], true], ['cell.kyr', [...cell, 'Open the door'], false]] as const) {
    it(`is the oracle Kyrie's runtime is held to: ${file}, act by act${reached ? '' : ', to no goal'}`, async () => {
      const m = module(file), prefix = `${m.id}__`;
      const host = await Tiny.start(read(file).replace('  Kind thing.\n', ''), { horizon: [] });
      let run = KyrInterpreter.start(m);
      expect(own(m, host.world, prefix)).toEqual(own(m, run.world));
      for (const act of acts) {
        run = run.take(act).next;
        await host.play(act);
        expect(own(m, host.world, prefix)).toEqual(own(m, run.world));
      }
      expect(run.reached).toBe(reached);
    });
  }
});
