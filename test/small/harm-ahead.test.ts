import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { HarmAhead, type Harm } from '../../src/harm-ahead';
import type { CombatEvent, Command, Fighter } from '../../src/model';
import { Reckoned } from '../../src/reckoned';
import { Pools } from '../../src/rules/pools';
import { CombatModel } from '../../src/ui/combat-model';

// What an act will likely cost the foe it is aimed at, on its row before it is chosen (HarmAhead; OR-11182, the owner's
// "a projection of how much damage an attack is likely to cause"): held against what the same act then does.
class Aimed {
  static readonly callings = ['warrior', 'thief', 'mage', 'cleric'];
  // Kinds that turn some of a blow, or strike with a routine of several, among those that do neither.
  static readonly kinds = ['zombie', 'balor', 'wolf', 'unicorn', 'fire_elemental', 'marilith', 'ghoul'];
  static fight(n: number, foes = 3): Battle {
    const level = 1 + n % 4 * 3, kit = new Content(`ahead:${n}`);
    return new Battle({ id: 'ahead', abilities: Content.abilities, combatants: [
      ...this.callings.map((c, i) => ({ ...kit.character(c, `p${i}`, 'fighters', 'human'), level })),
      ...Array.from({ length: foes }, (_, i) => new Content(`f${n}:${i}`)
        .creature(this.kinds[(n + i) % this.kinds.length]!, `f${i}`, 'goblins', level))] }, `ahead:${n}`, 60);
  }
  static of(b: Battle, id: string): Fighter { return b.state.combatants.find(f => f.id === id)!; }
  // Each side's acts, ours at one foe after another by every way it has.
  static next(b: Battle, i: number): Command {
    const at = b.legalCommands().filter(c => c.target && this.of(b, c.target).team === 'goblins');
    return b.playerControls(b.state.actor) && at.length ? at[i * 7 % at.length]! : b.chosen();
  }
  // What an act's events cost the one it was aimed at, before what stands in front of their hit points, or none where
  // nothing of it landed there: with whether it felled them, and whether any blow of it was a telling one.
  static cost(events: readonly CombatEvent[], c: Command):
    { harm: number; down: boolean; telling: boolean } | undefined {
    const end = events.findIndex((e, i) => i > 0 && (e.type === 'action' || e.type === 'initiative'));
    const act = events.slice(0, end < 0 ? undefined : end);
    const dealt = act.flatMap(e => e.type === 'damage' && e.target === c.target && e.actor === c.actor ? [e] : []);
    if (!dealt.length || act.some(e => e.type === 'intercept')) { return undefined; }
    return { harm: dealt.reduce((n, e) => n + e.amount + Pools.total(e.modifiers?.kept ?? {}), 0),
      down: dealt.at(-1)!.hp === 0, telling: act.some(e => e.type === 'attack' && e.critical) };
  }
}
const plain = (from: Fighter, at: Fighter, ability = 'melee'): Harm | undefined =>
  HarmAhead.of(Content.ability(ability)!, new Reckoned(from), at);
describe('what an act will cost the foe it is aimed at', () => {
  it('is what it then costs, whoever strikes and whatever turns it, but a telling blow\'s more', () => {
    const wrong: string[] = [], seen = new Set<string>();
    let held = 0;
    for (let n = 0; n < 24; n++) {
      const b = Aimed.fight(n);
      for (let i = 0; i < 60 && !b.state.outcome; i++) {
        const c = Aimed.next(b, i), at = b.events.length, actor = Aimed.of(b, c.actor);
        const target = c.target ? Aimed.of(b, c.target) : actor;
        const harm = HarmAhead.of(Content.ability(c.ability)!, new Reckoned(actor), target);
        b.step(c);
        const cost = target.team === actor.team ? undefined : Aimed.cost(b.events.slice(at), c);
        if (!cost) { continue; }
        held++; seen.add(c.ability);
        if (!harm || (!cost.down && cost.harm < harm[0]) || (!cost.telling && cost.harm > harm[1])) {
          wrong.push(`${c.ability} by ${actor.raceId} at ${target.raceId}: ${cost.harm}, said ${harm?.join(' to ')}`);
        }
      }
    }
    expect(wrong).toEqual([]);
    expect([held > 100, seen.size > 10]).toEqual([true, true]);
  });
  it('is less by what the foe turns, nothing for one proof against it, and none for a friend', () => {
    const from = Aimed.of(Aimed.fight(0), 'p0'), at = { ...Aimed.of(Aimed.fight(0), 'f0'), equipment: from.equipment, raceId: 'human' };
    const under = (id: string): Fighter => ({ ...at, statuses: [{ id, remaining: 3 }] });
    const [least, most] = plain(from, at)!;
    expect(least).toBeLessThan(most);
    expect(plain(from, under('stoneskin'))).toEqual([Math.max(0, least - 10), Math.max(0, most - 10)]);
    expect(plain({ ...from, equipment: { ...from.equipment, weapon: { ...from.equipment.weapon, tags: ['adamantine'] } } },
      under('stoneskin'))).toEqual([least, most]);
    expect(plain(from, { ...at, team: 'fighters' })).toBeUndefined();
  });
  it('stands on each foe\'s row of an act that harms, and spends no die', () => {
    const asked = Aimed.fight(4), left = Aimed.fight(4);
    let rows = 0;
    for (let i = 0; i < 40 && !asked.state.outcome; i++) {
      const screen = CombatModel.build(asked);
      const strike = screen.abilities.find(a => a.id === 'melee');
      for (const t of strike?.targets ?? []) { expect([t.id, t.harm?.length]).toEqual([t.id, 2]); rows++; }
      for (const a of screen.abilities.filter(x => x.id === 'defend')) { expect(a.targets.some(t => t.harm)).toBe(false); }
      const c = Aimed.next(asked, i);
      asked.step(c); left.step(c);
    }
    expect(asked.events).toEqual(left.events);
    expect(rows).toBeGreaterThan(5);
  });
});
