import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { HeavyBlow } from '../../src/heavy-blow';
import type { CombatEvent } from '../../src/model';

// What comes by a wound comes by none (OR-12804): the last telling of a fight said "Aelric bleeding 3" and, two lines
// on, "Aelric unhurt". A maul gathered against him had landed on his guard, which took every point of it, and the
// bleeding it carries had come all the same. By the SRD, harm wholly turned aside brings none of what goes with it.
const fight = (seed: string): Battle => new Battle({ id: 'bout', combatants: [
  new Content('w').character('warrior', 'w', 'fighters', 'human'),
  new Content('b').creature('bear', 'b', 'goblins', 3)], abilities: Content.abilities }, `maul-${seed}`);
const seeds = Array.from({ length: 40 }, (_, i) => String(i));
// The mauls that landed, each with the harm it did and whether it left a bleeding.
const mauls = (events: readonly CombatEvent[]) => events.flatMap((e, i) => {
  if (e.type !== 'action' || e.command.ability !== 'maul') { return []; }
  const end = events.findIndex((x, k) => k > i && x.type === 'action'), came = events.slice(i, end < 0 ? undefined : end);
  return came.some(x => x.type === 'attack' && x.success && x.target === 'w') ? [{
    harm: came.reduce((n, x) => n + (x.type === 'damage' && x.target === 'w' ? x.amount : 0), 0),
    bled: came.some(x => x.type === 'status' && x.detail === 'bleed' && x.target === 'w') }] : [];
});
const played = (answer: 'defend' | 'wait') => seeds.flatMap(seed => {
  const b = fight(seed);
  for (let i = 0; i < 60 && !b.state.outcome; i++) {
    const ours = b.playerControls(b.state.actor), gathered = HeavyBlow.gathering(b.state.combatants, 'fighters').length;
    const does = (id: string) => b.legalCommands().find(c => c.ability === id)!;
    b.step(ours ? gathered ? does(answer) : does('wait') : b.chosen());
  }
  return mauls(b.events);
});

describe('a blow that did no harm', () => {
  it('leaves no bleeding, where one that wounded still may', () => {
    const guarded = played('defend'), open = played('wait'), none = guarded.filter(m => !m.harm);
    expect(none.length).toBeGreaterThan(5);
    expect(none.filter(m => m.bled)).toEqual([]);
    expect(open.filter(m => m.harm > 0 && m.bled).length).toBeGreaterThan(5);
  });
});
