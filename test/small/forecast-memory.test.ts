import { describe, expect, it } from 'bun:test';
import { ForecastScopes } from '../../src/presentation/forecast-scope';

// What a game last said of a band is the game's, not its rules' (OR-10551): a story installed in play makes the
// catalog anew, and the forecasts made by the old rules go, but the danger last told stands to be told why it changed.
describe('what a game last said of a band', () => {
  const remembered = (game: string, rules: number): [boolean, boolean] => {
    const scopes = new ForecastScopes();
    scopes.within('s0', 1);
    scopes.now.causes.set('g:attack', {} as never); scopes.now.foreseen.set('x', {} as never);
    scopes.within(game, rules);
    return [scopes.now.causes.has('g:attack'), scopes.now.foreseen.has('x')];
  };
  it('stands as its rules are made anew, its forecasts let go', () => {
    expect(remembered('s0', 1)).toEqual([true, true]);
    expect(remembered('s0', 2)).toEqual([true, false]);
  });
  it('is never another life\'s', () => { expect(remembered('s1', 1)).toEqual([false, false]); });
});
