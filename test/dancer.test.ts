import { describe, expect, it } from 'bun:test';
import { Dancers } from '../scripts/balance/dancer';
import { DancerPage } from '../scripts/balance/dancer-page';
import { DancerRead } from '../scripts/balance/dancer-read';
import type { Battle } from '../src/battle';
import { Canon } from '../src/canon/canon';
import { RunnerFight } from '../src/cli/runner-fight';
import { Content } from '../src/content';
import { Figures } from '../src/figures';
import type { CombatEvent } from '../src/model';
import written from '../scripts/balance/dancer.json';

// Fighting by figures (DR-538, OR-13402; asks/2026-12-28-dancing-and-prestige.md), as the laboratory's dancer tries it:
// each act a step, one unlike the last goes on with the figure, the same twice breaks it, and three finish it. What is
// held here is what a step does and what the page says of it; how often a dancer wins, over thousands of fights, is
// the script's to tell (scripts/balance/dancer-read.ts).
const dancer = { classId: 'bard', level: 1, dances: true, hand: 'figures' };
type Seen = (b: Battle, from: number) => void;
// Fights of the dancer's, to their ends or for as many of her turns as there are steps, each asked for by its ability
// (or the first of several that can be done); after says what came of each.
const danced = (steps: string[], after: Seen, { seeds = 12, against = 'gnoll_guard' } = {}): number => {
  let whole = 0;
  Dancers.within(() => { for (let seed = 0; seed < seeds; seed++) {
    const { battle } = DancerRead.begun(dancer, against, seed); battle.you = 'who';
    let done = 0;
    while (done < steps.length && !battle.state.outcome) {
      if (battle.acting !== 'who') { battle.step(battle.chosen()); continue; }
      const from = battle.events.length;
      const c = steps[done]!.split('|').flatMap(a => battle.legalCommands().filter(l => l.ability === a))[0];
      if (!c) { break; }
      battle.step(c); done++;
      if (done === steps.length) { whole++; after(battle, from); }
    }
  } });
  return whole;
};
const steps = (b: Battle) => Figures.of(b.state.combatants.find(f => f.id === 'who')!)?.held.steps;
const blow = 'melee|ranged', flourish = 'silent_image|inspire|cure';
const came = (events: readonly CombatEvent[], from: number, type: CombatEvent['type']) =>
  events.slice(from).filter(e => e.type === type);
const gained = (b: Battle, from: number) => came(b.events, from, 'status').flatMap(e => 'detail' in e ? [e.detail] : []);

describe('a figure', () => {
  const after = (acts: string[]) => {
    const all: (readonly string[] | undefined)[] = [];
    danced(acts, b => all.push(steps(b)));
    expect(all.length).toBeGreaterThan(0);
    return [...new Set(all.map(s => (s ?? []).join()))];
  };
  it('goes on by a step unlike the last, and by the same one twice begins again from it', () => {
    expect(after([blow])).toEqual(['blow']);
    expect(after(['inspire', blow])).toEqual(['flourish,blow']);
    expect(after(['inspire', blow, blow])).toEqual(['blow']);
    expect(after(['inspire', flourish])).toEqual(['flourish']);
  });
  it('is let go with a turn let go, and is begun anew once three steps have finished it', () => {
    expect(after([blow, 'wait'])).toEqual(['']);
    expect(after([blow, 'defend', blow])).toEqual(['']);
  });
  it('gives what its three steps make: a second stroke, a foe out of heart, or wounds closed', () => {
    const strokes: number[] = [];
    danced([blow, 'inspire', blow], (b, from) => { if (gained(b, from).includes('the_reaping')) {
      strokes.push(came(b.events, from, 'attack').filter(e => 'actor' in e && e.actor === 'who').length); } });
    expect(strokes.length).toBeGreaterThan(0);
    expect(new Set(strokes)).toEqual(new Set([2]));
    expect(danced(['inspire', blow, 'silent_image|cure'], (b, from) => expect(gained(b, from)).toContain('the_lament')))
      .toBeGreaterThan(0);
    expect(danced(['inspire', blow, 'defend'], (b, from) => expect(gained(b, from)).toContain('the_homecoming')))
      .toBeGreaterThan(0);
  });
  it('that fells the last foe with its third step gives nothing more, and never a stroke at the dancer', () => {
    let felled = 0;
    danced([blow, 'inspire', blow], (b, from) => {
      if (b.state.combatants.some(f => f.id === 'foe0' && f.hp > 0) || gained(b, from).includes('the_reaping')) { return; }
      felled++;
      expect(came(b.events, from, 'attack').filter(e => 'target' in e && e.target === 'who')).toEqual([]);
    }, { seeds: 60, against: 'kobold_guard' });
    expect(felled).toBeGreaterThan(0);
  });
});
describe('the page of a fight danced', () => {
  const row = (b: Battle, id: string) => DancerPage.rows(b, true)
    .find(r => id.split('|').some(a => r.id === `ability:${a}`));
  it('says the figure so far, and on each row what it would do to it', () => {
    danced(['inspire', blow], b => {
      while (!b.state.outcome && b.acting !== 'who') { b.step(b.chosen()); }
      if (b.state.outcome) { return; }
      expect(DancerPage.said(b).join(' ')).toContain('Your figure so far: a flourish, then a blow. One step more, '
        + 'unlike the last, finishes it.');
      expect(row(b, blow)?.stake).toStartWith('breaks the figure');
      expect(row(b, 'defend')?.stake).toContain('finishes the Homecoming: wounds close');
      const runner = new RunnerFight(); void runner.controller(b);
      const told = [...runner.lines(), ...runner.choices().map(c => c.label)].join('\n');
      expect(told).toContain('Your figure so far: a flourish, then a blow.');
      expect(told).toContain('finishes the Homecoming: wounds close');
    });
  });
  it('raises to the first rows a step that finishes the figure', () => {
    let seen = 0;
    danced(['inspire', blow], b => {
      while (!b.state.outcome && b.acting !== 'who') { b.step(b.chosen()); }
      if (b.state.outcome) { return; }
      seen++; expect(DancerPage.rows(b).some(r => r.stake?.includes('finishes'))).toBe(true);
    });
    expect(seen).toBeGreaterThan(0);
  });
  it('promises no figure that cannot then be danced', () => {
    let kept = 0;
    Dancers.within(() => { for (let seed = 0; seed < 40; seed++) {
      const { battle } = DancerRead.begun(dancer, 'thief', seed); let promised: string[] = [];
      while (!battle.state.outcome) {
        if (battle.acting !== 'who') { battle.step(battle.chosen()); continue; }
        const open = battle.legalCommands().map(c => Dancers.step(battle, c));
        for (const name of promised) { kept++; expect(open.flatMap(s => s?.toward ?? [])).toContain(name); }
        const c = Dancers.next(battle), step = Dancers.step(battle, c); battle.step(c);
        promised = step?.does === 'finishes' ? [] : step?.toward ?? [];
      }
    } });
    expect(kept).toBeGreaterThan(40);
  });
});
describe('the dance', () => {
  it('is in no catalog and in no fight but the laboratory\'s', () => {
    expect(Object.keys(written.conditions).filter(id => Canon.conditions[id] ?? Content.statuses[id])).toEqual([]);
    expect(Object.values(Canon.conditions).filter(c => c.dance)).toEqual([]);
  });
  it('wins more, danced, than the one blow over and over, and no more than a warrior does', () => {
    const won = (hand: string, level: number) => ['wolf', 'thief', 'panther', 'kobold_guard'].flatMap(against =>
      DancerRead.read(hand, level, against, { fights: 30 }).wins).reduce((n, w) => n + w, 0);
    expect(won('follows', 5)).toBeGreaterThan(won('melee', 5));
    expect(won('follows', 1)).toBeLessThan(won('warrior', 1));
  });
});
