import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CombatPresenter } from '../src/ui/combat-presenter';
import type { BattleState, CombatEvent } from '../src/model';
import type { ExchangeLine } from '../src/presentation/narrator';
import { LineMoments } from '../src/presentation/line-moments';
import { Told } from '../web/reader/stage/told';

// The die on the table: a roll made outside a fight is what the engine made it, said as it tells it
// (LineMoments.thrown, from the event: AR-05 and OR-5201, the page reads ExchangeLine.roll and the engine never reads
// its own words back),
// and drawn as the twenty faces of the die, those that would have done it lit, and where it came down.
describe('a roll made outside a fight', () => {
  const state = { combatants: [], turn: 0, actor: '', outcome: null } as BattleState;
  const checked = (e: Partial<Extract<CombatEvent, { type: 'check' }>>): CombatEvent => ({ type: 'check', turn: 0,
    actor: 'Wren', skill: 'perception', rolled: 0, difficulty: 13, success: false, ...e });
  const saved = (e: Partial<Extract<CombatEvent, { type: 'save' }>>): CombatEvent => ({ type: 'save', turn: 0,
    actor: '', target: 'Hild', rolled: 0, difficulty: 14, success: false, ...e });
  // Each as its line, and as the roll it was.
  const check = (e: Partial<Extract<CombatEvent, { type: 'check' }>>) => CombatPresenter.format(checked(e), state);
  const save = (e: Partial<Extract<CombatEvent, { type: 'save' }>>) => CombatPresenter.format(saved(e), state);
  const rolled = (e: CombatEvent) => LineMoments.thrown(e, state);
  it('reads a check made and one failed: who, what, the die, and the least face that would have done it', () => {
    const madeAt = { die: 14, stat: 'wisdom', modifier: 2, trained: 3, rolled: 19, success: true }, made = check(madeAt);
    expect(made).toBe('Wren makes the perception check (d20 14 + wisdom 2 + perception 3 = 19 against 13).');
    expect(rolled(checked(madeAt))).toEqual({ who: 'Wren', what: 'perception', kind: 'check', die: 14, need: 8, made: true });
    expect(rolled(checked({ skill: 'lockwork', die: 5, stat: 'dexterity', modifier: 1, rolled: 6, difficulty: 16 }))).toEqual({ who: 'Wren', what: 'lockwork', kind: 'check', die: 5, need: 15, made: false });
  });
  it('reads a modifier below nothing, and a skill of more than one word', () => {
    expect(rolled(checked({ skill: 'sleight_of_hand', die: 12, stat: 'wisdom', modifier: -1, rolled: 11, success: false }))).toMatchObject({ what: 'sleight of hand', die: 12, need: 14, made: false });
  });
  it('reads what needs no luck and what no luck could do, unrolled', () => {
    const sureAt = { unrolled: true, rolled: 15, success: true, stat: 'wisdom', modifier: 5, trained: 9 };
    expect(check(sureAt)).toBe('Wren needs no luck for it (perception: at worst 15 against 13).');
    expect(rolled(checked(sureAt))).toEqual({ who: 'Wren', what: 'perception', kind: 'check', need: 1, made: true, sure: true });
    expect(rolled(checked({ unrolled: true, rolled: 12, difficulty: 19, stat: 'wisdom', modifier: -8 }))).toEqual({ who: 'Wren', what: 'perception', kind: 'check', need: 21, made: false,
      sure: false });
  });
  it('reads a save passed and one failed, and leaves one with no die as it was told', () => {
    const passedAt = { kind: 'reflex', die: 11, stat: 'dexterity', modifier: 2, level: 1, rolled: 14, success: true };
    expect(save(passedAt)).toBe('Hild passes the reflex save (d20 11 + dexterity 2 + level 1 = 14 against 14).');
    expect(rolled(saved(passedAt))).toEqual({ who: 'Hild', what: 'reflex', kind: 'save', die: 11, need: 11, made: true });
    expect(rolled(saved({ kind: 'reflex', die: 3, stat: 'dexterity', modifier: 0, bonus: 1, rolled: 4, limit: true }))).toMatchObject({ kind: 'save', die: 3, need: 13, made: false });
    expect(rolled(saved({ kind: 'poison', rolled: 9 }))).toBeUndefined();
    expect(rolled(checked({ actor: '' }))).toBeUndefined();
  });
  it('needs a face of 2 to 20 whenever the die was rolled', () => {
    for (const [modifier, difficulty] of [[-5, 10], [5, 19], [0, 13], [9, 10], [-9, 19]] as const) {
      for (const die of [1, 10, 20]) {
        const t = rolled(checked({ die, stat: 'wisdom', modifier, rolled: die + modifier, difficulty }))!;
        expect(t.need).toBeGreaterThanOrEqual(2);
        expect(t.need).toBeLessThanOrEqual(20);
      }
    }
  });
  // Looked at: the dice are behind a deliberate look (BP-03), and here the look is made.
  // Told with the act's rolls as the engine made them (ActionFeedback.thrown).
  const html = (lines: ExchangeLine[], events: CombatEvent[] = []) => renderToStaticMarkup(createElement(Told.Happened,
    { exchange: { lines: LineMoments.typed(lines, LineMoments.keyed(LineMoments.told(events, state,
      e => CombatPresenter.format(e, state)))), notes: [], tone: 'act' },
      looked: true }));
  it('is drawn as the twenty faces, those that would do it lit, and the die where it came down', () => {
    const at = checked({ die: 14, stat: 'wisdom', modifier: 2, trained: 3, rolled: 19, success: true });
    const out = html([{ text: 'You look closely at the grate.', kind: 'event' },
      { text: CombatPresenter.format(at, state), kind: 'roll' }], [at]);
    expect(out).toContain('<p class="event">You look closely at the grate.</p>');
    expect(out).toContain('class="roll throw made"');
    expect(out.match(/<i( class="lit")?><\/i>/g)).toHaveLength(20);
    expect(out.match(/<i class="lit"><\/i>/g)).toHaveLength(13);
    expect(out).toContain('style="left:67.5%"');
    expect(out).toContain('Wren · perception');
    expect(out).toContain('14 on the die, needing 8');
  });
  it('draws what needs no luck all lit, with no die, and a failure in ember', () => {
    const one = (e: CombatEvent) => html([{ text: CombatPresenter.format(e, state), kind: 'roll' }], [e]);
    const sure = one(checked({ unrolled: true, rolled: 15, success: true }));
    expect(sure).toContain('class="roll throw sure"');
    expect(sure.match(/<i class="lit"><\/i>/g)).toHaveLength(20);
    expect(sure).not.toContain('class="die"');
    const beyond = one(checked({ unrolled: true, rolled: 12, difficulty: 19 }));
    expect(beyond).toContain('class="roll throw beyond"');
    expect(beyond).not.toContain('class="lit"');
    expect(one(checked({ die: 5, rolled: 6, difficulty: 16, stat: 'wisdom', modifier: 1 })))
      .toContain('class="roll throw missed"');
  });
  it('tells a roll with no die, and every other line, as it always did', () => {
    const plain = saved({ kind: 'poison', rolled: 9 });
    expect(html([{ text: CombatPresenter.format(plain, state), kind: 'roll' }], [plain]))
      .toContain(`<p class="roll">${CombatPresenter.format(plain, state)}</p>`);
    const told = html([{ text: 'Wren makes the perception check (d20 14 + wisdom 2 = 16 against 13).', kind: 'event' }]);
    expect(told).not.toContain('throw');
  });
  // The words no longer decide (OR-5201): a line worded otherwise is still the roll the engine made, and one worded
  // as a roll that the engine did not make is no roll.
  it('knows a roll by what the engine made, however it is worded', () => {
    const at = checked({ die: 14, stat: 'wisdom', modifier: 2, rolled: 16, success: true });
    const reworded = LineMoments.typed([{ text: 'Wren looks hard, and sees it.', kind: 'roll' as const }],
      new Map([['Wren looks hard, and sees it.', { roll: rolled(at)! }]]));
    expect(reworded[0]!.roll).toMatchObject({ who: 'Wren', die: 14, need: 11, made: true });
    expect(LineMoments.typed([{ text: CombatPresenter.format(at, state), kind: 'roll' as const }])[0]!.roll)
      .toBeUndefined();
  });
});
