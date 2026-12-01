import { afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ActionPresentation } from '../../src/presentation/action-presentation';
import { ChoiceWording } from '../../src/presentation/choice-wording';
import { PlayCensus } from '../../src/presentation/play-census';
import { PlayerView } from '../../src/presentation/player-view';

// The soft runtime prune (the owner, 30 November: "a soft scan at runtime that prunes the same"; doc/architecture/rca):
// where presenting one offer of the menu throws, that offer alone is dropped, the rest drawn, and the prune counted
// for the census and /health; one row had taken every row with it ("Ambiguous public command": the page could not be
// drawn at all). Under bun test it is strict, the throw the spec's to see, as it was.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place byre "the byre" is room at 1, 0 indoors.
  Passage door "the byre door" is door between yard and byre.
  Company party "You" of 1 at yard.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
const ids = (t: Tiny) => PlayerView.choices(t.campaign).map(c => c.choice.id);
describe('an offer whose presenting throws', () => {
  beforeEach(() => { PlayCensus.strict = false; });
  afterEach(() => { PlayCensus.strict = undefined; });
  it('is dropped alone when its wording throws, the rest drawn and the prune counted', async () => {
    const t = await Tiny.start(yard, { party, horizon: [] }), all = ids(t), pruned = PlayCensus.pruned;
    const word = ChoiceWording.word.bind(ChoiceWording);
    const spy = spyOn(ChoiceWording, 'word').mockImplementation((c, action, o) => {
      if (action.id.startsWith('go(')) { throw new TypeError('a wording that throws'); }
      return word(c, action, o);
    });
    try {
      t.journey.assert('at', 'party', 'yard');
      const now = ids(t);
      expect(now).toEqual(all.filter(id => !id.startsWith('go(')));
      expect(now.length).toBeGreaterThan(0);
      expect(PlayCensus.pruned).toBe(pruned + 1);
      expect(PlayCensus.last.at(-1)?.error).toContain('a wording that throws');
    } finally { spy.mockRestore(); }
  });
  it('is dropped alone when presenting it throws', async () => {
    const t = await Tiny.start(yard, { party, horizon: [] }), all = ids(t), pruned = PlayCensus.pruned;
    const present = ActionPresentation.present.bind(ActionPresentation);
    const spy = spyOn(ActionPresentation, 'present').mockImplementation((action, schemas) => {
      if (action.id.startsWith('wait_hour')) { throw new Error('a label that cannot be grounded'); }
      return present(action, schemas);
    });
    try {
      t.journey.assert('at', 'party', 'yard');
      expect(ids(t)).toEqual(all.filter(id => !id.startsWith('wait_hour')));
      expect(PlayCensus.pruned).toBe(pruned + 1);
    } finally { spy.mockRestore(); }
  });
  it('throws under a spec, where nothing is pruned', async () => {
    PlayCensus.strict = undefined;
    const t = await Tiny.start(yard, { party, horizon: [] });
    const spy = spyOn(ActionPresentation, 'present').mockImplementation(() => { throw new Error('strict'); });
    try {
      t.journey.assert('at', 'party', 'yard');
      expect(() => PlayerView.choices(t.campaign)).toThrow('strict');
    } finally { spy.mockRestore(); }
  });
});
