import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { ScreenModel } from '../src/ui/screen-model';
import { ScreenViews } from '../src/presentation/screen-views';
import { GeneratedWorld } from './support/generated';
import { Played } from './support/played';

// The plan of a deep site's level knows the site has others: the levels the company has stood on, top to bottom, and
// which way each way off this level goes. From the shaft head down to the shaft's bottom, by the world's own way (the
// descent's record was played to it, and what the page offers on the way is each world's own draw: OR-11175).
describe('the plan of a level', () => {
  it('shows the levels the company has been on, and marks the way back up as up', async () => {
    const w = await WorldAssembler.assemble('wren', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const s = await PlaySession.start(w.path, 'wren', w.source);
    GeneratedWorld.put(s, 'w9_adit_shaft_head');
    await Played.leg(s, 'wait');
    await GeneratedWorld.travel(s, 'w9_haulage_shaft_bottom');
    await Played.leg(s, 'wait');
    const chart = ScreenViews.drawn(s.campaign, ScreenModel.build(s.campaign)).chart!;
    expect(chart.levels).toEqual([{ name: 'the adit level', here: false }, { name: 'the deep galleries', here: true }]);
    expect(chart.places.filter(p => p.external && p.rise === 'up').map(p => p.name)).toContain('the shaft head');
  }, 120000);
});
