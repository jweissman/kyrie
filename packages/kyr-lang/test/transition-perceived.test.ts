import { describe, expect, it } from 'bun:test';
import { ModuleParser, Senses, Transitions, World, type Transition } from 'kyr-lang';

// The transition IR carries perception (the owner's narratology, 1 December: perceptions are sensed; the language
// lane's brief, lang3-1201 item 4): a transition says the senses its happening reaches whoever is by, its event names
// them, and what is told of an act is filtered by the senses the company has where it stands, by the one reading a
// place's lines are (Senses.had). Its smallest proof: a lever's counterweight dropping, heard and seen, and a door
// swinging silently shut, said to be seen alone (an act that says none is told, OR-4920); in the light both are told,
// in the dark only the counterweight.
const m = ModuleParser.parse(`Module p "p" {
  Place hall "the hall" is room. Company party "You" of 1 at hall.
  Relation dropped(place). Relation shut(place).
  Goal true.
}`);
// An act at a place that asserts one change of it, perceived by the senses given.
class Acts {
  static of(id: string, change: string, perceived?: Transition['perceived']): Transition {
    return { id, name: id, parameters: [{ name: 'site', type: 'place' }], requires: { kind: 'boolean', value: true },
      steps: [{ kind: 'write', change: { kind: 'assert', call: { kind: 'call', name: change, args: ['site'] } } }],
      source: { form: 'Operator', id }, ...perceived ? { perceived } : {} };
  }
}
const lever = Acts.of('lever', 'dropped', ['sound', 'sight']), door = Acts.of('door', 'shut', ['sight']);
// An act that says no senses is told whatever the company can sense (OR-4920: the doer knows what it did).
const bare = Acts.of('bare', 'shut');
describe('a transition perceived by its senses', () => {
  it('names in its event the senses it is perceived by', () => {
    const { trace } = Transitions.run(new World(m), lever, { site: 'hall' });
    expect(trace.events.map(e => [e.transition, e.senses])).toEqual([['lever', ['sound', 'sight']]]);
    expect(Transitions.run(new World(m), door, { site: 'hall' }).trace.events[0]!.senses).toEqual(['sight']);
    expect(Transitions.run(new World(m), bare, { site: 'hall' }).trace.events[0]!.senses).toBeUndefined();
  });
  it('is told by the senses the company has: in the dark the counterweight heard, the silent door not', () => {
    let w: World = new World(m);
    const events = [lever, door].flatMap(t => {
      const done = Transitions.run(w, t, { site: 'hall' });
      w = done.world;
      return done.trace.events;
    });
    expect(Transitions.told(events, false).map(e => e.transition)).toEqual(['lever', 'door']);
    expect(Transitions.told(events, true).map(e => e.transition)).toEqual(['lever']);
    const silent = Transitions.run(new World(m), bare, { site: 'hall' }).trace.events;
    expect(Transitions.told(silent, true).map(e => e.transition)).toEqual(['bare']);
    // The same reading a place's lines are told by: sight alone is lost in the dark.
    expect([...Senses.had(true)].includes('sight')).toBe(false);
  });
});
