import { describe, expect, it } from 'bun:test';
import { Laboratory } from '../../scripts/laboratory';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { RunnerWalk } from '../../src/cli/runner-walk';
import { RunnerExperience } from '../../src/cli/runner-experience';

// Continuity of intention (the experience pins' family 3; EX-04): a walker that goes down into what its aim is about
// tells the ways not yet taken from the way back, each by its bearing (EX-02: frontier, retreat, return, typed for all
// clients), follows the investigation, meets what bars or answers it, and sees an aim through; never a retreat drawn as
// worth a look. Over the generated tier, inside the aim's site the unexplored ways had been one way among the way back
// out and a wait (EX-01's repeated rooms).
// The walk, once (its turns read by each spec below).
const walked = (async () => {
  const { journey } = await PlayTool.start(PlayTool.parse([Laboratory.file, '--as', 'human/thief/Haze']));
  // The notice read is a lead; the rats are an aim once Mik is asked (HP-01), and the walk goes straight at it.
  for (const step of ['Read the notice', 'To Mik\'s salt-house', 'Ask Mik about the rats']) { await journey.step(step); }
  return RunnerWalk.run(new Runner(journey.session), 'straight', 30, 1);
})();
describe('the laboratory walked straight at its aim', () => {
  it('tells the frontier from the retreat underground, and sees an aim through', async () => {
    const walk = await walked;
    const ways = walk.turns.map(t => [...t.offer.primary, ...t.offer.rest].filter(o => o.bearing));
    expect(ways.some(w => w.some(o => o.bearing === 'frontier') && w.some(o => o.bearing === 'retreat'))).toBe(true);
    expect(RunnerExperience.of(walk).resolved).toBeGreaterThanOrEqual(1);
  });
  // Never a retreat drawn as worth a look. On the dice keyed by who draws them (OR-6302) the walk comes up from the
  // centipede's nest onto its shelf, and the way back down into the nest is drawn as the retreat (the way it came) and
  // worth a look at once (OR-6308: the way back from a danger's room is the danger, not the way out). Holds since the
  // danger round of 5 December, the beasts striking at the SRD's rate, because the walk no longer comes up that way:
  // OR-6308 itself is not mended, and a walk that meets it again fails here.
  it('never draws a retreat as worth a look', async () => {
    const walk = await walked;
    const ways = walk.turns.map(t => [...t.offer.primary, ...t.offer.rest].filter(o => o.bearing));
    expect(ways.flat().filter(o => o.bearing === 'retreat' && o.aspects.includes('exploration'))).toEqual([]);
  });
});
