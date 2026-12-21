import { describe, expect, it, spyOn } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Tiny } from '../support/tiny';
import { PlayerRevision } from '../../src/presentation/player-revision';
import { Played } from '../support/played';

// One offer for each revision of a campaign (OR-7964; asks/2026-12-07-maturity-path.md (archived:
// docs-decisions-2026-12-28), Slice 3): what is on offer is worked out once for a revision (CampaignReading, read
// through PlayerRevision and PlayerFrame), and every row and mark the frame draws derives from that one collection. The
// screen's marks had asked the campaign again for each person shown; now the page's whole frame asks it once, and
// presentation never asks it for itself.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Person ama "Ama" at yard { Role "a carter". Peaceable. }
  Person bo "Bo" at yard { Role "a smith". Peaceable. }
  Person cy "Cy" at yard { Role "a girl with geese". Peaceable. }
  Topic ama_road with ama "Ask Ama about the road" when true { Says "'Muddy,' says Ama.". }
  Topic bo_iron with bo "Ask Bo about the iron" when true { Says "'Dear,' says Bo.". }
  Goal false.`;
const party = [{ name: 'Hild', raceId: 'human', classId: 'warrior' }];
describe('one offer for each revision of a campaign (OR-7964)', () => {
  it('is asked of the campaign once as the page draws a frame, the people\'s marks read from it', async () => {
    const t = await Tiny.start(yard, { party, horizon: [] });
    // A wait: a new world, so a new revision, whose frame is not yet drawn.
    await Played.perform(t.session, 'wait(party)');
    const asked = spyOn(t.campaign, 'offered');
    try {
      t.look();
      expect(asked).toHaveBeenCalledTimes(1);
    } finally { asked.mockRestore(); }
    const asks = t.screen.people.filter(p => p.asked).map(p => p.name).sort();
    expect(asks).toEqual(['Ama, a carter', 'Bo, a smith']);
    // The frame drawn of the revision kept is the frame drawn whole, every reading worked out afresh.
    const kept = t.screen;
    PlayerRevision.keeping = false;
    try { expect(t.look().screen).toEqual(kept); } finally { PlayerRevision.keeping = true; }
  });
  it('is never asked by presentation itself: the screen and its readings read the revision\'s', () => {
    const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory()
      ? files(join(dir, d.name)) : d.name.endsWith('.ts') ? [join(dir, d.name)] : []);
    const asking = ['src/presentation', 'src/ui'].flatMap(files).filter(f => f !== 'src/presentation/campaign-reading.ts')
      .filter(f => /\bcampaign\.offered\(\)/.test(readFileSync(f, 'utf8')));
    expect(asking).toEqual([]);
  });
});
