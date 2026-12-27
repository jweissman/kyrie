import { describe, expect, it } from 'bun:test';
import { Battle } from '../../../src/arena';
import { Content } from '../../../src/content';
import type { Command } from '../../../src/model';
import { ReadyClock } from '../../../src/ready-clock';

// The order of turns a fight in active time tells ("Coming up": FightTold.order) is the order that is played
// (impatient-presser-v3-8, P99, P124, P135; OR-12800): a foe holding a blow it has gathered has no turn till each it
// was gathered before has had theirs, and had been told as next all the same.
const company = [['a', 'warrior'], ['b', 'bard'], ['c', 'thief']] as const;
const fight = (kind: string, n: number, seed: string): Battle => {
  const b = new Battle({ id: 'bout', combatants: [
    ...company.map(([id, calling]) => new Content(id).character(calling, id, 'fighters', 'human')),
    ...Array.from({ length: n }, (_, i) => new Content(`f${i}`).creature(kind, `f${i}`, 'goblins', 2))],
  abilities: Content.abilities }, `turns-${seed}`);
  b.offerTime = true;
  return b;
};
const upright = (b: Battle) => b.view.combatants.filter(f => f.hp > 0).map(f => f.id).join();
const gathered = (b: Battle) => b.view.combatants.filter(f => f.windup).map(f => f.id).join();
// Every turn of a fight: whom it told as next, and who was, where nothing the turn did (a fall, a blow broken or
// landed) changed who stands to act.
const turns = (b: Battle, way: (b: Battle) => Command) => {
  const out: { told: string; came: string; held: boolean }[] = [];
  let was: { next: string; stands: string; winds: string; round: number } | undefined;
  for (let i = 0; i < 120 && !b.view.outcome; i++) {
    const v = b.view, round = b.record.filter(e => e.type === 'initiative').length;
    if (was?.next && was.round === round && was.stands === upright(b) && was.winds === gathered(b)) {
      out.push({ told: was.next, came: v.actor, held: !!was.winds });
    }
    const [, next = ''] = v.order ?? [];
    was = b.activeTime ? { next, stands: upright(b), winds: gathered(b), round } : undefined;
    b.step(b.playerControls(v.actor) ? way(b) : b.chosen());
  }
  return out;
};
const engages = (b: Battle) => b.offered.find(c => c.ability === ReadyClock.engage.id);
const waits = (b: Battle) => engages(b) ?? b.offered.find(c => c.ability === 'wait')!;
const seeds = Array.from({ length: 24 }, (_, i) => String(i));

describe('the order of turns told', () => {
  it('is the order played, a blow being gathered or none', () => {
    const all = seeds.flatMap(s => ['zombie', 'wolf'].flatMap(kind => turns(fight(kind, 2, s), waits)));
    expect(all.filter(t => t.held).length).toBeGreaterThan(40);
    expect(all.filter(t => !t.held).length).toBeGreaterThan(40);
    expect(all.filter(t => t.told !== t.came)).toEqual([]);
  });
});
