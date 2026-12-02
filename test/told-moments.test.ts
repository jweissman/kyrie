import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Moments } from '../web/reader/stage/moments';
import { LineMoments } from '../src/presentation/line-moments';
import { CombatPresenter } from '../src/ui/combat-presenter';
import type { BattleState, CombatEvent } from '../src/model';

// Moments the page sets apart from the run of what happened (Mission 16's brief: vary the rhythm and intensity for
// exceptional events). Something seen through ends a chapter; a level gained is a moment of the person who gains it,
// where the free play read it as one more line after a night's rest.
describe('a moment on the page', () => {
  // A level gained, as the engine records it and tells it (LineMoments.told: OR-5201, never read back from the words).
  const state = { combatants: [{ id: 'tamsin', name: 'Tamsin' }, { id: 'hild', name: 'Hild' }], turn: 0, actor: '',
    outcome: null } as unknown as BattleState;
  const level = (target: string, amount: number): CombatEvent => ({ type: 'gain', turn: 0, actor: target, target,
    detail: 'level 2', amount });
  const told = (...said: (string | CombatEvent)[]) => {
    // As the narrator gives them: each line with what the engine says it is (AR-05).
    const events = said.filter((x): x is CombatEvent => typeof x !== 'string');
    const moments = LineMoments.told(events, state, e => CombatPresenter.format(e, state));
    const lines = said.map((x, i) => ({ text: typeof x === 'string' ? x : moments[events.indexOf(x)]!.text,
      kind: 'event' as const, at: i }));
    const { plain, levels } = Moments.of(LineMoments.typed(lines, LineMoments.keyed(moments)));
    return { plain: plain.map(l => l.text),
      html: levels.length ? renderToStaticMarkup(createElement(Moments.Levelled, { levels })) : '' };
  };
  it('sets a level gained apart, with what it gave and the development it brings', () => {
    const { plain, html } = told('You sleep the night through at the Drowned Ox.', level('tamsin', 7));
    expect(plain).toEqual(['You sleep the night through at the Drowned Ox.']);
    expect(html).toContain('data-id="levelled"');
    expect(html).toContain('A level gained');
    expect(html).toContain('Tamsin, level 2');
    expect(html).toContain('7 more hit points, and a development to spend on Tamsin’s page.');
  });
  // The words no longer decide (OR-5201): a line worded as a level that the engine did not record is a plain line.
  it('takes no level from a line\'s words alone', () => {
    expect(told('Tamsin reaches level 2 (+7 HP).').plain).toEqual(['Tamsin reaches level 2 (+7 HP).']);
  });
  it('sets several gained at once as one moment', () => {
    const { plain, html } = told(level('tamsin', 7), level('hild', 5));
    expect(plain).toEqual([]);
    expect(html).toContain('Levels gained');
    expect(html).toContain('Tamsin, level 2; Hild, level 2');
  });
});
