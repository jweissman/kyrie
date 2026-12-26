import { describe, expect, it } from 'bun:test';
import { CountryCache } from '../src/campaign/country-cache';
import { PendingPlacements } from '../src/campaign/pending-placements';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { PlayerView } from '../src/presentation/player-view';
import type { PlaySession } from '../src/session/play-session';
import { ScreenModel } from '../src/ui/screen-model';

// The PL-07 placements in a1 (the lead's decisions of 13 November,
// doc/architecture/mission-21/rules/placements.md (archived: docs-prune-2026-12-28)):
// no work's den holds a single of a kind that dens two or more; the vault under the first town is kept by the barrow
// ghoul alone, not Orsino's ghoul, and the ossuary's brood is Orsino's still; and the spiders of the old workings are
// told at the adit, before the gallery, to anyone with a light (in a quarry that has them).
describe('the first fights of a1, as placed', () => {
  const start = () => PlayTool.start(PlayTool.parse(['--world', 'a1', '--as', 'human/warrior/Wat'])).then(s => s.journey);
  it('places the barrow ghoul in the vault alone, Orsino\'s in the ossuary, and every den at least a pair', async () => {
    const j = await start(), creatures = j.campaign.readout.creatures;
    const of = (group: string) => creatures.filter(c => c.id.replace(/_person(_\d+)?$/, '') === `region__${group}`);
    expect(of('s1_u_keeper').map(c => [c.raceId, c.base.maxHp])).toEqual([['ghoul/barrow', 13]]);
    // As many as the company is one or more (a brood is two for a company, one for one alone), Orsino's each.
    expect(of('s1_u_dead').map(c => c.raceId)).toEqual(['ghoul']);
    const dens = [...new Set(creatures.map(c => c.id.replace(/_person(_\d+)?$/, '')).filter(id => id.endsWith('_denned')))];
    expect(dens.length).toBeGreaterThan(3);
    for (const den of dens) { expect([den, of(den.replace(/^region__/, '')).length >= 2]).toEqual([den, true]); }
  }, 120000);
  // In kahitude, whose quarry has the spiders (a1's has the she-bear since the pit's second cause).
  it('tells the spiders at the adit, before the gallery', async () => {
    const j = await PlayTool.start(PlayTool.parse(['--world', 'kahitude', '--as', 'human/warrior/Wat']))
      .then(s => s.journey);
    // The notice read first: a job is asked after only by one who has heard of it (OR-370).
    // Re-pinned on purpose: OR-8722's rename in the library's Common (Thornhaven is Brookwatch).
    for (const step of ['To the landing at Brookwatch', 'Read the notice', 'Into the Stormy Horn', 'Ask .* about the old quarry',
      'To the landing at Brookwatch', 'To the old quarry pit', '^Down to the quarry adit$', 'a candle: Light']) {
      await j.step(step);
    }
    expect(j.latest).toMatch(/Things hang in the web across the cutting ahead/);
  }, 120000);
});
// What a world holds back is made before a life's first page only where the company stands among it: a way offered to
// a place, its row and its mark, is told of the place alone (PendingPlacements.framed, OR-7850). In a1 the company
// begins on the road into its first town, one way off the green, where eight of the seventeen stories held back begin:
// all eight, and the raiders one of them names, had been made before the first page, for the town's plan to be set out
// round them. The one batch made after the page is all that waited on it, projected once (OR-9362, OR-9363).
describe('the first page of a life in a1', () => {
  // What the page and the terminal tell of the place: the words and rows, the ways, the town's plan.
  const told = (s: PlaySession) => {
    const said = new Runner(s).said(), { exits, plan, place, people, things } = ScreenModel.of(s.framed());
    return JSON.stringify({ said, rows: PlayerView.choices(s.campaign), exits, plan, place, people, things });
  };
  const countries = new CountryCache();
  const opened = async () => (await PlayTool.start({ ...PlayTool.parse(['--world', 'a1', '--as', 'human/warrior/Wren',
    '--frame']), countries })).journey.session;
  it('has none of the stories one way off made for it, and says what it says once they are', async () => {
    const s = await opened();
    const first = told(s), held = PendingPlacements.held(s.campaign).length;
    expect([held, PendingPlacements.neared(s.campaign)]).toEqual([17, []]);
    await s.soon();
    expect(PendingPlacements.neared(s.campaign).length).toBeGreaterThan(8);
    expect(told(s)).toBe(first);
    expect([await s.takeUp(), s.transcript.steps.length]).toEqual([false, 1]);
    // The same batch where a journey is set out on before the page has come to it, those held to their day with it: the
    // two had been two worlds (test/journey-receipt on kite, OR-9363).
    const other = await opened(), [to] = ScreenModel.of(other.framed()).exits;
    await other.command({ key: `travel:${to!.destination.id}` });
    expect(other.transcript.steps[0]).toEqual(s.transcript.steps[0]);
  }, 120000);
});
