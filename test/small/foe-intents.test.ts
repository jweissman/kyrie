import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { FoeIntents } from '../../src/foe-intents';
import { Peril } from '../../src/peril';
import { PressOn } from '../../src/press-on';
import { RunnerFight } from '../../src/cli/runner-fight';
import { Runner, type Said } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';
import { Tiny } from '../support/tiny';

// What the other side means to do is said, in words, before the company answers it, by every client (the cold play of
// 25 November: the fight rated best was the one that said the she-bear was rearing up to strike; the terminal and the
// runner had said nothing of what was coming, the page only "Bite → Wenna" on a card).
const fight = (foes: string[], klass: 'mage' | 'warrior' = 'warrior', seed = 'intents') => {
  const hero = new Content('w').character(klass, 'w', 'fighters', 'human');
  const against = foes.map((kind, i) => new Content(`f${i}`).creature(kind, `f${i}`, 'goblins', 1));
  const battle = new Battle({ id: 'bout', combatants: [hero, ...against], abilities: Content.abilities }, seed);
  while (battle.state.actor !== 'w' && !battle.state.outcome) { battle.step(battle.chosen()); }
  return battle;
};
// A bear and a mage who acts before it: it rears up at no one so frail, and strikes at once (HeavyBlow.worthwhile,
// 25 December), so that where it acts first she is down before her turn, and nothing is left to be said.
const bear = () => {
  const battle = fight(['bear'], 'mage', 'first');
  expect(battle.events.some(e => e.type === 'action')).toBe(false);
  return battle;
};
const hall = `
  Place hall "the hall" is room underground.
  Company party "You" of 1 at hall.
  Person king "the barrow-king" at hall {
    Role "the last king". Species revenant. Level 8. Temperament territorial. Lair hall.
  }
  Goal false.`;
const said = (x: Said | { error: string }): Said => { if ('error' in x) { throw new Error(x.error); } return x; };
const called = new Map([['w', 'Wenna'], ['f0', 'the first rat'], ['f1', 'the second rat'], ['f2', 'the third rat']]);

describe("the other side's intents", () => {
  it('say who is going for whom, the blows at one said together', () => {
    const battle = fight(['rat', 'rat']), pending = (battle.state.order ?? []).filter(id => id !== 'w');
    const lines = FoeIntents.lines(battle, called);
    expect(lines.length).toBe(pending.length ? 1 : 0);
    if (pending.length === 2) { expect(lines[0]).toMatch(/^The first rat and the second rat scurry at Wenna/); }
    if (pending.length === 1) { expect(lines[0]).toMatch(/^The (first|second) rat darts at Wenna's ankles/); }
  });
  it('name those called alike once, however many of them come on together', () => {
    const battle = fight(['rat', 'rat', 'rat', 'rat']), alike = new Map([['w', 'Wenna'], ['f3', 'the old rat']]);
    for (const id of ['f0', 'f1', 'f2']) { alike.set(id, 'the rat'); }
    for (const id of battle.state.order ?? []) { expect(id === 'w' || !!battle.state.intents?.[id]).toBe(true); }
    const lines = FoeIntents.lines(battle, alike);
    expect(lines.join(' ')).toMatch(/^The rats/);
    expect(lines.join(' ')).not.toMatch(/the rat,|rat and the rat/i);
  });
  it('say when a blow could bring one of the company down', () => {
    const lines = FoeIntents.lines(bear(), new Map([['w', 'Iselde'], ['f0', 'the bear']]));
    expect(lines.join(' ')).toMatch(/The bear .*Iselde.* could bring Iselde down\./);
  });
  it('are none for a foe that has acted this round, its blow already struck', () => {
    const battle = fight(['rat']), acted = !(battle.state.order ?? []).includes('f0');
    expect(FoeIntents.lines(battle).length).toBe(acted ? 0 : 1);
  });
  // The runner (the cold players' client) tells them with the turn, and hands a press on back when the king's blow
  // could kill: the barrow-king against a warrior alone.
  it('are told by the runner with the turn, and stop a press on', async () => {
    const t = await Tiny.start(hall, { horizon: ['inhabitants'], party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
    const r = new Runner(t.session), offer = r.said().offer;
    const attack = RunnerOffer.flat([...offer.primary, ...offer.rest]).find(o => o.type === 'fight')!;
    const first = said(await r.ask(JSON.stringify({ act: attack.id })));
    const pressed = first.moment === 'fight' ? said(await r.ask(JSON.stringify({ act: RunnerFight.through }))) : first;
    expect(pressed.moment).toBe('fight');
    expect(pressed.scene.lines.join(' ')).toMatch(/Choose again\./);
    expect([...first.scene.lines, ...pressed.scene.lines].join(' ')).toMatch(/reaches for you|at you|over you/);
  });
});

// Five SRD rats at a five-HP warrior: their one-point bites can reach her hit points only if every blow lands. The
// chance they bring her down is long, so it is not said as a likelihood beside an offer that called them no match (cold
// round A1, OR-1851), and pressing on goes on through it (OR-12266).
describe('a killing blow said only where it is a chance worth weighing', () => {
  // Unarmoured, so that the rats can land a bite at all (in mail they cannot).
  const swarm = (hp = 5) => {
    const hero = new Content('w').character('warrior', 'w', 'fighters', 'human');
    hero.hp = hp;
    hero.equipment.armorAc = 0;
    // As quick as she was while her Dexterity of 15 was rounded up to +3 (OR-1396).
    hero.dexterity = 16;
    const rats = [0, 1, 2, 3, 4].map(i => new Content(`f${i}`).creature('rat', `f${i}`, 'goblins', 1));
    const battle = new Battle({ id: 'bout', combatants: [hero, ...rats], abilities: Content.abilities }, 'swarm');
    while (battle.state.actor !== 'w' && !battle.state.outcome) { battle.step(battle.chosen()); }
    // Every rat still to strike this round goes for her: she is all there is.
    expect((battle.state.order ?? []).filter(id => id !== 'w').length).toBeGreaterThan(1);
    return battle;
  };
  it('is not said of five rats at a five-HP warrior', () => {
    const battle = swarm(), w = battle.state.combatants.find(f => f.id === 'w')!;
    expect(PressOn.threat(battle).get('w')!.harm).toBeGreaterThanOrEqual(w.hp);
    const chance = Peril.chance(battle, w, Peril.aimed(battle, w));
    expect(chance).toBeGreaterThan(0);
    expect(chance).toBeLessThan(Peril.worth);
    expect(FoeIntents.lines(battle).join(' ')).not.toMatch(/could bring/);
    expect(PressOn.from(battle.view).halt(battle)).toBeUndefined();
  });
  it('is said of the same rats at a warrior of four', () => {
    const battle = swarm(4);
    expect(FoeIntents.lines(battle).join(' ')).toMatch(/could bring .+ down\./);
    expect(PressOn.from(battle.view).halt(battle)).toMatch(/could fall to .+\.$/);
  });
  // Four bats of one hit point each, two of the company before them in the order (OR-12806): told of as "no match for
  // you" and, straight under it, "You could fall to the blows coming", as if nobody would have struck a bat by then.
  it('is reckoned by who will still be up to strike it', () => {
    const chance = (order: string[]) => {
      const ours = ['w', 'v'].map(id => new Content(id).character('warrior', id, 'fighters', 'human'));
      ours[0]!.equipment.armorAc = 0; ours[0]!.hp = 6;
      const bats = [0, 1, 2, 3].map(i => new Content(`f${i}`).creature('bat', `f${i}`, 'goblins', 1));
      for (const b of bats) { b.hp = b.maxHp = 1; }
      const battle = new Battle({ id: 'bout', combatants: [...ours, ...bats], abilities: Content.abilities }, 'bats');
      const intents = Object.fromEntries(bats.map(b => [b.id, { actor: b.id, ability: 'melee', target: 'w' }]));
      const told = Object.create(battle, { view: { value: { ...battle.view, order, intents } } }) as Battle;
      return Peril.chance(told, ours[0]!, bats);
    };
    const last = ['w', 'v', 'f0', 'f1', 'f2', 'f3'], first = ['f0', 'f1', 'f2', 'f3', 'w', 'v'];
    expect(chance(first)).toBeGreaterThan(Peril.worth);
    expect(chance(last)).toBeGreaterThan(0);
    expect(chance(last)).toBeLessThan(chance(first) * 0.75);
  });
  it('is said of a bear at a mage', () => {
    const battle = bear(), w = battle.state.combatants.find(f => f.id === 'w')!;
    expect(Peril.chance(battle, w, Peril.aimed(battle, w))).toBeGreaterThanOrEqual(Peril.worth);
  });
});
