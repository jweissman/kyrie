import { describe, expect, it } from 'bun:test';
import { Barks } from '../../src/narrative/barks';
import { DangerSense } from '../../src/presentation/danger-sense';
import { Morale } from '../../src/rules/morale';
import type { CombatEvent, Fighter } from '../../src/model';

// What a bout promises, it keeps, in its words (OR-10021; the careful reader's second run, P52-55 and P82-83): the
// rats' bout and Morrow's were each called "a bout, to the first fall: no one will be killed", yet a rat beaten was
// stood over as "what is left" (a kill's bark), and Aled fell to Morrow's axe while the bout went on, as a bout does
// since OR-8531 (over once most of a side is down). The bout is said as it is fought, and no blow in it is a kill.
const fighter = (id: string, team: 'fighters' | 'goblins', hp = 0) =>
  ({ id, name: id === 'gytha' ? 'Gytha' : 'the rat', team, hp, maxHp: 8 }) as unknown as Fighter;
const felled: CombatEvent[] = [
  { type: 'attack', turn: 1, actor: 'gytha', target: 'rat', die: 18, need: 10, toHit: 4, armorClass: 7, weapon: 'shortbow',
    success: true, critical: false } as CombatEvent,
  { type: 'death', turn: 1, actor: 'rat' } as unknown as CombatEvent];
// The kinds said over a hundred fights' first exchanges, each its own seed.
const kinds = (bout: boolean) => new Set(Array.from({ length: 100 }, (_, n) =>
  new Barks([fighter('gytha', 'fighters', 9), fighter('rat', 'goblins')], `seed${n}`, undefined, { bout })
    .line(felled, 0)?.id.split('.')[0]).values().filter(Boolean));
describe('a bout', () => {
  it('tells no blow in it as a kill', () => {
    expect([...kinds(false)]).toContain('kill');
    expect([...kinds(true)]).not.toContain('kill');
  });
  it('is said to go on until most of one side is down, as it is fought', () => {
    expect(DangerSense.bout).not.toMatch(/first fall/);
    expect(DangerSense.bout).toMatch(/most of one side/);
    // Three of the company and one fallen: the bout goes on, as it is said to.
    const ours = ['gytha', 'wenna', 'aled'].map((id, i) => fighter(id, 'fighters', i ? 9 : 0));
    const all = [...ours, fighter('morrow', 'goblins', 20)];
    expect(Morale.yielded(all, new Set(all.map(f => f.id)), { events: [], turn: 1 })).toBeUndefined();
  });
});
