import { describe, expect, it } from 'bun:test';
import { Narration, type Tidied } from '../../src/presentation/narration';
import { LineMoments } from '../../src/presentation/line-moments';
import { CombatPresenter } from '../../src/presentation/combat-presenter';
import type { BattleState, CombatEvent } from '../../src/model';

// What a fight condensed says of a roll, and who gained experience, are the events' (OR-5203), never read out of the
// lines' words: a blow's, a check's and a save's dice are left out as the event says the line without them
// (CombatPresenter.undiced), experience gained is known from its event (CombatPresenter.experience), and several who
// each gain the same are said together by the names kept as they were said, never split back out of the words.
// The oracle: the readings by words these replaced, kept here alone, give the same words over thousands of events.
const state = { combatants: [{ id: 'w', name: 'Wenna', team: 'fighters' }, { id: 'r', name: 'the rat', team: 'goblins' },
  { id: 'h', name: 'Hild', team: 'fighters' }], turn: 0, actor: '', outcome: null } as unknown as BattleState;
// The deleted readings: a condensed line's dice cut out of its words, and experience known by its sentence.
const cut = (text: string): string => text.replace(/ \((?:d20 |rolled \d)[^)]*\)/, '');
const worded = (e: CombatEvent, text: string): boolean => {
  if (e.type !== 'gain' || e.amount === undefined || !/^experience(: [^.]+)?$/.test(e.detail)) { return false; }
  const who = state.combatants.find(f => f.id === e.target)?.name ?? e.target;
  return !!who && text === `${who} gains ${e.amount} experience${e.detail.slice('experience'.length)}.`;
};
class Draws {
  private seed = 7;
  int(n: number): number { this.seed = (this.seed * 1103515245 + 12345) % 2147483648; return this.seed % n; }
  pick<T>(xs: readonly T[]): T { return xs[this.int(xs.length)]!; }
  maybe<T>(x: T): T | undefined { return this.int(2) ? x : undefined; }
}
const who = ['w', 'r', 'h'] as const;
function rolled(d: Draws): CombatEvent {
  const base = { turn: 0, actor: d.pick(who), target: d.pick(who), success: !!d.int(2), rolled: d.int(30),
    difficulty: d.int(30) };
  switch (d.int(4)) {
    case 0: return { ...base, type: 'attack', die: 1 + d.int(20), need: d.int(25), toHit: 0, armorClass: 0,
      weapon: 'sword', critical: !!d.int(2), ...d.maybe({ evaded: true }) } as CombatEvent;
    case 1: return { ...base, type: 'resist', die: 1 + d.int(20), level: d.int(10) } as CombatEvent;
    case 2: return { ...base, type: 'check', skill: d.pick(['athletics', 'insight', 'mathematics']),
      die: d.maybe(1 + d.int(20)), stat: 'wisdom', modifier: d.int(5), ...d.maybe({ trained: 2 }),
      ...d.maybe({ unrolled: true, ...d.maybe({ proof: true }) }),
      ...d.maybe({ tool: 2, using: 'thieves_tools' }) } as CombatEvent;
    default: return { ...base, type: 'save', kind: d.maybe(d.pick(['wisdom', 'death', 'poison'])), stat: 'constitution',
      die: d.maybe(1 + d.int(20)), modifier: d.int(5), ...d.maybe({ level: 3 }), ...d.maybe({ bonus: 1 }),
      ...d.maybe({ immune: true }), ...d.maybe({ limit: true }) } as CombatEvent;
  }
}
function gain(d: Draws): CombatEvent {
  return { type: 'gain', turn: 0, actor: 'w', target: d.pick(who), amount: d.maybe(d.int(3)),
    detail: d.pick(['experience', 'experience: the fever, seen through', 'experience: the hound\'s bone', 'level 3',
      'the deeds of the held', 'Torch', 'experience: a.b']) } as CombatEvent;
}
const made = (e: CombatEvent, dice = true): Tidied & { kind: string } => {
  const text = CombatPresenter.format(e, state, dice);
  return { text, kind: 'fight', ...LineMoments.moment(e, state), ...Narration.gain(e, state) };
};
describe('narration typed from its events', () => {
  it('says a roll without its dice as its event does, the words the cut out of them gave, over 20,000 events', () => {
    const d = new Draws();
    for (let i = 0; i < 20000; i++) {
      const e = rolled(d), dice = !!d.int(2), text = CombatPresenter.format(e, state, dice);
      const line = made(e, dice);
      const bare = line.undiced && line.undiced.made === text ? line.undiced.to : text;
      expect(bare).toBe(cut(text));
    }
  });
  it('knows experience gained by its event, where its sentence had said so, over 5,000 events', () => {
    const d = new Draws();
    for (let i = 0; i < 5000; i++) {
      const e = gain(d);
      expect(!!Narration.gain(e, state).gained).toBe(worded(e, CombatPresenter.format(e, state)));
    }
  });
  // A fight's page condensed: the rolls it keeps (a check made as it was fallen on) said without their dice, a line no
  // event made kept in its words.
  it('condenses a fight\'s rolls by their events, and leaves a rule\'s words as they are', () => {
    const check = { type: 'check', turn: 0, actor: 'w', skill: 'athletics', rolled: 15, difficulty: 13, success: true,
      die: 12, stat: 'strength', modifier: 3 } as CombatEvent;
    const save = { type: 'save', turn: 0, actor: 'r', target: 'h', rolled: 9, difficulty: 13, success: false,
      die: 7, stat: 'dexterity', kind: 'breath weapon', modifier: 2 } as CombatEvent;
    const end = { type: 'end', turn: 0, outcome: 'fighters' } as unknown as CombatEvent;
    const rule = { text: 'The idol\'s eyes weigh you (d20 4 against the dark).', kind: 'event' };
    const lines = [{ ...made(check), kind: 'roll' }, { ...made(save), kind: 'roll' }, rule, ...Array.from({ length: 5 }, () => rule), made(end)];
    const told = Narration.tidied(lines, true).map(l => l.text);
    expect(told).toContain('Wenna makes the athletics check.');
    expect(told).toContain('Hild fails the breath weapon save.');
    expect(told).toContain(rule.text);
    expect(told.join(' ')).not.toContain('d20 12');
  });
  it('says several who each gain the same together by their names, never split out of the words', () => {
    const e = (target: string): CombatEvent => ({ type: 'gain', turn: 0, actor: target, target, amount: 10,
      detail: 'experience' }) as CombatEvent;
    const odd = { ...state, combatants: [...state.combatants, { id: 'b', name: 'Bran and Sons' }] } as BattleState;
    const line = (t: string): Tidied => ({ text: CombatPresenter.format(e(t), odd), ...Narration.gain(e(t), odd) });
    expect(Narration.tidy([line('b'), line('w'), line('r')]))
      .toEqual(['Bran and Sons, Wenna and the rat each gain 10 experience.']);
  });
  // A thing got said already by the act's own words, which name it as their author wrote them (names: the act's
  // Result's "{buyer} takes {ware}"), known by the thing (item), never by the who and the what matched in the act's
  // words (OR-5203); a line that only says the words, naming nothing, says nothing already.
  it('drops a thing got that the act\'s own words name, by the thing, not the words', () => {
    const got = { type: 'gain', turn: 0, actor: 'w', target: 'w', amount: 1, detail: 'a coil of rope', item: 'rope_1' } as
      unknown as CombatEvent;
    const line: Tidied & { kind: string } = { ...made(got), kind: 'event', item: 'rope_1' };
    expect(line.text).toBe('Wenna takes a coil of rope.');
    const paid = (names?: string[]) => ({ text: 'Holgar is paid, and Wenna takes a coil of rope.', kind: 'telling',
      ...names ? { names } : {} });
    expect(Narration.tidy([paid(['holgar', 'w', 'rope_1']), line])).toEqual([paid().text]);
    expect(Narration.tidy([paid(['holgar', 'w', 'rope_2']), line])).toEqual([paid().text, line.text]);
    expect(Narration.tidy([paid(), line])).toEqual([paid().text, line.text]);
  });
  // Hurt on the way in is told before the place, known by the line's damage event (harm), never by "takes N damage"
  // in its words; a line that says the words without the event harms no one (OR-5203's last of the narrator's).
  it('knows harm on the way in by its event, not its words', () => {
    const blade = { type: 'damage', turn: 0, actor: 'r', target: 'w', amount: 4, detail: 'slashing' } as unknown as CombatEvent;
    const made: Tidied = { text: CombatPresenter.format(blade, state), kind: 'event', ...LineMoments.moment(blade, state) };
    const [told] = Narration.tidied([made as Tidied & { kind: string }], false);
    expect(told).toMatchObject({ harm: true });
    expect(Narration.placeFirst(true, [told!])).toBe(false);
    const said: Tidied & { kind: string } = { text: 'Wenna takes 4 slashing damage, she says, every winter.', kind: 'speech' };
    expect(Narration.placeFirst(true, Narration.tidied([said], false))).toBe(true);
  });
  // A thing handed to someone (Items.transfer) had been told in the engine's shorthand, "Finnan: the bell from the
  // door.", under the act's own words for it; it is a sentence, and gives way to an act that names the thing.
  it('says a thing handed over in a sentence, and not again where the act has told it', () => {
    const e = { type: 'gain', turn: 0, actor: 'w', target: 'h', detail: 'the bell from the door',
      item: 'bell' } as CombatEvent;
    const text = CombatPresenter.format(e, state);
    const line = { text, item: 'bell', ...LineMoments.moment(e, state) } as Tidied;
    expect(text).toBe('Hild has the bell from the door now.');
    expect(CombatPresenter.format({ ...e, detail: 'Torch' } as CombatEvent, state)).toBe('Hild has a torch now.');
    expect(Narration.tidy([line])).toEqual([text]);
    expect(Narration.tidy([{ text: 'Hild rings it once.', names: ['bell'] } as Tidied, line]))
      .toEqual(['Hild rings it once.']);
  });
});
