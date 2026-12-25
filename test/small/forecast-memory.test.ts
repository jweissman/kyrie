import { beforeEach, describe, expect, it } from 'bun:test';
import { DangerSense } from '../../src/presentation/danger-sense';
import type { CampaignView } from '../../src/campaign-view';
import type { ItemCatalog } from '../../src/item-catalog';

// What a game last said of a band is the game's, not its rules' (OR-10551): a story installed in play makes the
// catalog anew, and the forecasts made by the old rules go, but the danger last told stands to be told why it changed.
const sense = DangerSense as unknown as { scopes: { within(c: CampaignView): void };
  scope: { causes: Map<string, unknown>; foreseen: Map<string, unknown> } };
const game = (seed: string, catalog: object) => ({ module: { id: 'campaign' }, readout: { seed },
  catalog: catalog as ItemCatalog }) as unknown as CampaignView;
describe('what a game last said of a band', () => {
  beforeEach(() => { DangerSense.forget(); });
  const remembered = (then: CampaignView): [boolean, boolean] => {
    sense.scopes.within(game('s0', first));
    sense.scope.causes.set('g:attack', {}); sense.scope.foreseen.set('x', {});
    sense.scopes.within(then);
    return [sense.scope.causes.has('g:attack'), sense.scope.foreseen.has('x')];
  };
  const first = {};
  it('stands as its rules are made anew, its forecasts let go', () => {
    expect(remembered(game('s0', first))).toEqual([true, true]);
    expect(remembered(game('s0', {}))).toEqual([true, false]);
  });
  it('is never another life\'s', () => { expect(remembered(game('s1', first))).toEqual([false, false]); });
});
