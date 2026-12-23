import { describe, expect, it } from 'bun:test';
import { Battle } from '../../../src/arena';
import { Content } from '../../../src/content';
import { Tactics } from '../../../src/tactics';
import { CombatModel } from '../../../src/ui/combat-model';
import { ChoiceList } from '../../../src/presentation/choice-list';
import { FightTurn } from '../../../src/fight-turn';
import type { CombatEvent, Fighter } from '../../../src/model';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › A fight blows cannot win has a turn in it
// (cold round D4, 28 November: OR-1858). Three banshees resisting every weapon the company had were some sixteen
// rounds of misses and blunted blows, honestly reckoned beforehand ("your weapons barely bite them") and with no turn
// in the fight itself. On a fragment of the rules, no world: after three rounds of blows mostly shrugged off, the
// fight says so and offers its way out beside the blow; against foes the same blows bite, it does not.
const warrior = (id = 'w') => new Content(id).character('warrior', id, 'fighters', 'human');
const band = (kind: string, n: number): Fighter[] => Array.from({ length: n }, (_, i) => new Content(`${kind}${i}`)
  .creature(kind, `${kind}${i}`, 'goblins', 1));
// Two warriors hard to kill, fought by the company's own tactics until it is the first's turn in the fourth round
// (three rounds of blows behind it), or the fight ends.
const third = (kind: string, seed: string, hp = 300) => {
  const company = [warrior(), warrior('r')];
  for (const w of company) { w.hp = w.maxHp = hp; }
  const b = new Battle({ id: kind, combatants: [...company, ...band(kind, 3)], abilities: Content.abilities }, seed);
  const round = () => b.events.filter(e => e.type === 'initiative').length;
  for (let i = 0; i < 400 && !b.state.outcome && !(round() >= 4 && b.state.actor === 'w'); i++) {
    b.step(Tactics.choose(b.view, b.plain(b.legalCommands())));
  }
  return b;
};
const dire = (danger?: string) => ['hard', 'grave', 'deadly'].includes(danger ?? '');
const seeds = Array.from({ length: 16 }, (_, i) => `turn${i}`);

describe('Conflict › A fight blows cannot win has a turn in it', () => {
  it('says after three rounds that the blows barely bite the banshees, and offers the way out beside the blow', () => {
    // The property: where blows have landed and been mostly shrugged off for three rounds, the fight says so. Where
    // the blows have told after all (two of the three down in three rounds), it is no grind; and where they mostly
    // missed against the odds (no more than one landed), that is ill luck, not the foe (FightTurn.told), and neither is
    // said. Read over sixteen seeds, most of them such a grind (eight had been read until a fight's draws were keyed by
    // who draws them, OR-6302, and one of them had become ill luck).
    const strong = (b: Battle) => { const foes = b.state.combatants.filter(f => f.team !== 'fighters');
      return foes.reduce((t, f) => t + f.hp, 0) * 2 > foes.reduce((t, f) => t + f.maxHp, 0); };
    const landed = (b: Battle) => b.events.filter(e => e.type === 'damage' && (e.actor === 'w' || e.actor === 'r')
      && e.target.startsWith('banshee')).length;
    const turned = seeds.map(s => third('banshee', s)).filter(b => !b.state.outcome && strong(b) && landed(b) >= 2);
    expect(turned.length).toBeGreaterThanOrEqual(seeds.length / 2);
    for (const b of turned) {
      const screen = CombatModel.build(b);
      // That it could fall back, only where the fight's own standing is hard or worse (OR-3302, below).
      expect(screen.grind).toBe(`Your blows barely bite them, and they keep most of their strength${
        dire(screen.danger) ? ': you could fall back.' : '.'}`);
      const away = ChoiceList.combat(screen).find(s => s.id === 'away');
      expect(away?.choices.map(c => c.id)).toEqual(['ability:flee']);
      expect(away?.choices[0]?.about).toContain(screen.grind);
    }
  });
  // The same fight by a company that will outlast it and by one that will not: "You should beat them, though not
  // unhurt" had stood in the head over a turn that said to go (OR-3302).
  it('says the company could fall back only where the fight\'s standing is hard or worse', () => {
    const read = (hp: number) => seeds.slice(0, 5).map(s => third('banshee', s, hp)).filter(b => !b.state.outcome)
      .map(b => CombatModel.build(b)).filter(s => s.grind);
    const [easy, hard] = [read(300), read(20)];
    for (const s of [...easy, ...hard]) { expect([s.danger, s.grind!.includes('fall back')]).toEqual([s.danger, dire(s.danger)]); }
    expect([easy.some(s => !dire(s.danger)), hard.some(s => dire(s.danger))]).toEqual([true, true]);
  });
  it('counts a blow missed where it was likelier to miss as one that does not bite (OR-1971: cold round F6)', () => {
    const w = warrior(), foes = band('zombie', 2), [z] = foes;
    const round = (turn: number): CombatEvent => ({ type: 'initiative', turn, order: [] });
    // Thrown against a need of 14 (seven in twenty to land), or of 6 (three in four).
    const swing = (turn: number, success: boolean, need = 14): CombatEvent => ({ type: 'attack', turn, actor: w.id,
      target: z!.id, die: success ? 15 : 3, need, toHit: 0, armorClass: 10, weapon: 'battleaxe', success, critical: false });
    const bite = (turn: number): CombatEvent => ({ type: 'damage', turn, actor: w.id, target: z!.id, rolled: 1, amount: 1,
      hp: z!.hp, modifiers: { bonus: 0, resistance: 0, reduction: 0 } });
    const rounds = [round(0), round(1), round(2)];
    expect(FightTurn.grind([...rounds, swing(0, false), swing(1, false), swing(1, false), swing(2, true), bite(2)],
      [w, ...foes]))
      .toBe('Your blows barely bite them, and they keep most of their strength.');
    expect(FightTurn.grind([...rounds, swing(0, true), bite(0), swing(1, false), swing(1, true), bite(1),
      swing(2, true), bite(2)], [w, ...foes])).toBeUndefined();
    // None landed yet: it says that, never that they barely bite (cold run careful-reader-v3-8, #73-#81: OR-10880).
    expect(FightTurn.grind([...rounds, swing(0, false), swing(1, false), swing(1, false), swing(2, false)],
      [w, ...foes]))
      .toBe('You have yet to land a blow on them.');
    // Misses against the odds are ill luck, not the foe: not counted.
    expect(FightTurn.grind([...rounds, swing(0, false, 6), swing(1, false, 6), swing(1, false, 6), swing(2, false, 6),
      swing(2, true, 6), bite(2)], [w, ...foes])).toBeUndefined();
  });
  // Captain Morrow at the mill (careful-reader-v3-3, P65: OR-10127): two blows landed whole and three missed beside
  // them had read "Your blows barely bite it" under the reckoning that the company should beat him. Blows landed whole
  // bite; and one of a people is named, never "it".
  it('says nothing where two blows landed whole, and names one of a people', () => {
    const w = warrior(), morrow = warrior('m'), round = (turn: number): CombatEvent => ({ type: 'initiative', turn,
      order: [] });
    morrow.team = 'goblins';
    const swing = (turn: number, success: boolean): CombatEvent => ({ type: 'attack', turn, actor: w.id,
      target: morrow.id, die: success ? 15 : 3, need: 14, toHit: 0, armorClass: 10, weapon: 'shortbow', success,
      critical: false });
    const bite = (turn: number, resistance = 0): CombatEvent => ({ type: 'damage', turn, actor: w.id, target: morrow.id,
      rolled: 7, amount: 7, hp: morrow.hp, modifiers: { bonus: 0, resistance, reduction: 0 } });
    const rounds = [round(0), round(1), round(2)];
    expect(FightTurn.grind([...rounds, swing(0, true), bite(0), swing(1, false), swing(1, true), bite(1),
      swing(2, false), swing(2, false)], [w, morrow])).toBeUndefined();
    expect(FightTurn.grind([...rounds, swing(0, true), bite(0, 0.5), swing(1, true), bite(1, 0.5), swing(2, false)],
      [w, morrow])).toBe(`Your blows barely bite ${morrow.name}.`);
  });
  it('says nothing of it where the blows bite (zombies), nor before the third round', () => {
    for (const s of seeds) {
      const b = third('zombie', s);
      expect(FightTurn.grind(b.events, b.state.combatants)).toBeUndefined();
    }
    const early = new Battle({ id: 'b', combatants: [warrior(), ...band('banshee', 3)], abilities: Content.abilities },
      'early');
    expect(FightTurn.grind(early.events, early.state.combatants)).toBeUndefined();
  });
});
