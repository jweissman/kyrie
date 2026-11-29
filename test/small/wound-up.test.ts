import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import type { CombatEvent, Command } from '../../src/model';
import { CombatModel } from '../../src/ui/combat-model';

// A heavy blow wound up is answered (OR-3304; the combat builder's pacing, 29 November): a grey render gathers its
// smash for a turn, seen on its card, and lands it on its next. Braced (Defend) the one it lands on takes half its
// harm; struck hard first (a quarter of the render's strength in one turn), the render loses it. No world.
describe('a blow wound up', () => {
  const fight = (seed: string, toughness = 30) => {
    const hero = new Content('w').character('warrior', 'w', 'fighters', 'human');
    hero.hp = hero.maxHp = 200;
    const render = new Content('r').creature('grey_render', 'r', 'goblins', 4);
    render.abilities = ['smash']; render.hp = render.maxHp = toughness;
    return new Battle({ id: 'smash', combatants: [hero, render], abilities: Content.abilities }, seed);
  };
  const smash = (b: Battle): Command => b.legalCommands().find(c => c.ability === 'smash')!;
  const ours = (b: Battle, ability: string): Command => b.legalCommands().find(c => c.ability === ability
    && (ability !== 'melee' || c.target === 'r'))!;
  // The render's two turns, the hero answering between them as asked; the harm the smash did when it landed.
  const play = (seed: string, answer: string, toughness?: number) => {
    const b = fight(seed, toughness);
    for (let n = 0; n < 6 && !b.state.outcome; n++) {
      if (b.state.actor === 'r') {
        const landed = b.state.combatants.find(f => f.id === 'r')!.windup;
        const events = b.step(smash(b));
        if (landed) { return { b, events }; }
      } else { b.step(ours(b, b.state.combatants.find(f => f.id === 'r')!.windup ? answer : 'wait')); }
    }
    return { b, events: [] as CombatEvent[] };
  };
  const harm = (events: CombatEvent[]) => events.reduce((n, e) => n + (e.type === 'damage' && e.target === 'w'
    ? e.amount : 0), 0);
  it('is gathered for a turn first, and the card says it is coming', () => {
    const b = fight('s0');
    while (b.state.actor !== 'r') { b.step(ours(b, 'wait')); }
    const gathered = b.step(smash(b));
    expect(gathered.some(e => e.type === 'windup' && e.actor === 'r')).toBe(true);
    expect(gathered.some(e => e.type === 'damage')).toBe(false);
    const screen = CombatModel.build(b);
    expect(screen.foes.find(f => f.id === 'r')?.intent).toMatch(/Smash/);
    expect(screen.abilities.find(a => a.id === 'defend')?.gist).toMatch(/^braced: half the harm of .*smash$/);
  });
  it('does half its harm to one standing on guard when it lands', () => {
    for (const seed of ['s0', 's1', 's2', 's3']) {
      const taken = harm(play(seed, 'wait').events), braced = harm(play(seed, 'defend').events);
      expect(taken).toBeGreaterThan(0);
      expect(braced).toBe(Math.max(1, Math.floor(taken / 2)));
    }
  });
  it('is lost by a winder struck hard before it lands', () => {
    const struck = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'].map(seed => play(seed, 'melee', 16).b);
    const lost = struck.filter(b => b.events.some(e => e.type === 'interrupt' && e.actor === 'r'));
    expect(lost.length).toBeGreaterThan(0);
    for (const b of lost) {
      // What lands on the hero after it is a blow wound up again, never the one lost.
      const after = b.events.slice(b.events.findIndex(e => e.type === 'interrupt'));
      const hit = after.findIndex(e => e.type === 'damage' && e.target === 'w');
      if (hit >= 0) { expect(after.slice(0, hit).some(e => e.type === 'windup' && e.actor === 'r')).toBe(true); }
    }
  });
});
