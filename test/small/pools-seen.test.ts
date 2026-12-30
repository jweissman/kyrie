import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import type { CombatEvent, Fighter } from '../../src/model';
import { ChoiceList, type Choice } from '../../src/presentation/choice-list';
import { FightStakes } from '../../src/presentation/fight-stakes';
import type { CombatantRow, CombatScreen } from '../../src/presentation/screen-types';
import { Pools } from '../../src/rules/pools';
import { CombatModel } from '../../src/ui/combat-model';
import { CombatTelling } from '../../src/ui/combat-telling';
import { PoolsSeen } from '../../src/ui/pools-seen';
import { RoundBeats } from '../../src/ui/round-beats';
import { FightCard } from '../../web/reader/stage/fight-card';

// "A very visible shield that absorbs damage" (OR-11149), and what a blow will do before it is chosen, a foe's too
// (OR-11182; the owner, 24 December, DR-402): the engine's numbers, as the page draws them.
class Bout {
  static readonly kit = new Content('pools-seen');
  static fight(seed: string, foes = 3): Battle {
    return new Battle({ id: 'bout', combatants: [this.kit.character('warrior', 'w', 'fighters', 'human'),
      ...Array.from({ length: foes }, (_, i) => new Content(`f${i}`).creature('zombie', `f${i}`, 'goblins', 1))],
    abilities: Content.abilities }, `pools-seen:${seed}`, 200);
  }
  // How the fight stands as the host first gives it, not reckoned again (DangerSense).
  static read(b: Battle): CombatScreen { return CombatModel.build(b, undefined, undefined, { quick: true }); }
  static guards(b: Battle): void {
    const legal = b.legalCommands();
    b.step(legal.find(c => c.ability === 'defend') ?? legal.find(c => c.ability === 'wait')!);
  }
}
const drawn = (row: Partial<CombatantRow>) => renderToStaticMarkup(createElement(FightCard.Side, { fighters: [
  { id: 'w', name: 'Wren', line: '', hp: 6, maxHp: 10, mana: 0, maxMana: 0, statuses: [], acting: false, down: false, ...row }] }));
describe('what stands before anyone\'s hit points, seen', () => {
  it('is told of each exchange as it then stood: a guard up, what each blow took of it, and down at its holder\'s turn', () => {
    const seen = new Set<number>();
    for (const seed of ['1', '2', '3', '4']) {
      const b = Bout.fight(seed);
      for (let i = 0; i < 60 && !b.state.outcome; i++) {
        if (b.playerControls(b.state.actor)) { Bout.guards(b); } else { b.step(b.chosen()); }
        // Told as it stood when the blow had fallen: a guard its holder's turn has since taken down among it.
        if (b.state.outcome || b.playerControls(b.state.actor)) { continue; }
        const stands = Pools.standing(b.state.combatants.find(f => f.id === 'w')!.statuses, 'barrier');
        expect(CombatTelling.exchanges(b.events, b.state).at(-1)?.stands?.w?.barrier ?? 0).toBe(stands);
        seen.add(stands);
      }
    }
    expect([seen.has(0), seen.has(5), seen.size > 2]).toEqual([true, true, true]);
  });
  it('is seen as the round is played, though a guard is down again by the time its holder chooses', () => {
    let shown = 0;
    for (const seed of ['1', '2', '3', '4']) {
      const b = Bout.fight(seed);
      while (!b.state.outcome && !b.playerControls(b.state.actor)) { b.step(b.chosen()); }
      const before = Bout.read(b), since = { seen: before.exchanges.length,
        hp: Object.fromEntries([...before.foes, ...before.allies].map(f => [f.id, f.hp])) };
      Bout.guards(b);
      while (!b.state.outcome && !b.playerControls(b.state.actor)) { b.step(b.chosen()); }
      const now = Bout.read(b), [first] = RoundBeats.of(now, since);
      expect(now.allies[0]!.barrier).toBeUndefined();
      if (first) { expect(RoundBeats.at(now, first).allies[0]!.barrier).toBe(5); shown++; }
    }
    expect(shown).toBeGreaterThan(2);
  });
  it('counts the temporary hit points one came into the fight with, and those laid in it', () => {
    const hurt = (temporary: number): CombatEvent => ({ type: 'damage', turn: 1, actor: 'f', target: 'w', rolled: 5,
      amount: 5 - temporary, hp: 5, modifiers: { bonus: 0, resistance: 0, reduction: 0, kept: { temporary } } });
    const laid: CombatEvent = { type: 'status', turn: 2, actor: 'w', target: 'w', detail: 'x', laid: { temporary: 7 } };
    const who = (tempHp: number): Pick<Fighter, 'id' | 'statuses'>[] => [{ id: 'w', statuses: [{ id: 'x', remaining: 3, tempHp }] }];
    const at = (events: CombatEvent[], left: number) => {
      const read = new PoolsSeen(events, who(left));
      return [...events, undefined].map((_, i) => read.before(i).stands?.w?.temporary ?? 0);
    };
    expect(at([hurt(3), hurt(1)], 2)).toEqual([6, 3, 2]);
    expect(at([hurt(3), laid, hurt(5)], 2)).toEqual([3, 0, 7, 2]);
  });
  it('is drawn a shield with what it will still take and a bar of its own, temporary hit points another, and neither where there is none', () => {
    expect(drawn({})).not.toMatch(/shield|pool/);
    const both = drawn({ barrier: 5, temporary: 2 });
    expect(both).toContain('aria-label="a guard for 5"');
    expect(both).toContain('class="pool barrier" style="width:50%"');
    expect(both).toContain('class="pool temporary" style="width:20%"');
    expect(both).toContain('aria-label="2 temporary hit points"');
    expect(drawn({ barrier: 25 })).toContain('width:100%');
  });
});
describe('what a blow will do, said before it is chosen', () => {
  it('is on each target\'s row and on its card in words: how likely, and what it then costs', () => {
    expect([[2, 9], [4, 4], [0, 0], [0, 3]].map(h => FightStakes.harm(h as [number, number])))
      .toEqual(['2 to 9', '4', 'nothing', '0 to 3']);
    const b = Bout.fight('1');
    while (!b.playerControls(b.state.actor)) { b.step(b.chosen()); }
    const screen = Bout.read(b), strike = screen.abilities.find(a => a.id === 'melee')!;
    const rows = ChoiceList.all(ChoiceList.combat(screen)).find((c: Choice) => c.id === 'ability:melee')!.children!;
    expect(rows.map(r => r.harm)).toEqual(strike.targets.map(t => FightStakes.harm(t.harm!)));
    // First of all; what else it would do is said after (the first is now the foe most to be feared, whose gathered
    // blow it breaks: OR-13690).
    expect(rows.filter(r => !r.note!.startsWith(`${r.odds} · for ${r.harm}`))).toEqual([]);
    const said = (target: Pick<Choice, 'odds' | 'harm'>) => renderToStaticMarkup(createElement(FightCard.Chance, { target }))
      .replaceAll(/<[^>]+>/g, '');
    expect(said(rows[0]!)).toBe(`Hits ${rows[0]!.odds}, for ${rows[0]!.harm}`);
    expect([said({ harm: '2 to 8' }), said({ odds: '3 in 5' }), said({})]).toEqual(['For 2 to 8', 'Hits 3 in 5', '']);
  });
  it('is on a foe\'s card of the blow it means to strike, as that blow then does', () => {
    let held = 0;
    for (const seed of ['1', '2', '3']) {
      const b = Bout.fight(seed, 2);
      for (let i = 0; i < 60 && !b.state.outcome; i++) {
        const actor = b.state.actor, ours = b.playerControls(actor);
        const said = ours ? undefined : Bout.read(b).foes.find(f => f.id === actor)?.harm, from = b.events.length;
        const [, least, most] = /^(\d+)(?: to (\d+))?$/.exec(said ?? '') ?? [];
        if (ours) { Bout.guards(b); } else { b.step(b.chosen()); }
        const blow = b.events.slice(from).filter(e => e.type === 'attack');
        const cost = b.events.slice(from).flatMap(e => e.type === 'damage' && e.actor === actor ? [e] : []);
        if (ours || cost.length !== 1 || blow.some(e => e.critical) || cost[0]!.hp === 0) { continue; }
        const harm = cost[0]!.amount + Pools.total(cost[0]!.modifiers?.kept ?? {});
        expect([harm >= Number(least), harm <= Number(most ?? least)]).toEqual([true, true]);
        held++;
      }
    }
    expect(held).toBeGreaterThan(5);
  });
});
