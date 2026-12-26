import { PresenterNode } from '../../src/presentation/presenter-graph';
import { CompanyBed } from '../../src/presentation/company-bed';
import { describe, expect, it, spyOn } from 'bun:test';
import { WayPast } from '../../src/presentation/way-past';
import { CompanyLodging } from '../../src/presentation/company-lodging';
import { Tiny } from '../support/tiny';

// The way out of a site walked through goes toward the town, and never against the way on to the unseen (OR-8094; the
// owner, 9 December: gold paths that "go in circles or else just peter out"). On seed owner10 a commoner ranger,
// the gold followed from the oubliette, stopped after 142 moves at the stair under the fallen stones with nothing led
// and nothing said: the root cellar of the glasshouse in the old woods, a room of the woods' site within the town, had
// stood for the town itself, and from the root cellar the way out of the woods was the nearest place outside them, the
// seam down to the stair; at the stair every way had gone round. A place of a site is not the town (AimContinuity
// .townly); the way out of a site goes toward the town where the way there is known, else to the nearest place outside
// it (Glance.outward); and where a way on toward the unseen leads from a site's room, no way back out leads beside it.
// Holm: the green; the old woods within it, their edge, the fallen stones and a root cellar; under the stones a stair,
// and below the stair a working, a short seam from the cellar down to the stair.
const holm = (deep: boolean) => `
  Place town "Holm" is settlement.
  Place green "the green" is room within town outdoors.
  Place woods "the old woods" is site within town.
  Place edge "the edge of the woods" is room within woods outdoors.
  Place stones "the fallen stones" is room within woods outdoors.
  Place cellar "the root cellar" is room within woods indoors.
  Place stair "the stair under the stones" is room within town underground 1 down.
  Passage woodpath "the path into the woods" is path between green and edge taking 20 minutes.
  Passage ride "the ride" is path between edge and stones taking 10 minutes.
  Passage barley "the line of flattened barley" is path between edge and cellar taking 10 minutes.
  Passage slot "the dark slot between the stones" is stair between stones and stair taking 2 minutes.
  Passage seam "the seam in the cellar floor" is stair between cellar and stair taking 2 minutes.
  ${deep ? `Place working "the deep working" is room within town underground 2 down.
  Passage adit "the adit" is path between stair and working.` : ''}
  Company party "You" of 1 at green.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human' as const, classId: 'ranger' as const }];
// Walked as the company walked it: into the woods, the stones, down to the stair and up the seam to the cellar; or to
// the cellar first, down the seam and up the slot to the stones, the working below the stair not gone into.
const walked = async (deep: boolean, beforeLast?: () => void) => {
  const t = await Tiny.start(holm(deep), { party, horizon: ['conflict'] });
  const steps = deep ? ['go(t__woodpath,t__edge)', 'go(t__barley,t__cellar)', 'go(t__seam,t__stair)', 'go(t__slot,t__stones)']
    : ['go(t__woodpath,t__edge)', 'go(t__ride,t__stones)', 'go(t__slot,t__stair)', 'go(t__seam,t__cellar)'];
  for (const step of steps) { if (step === steps.at(-1)) { beforeLast?.(); } await t.perform(step); }
  return t;
};
const led = (t: Tiny) => t.glance.acts.map(a => `${a.why} ${a.label}`);
describe('the way out of a site walked through', () => {
  it('remembers a posted lead only after seeing its sign, independent of the post’s name', async () => {
    const t = await Tiny.start(`
      Place town "Holm" is settlement.
      Place green "the green" is room within town outdoors.
      Place jetty "the jetty" is room within town outdoors.
      Passage lane "the lane" is path between green and jetty.
      Thing old_u_notice_post "an old marker" at green { }
      Thing rail "a slate" at jetty { }
      Person nell "Nell" at jetty { Role "a fisher". }
      Entity tide: fact "A net has washed up at the mouth.".
      Observe slate near rail of rail as sign when not knows(party, tide) "A wet notice.".
      Initially Assert askedOf(tide, nell).
      Company party "You" of 1 at green.
      Goal false.`, { party, horizon: ['conflict', 'discovery', 'probing'] });
    const { oracle } = PresenterNode;
    try {
      PresenterNode.oracle = true;
      expect(CompanyBed.home(t.campaign, undefined, false)).toBeUndefined();
      await t.perform('go(t__lane,t__jetty)');
      expect(CompanyBed.home(t.campaign, undefined, false)).toBe('t__town');
      await t.perform('go(t__lane,t__green)');
      expect(CompanyBed.home(t.campaign, undefined, false)).toBe('t__town');
    } finally { PresenterNode.oracle = oracle; }
  });
  it('gives way at the fallen stones to the way on toward the working unseen below the stair', async () => {
    const home = spyOn(WayPast, 'townward'), bed = spyOn(CompanyLodging, 'rest');
    try {
      const t = await walked(true, () => { home.mockClear(); bed.mockClear(); });
      expect(led(t)[0]).toMatch(/^leads Down to the stair/);
      expect(led(t).some(x => x.startsWith('out '))).toBe(false);
      expect(home).not.toHaveBeenCalled();
      expect(bed).not.toHaveBeenCalled();
    } finally { home.mockRestore(); bed.mockRestore(); }
  });
  it('goes toward the town from the root cellar, not down the seam to the stair', async () => {
    const t = await walked(false);
    expect(led(t)[0]).toBe('out To the edge of the woods');
    expect(led(t).some(x => /stair/.test(x))).toBe(false);
  });
  // At the buried portal below Swallet the page's one lead was to dig, with nothing to dig with, and the open way back
  // past the scree was not led by at all: s7's mage and thief had nowhere to go on to (OR-11720).
  it('leads by the way itself, not by an act on what lies in it that the company has no tool for', async () => {
    const t = await Tiny.start(`
      Place town "Holm" is settlement.
      Place green "the green" is room within town outdoors.
      Place end "the road's end" is room outdoors.
      Place portal "the buried portal" is room outdoors.
      Passage road "the road" is path between green and end taking 20 minutes.
      Passage slope "the slope" is path between end and portal taking 20 minutes.
      Thing scree "the scree against the portal" on slope {
        State fallen "Scree lies against the arch.". State dug "The scree has been shovelled aside.".
        Change dig "Dig the portal out" from fallen to dug needing shovel. }
      Company party "You" of 1 at green.
      Goal false.`, { party, horizon: ['conflict', 'probing', 'belongings'] });
    for (const step of ['go(t__road,t__end)', 'go(t__slope,t__portal)']) { await t.perform(step); }
    expect(led(t)).toEqual(["out To the road's end"]);
  });
});
