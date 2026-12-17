import { describe, expect, it } from 'bun:test';
import { TwoExpeditions } from '../../support/two-expeditions';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The town leads out (the owner, 1 December:
// the reference town may give one grounded lead per adventure province, seen in town, asked of one person, only after
// the company's first return from the deep; data/generation/town/notice.kyrt's returnlead, RegionGates.leads). The
// reference life on s0 (TwoExpeditions): down under the stones and back, met at the board; then on the green a
// pedlar's cart of Lull cloth, half of it unravelled, which Finnan is asked about. She tells of the Lull, gives the
// company a map of the district, and its aim is the way in, which a gold-follower is led to, where the Lull is
// installed (Frontier.province): its way within the first town's own hex, a track off the old woods hidden until she
// tells of it (OR-8125), not its gate hexes off. Before the first return the green shows nothing of it. The trust
// contracts hold at every turn (MarkTruth, TrustCensus). Two lives, under a minute, CI's suite.
// OR-8722, 19 December: the first country's places named in Common, its names re-pinned on purpose (Oakhythe is
// Streamhold).
describe('World › The town leads out', () => {
  it('after the first return, a sign on the green is asked of one person, and its aim leads a life into the province',
    async () => {
      const w = await TwoExpeditions.start({ follow: true, census: true });
      await w.first(); await w.back('main');
      // The start stays empty: nothing of the province was seen in the town before the first return.
      expect(w.steps.filter(x => /handcart|Lull/.test(x.told.join(' '))).map(x => x.label)).toEqual([]);
      w.trip = 'lead';
      await w.to('green');
      expect(w.said()).toMatch(/A pedlar[’']s handcart stands on the landing at Streamhold/);
      await w.to('taproom');
      await w.act('^Ask Finnan about the unravelled cloth');
      const told = w.steps.at(-1)!.told.join(' ');
      expect(told).toMatch(/[‘']Lull cloth,[’'] says Finnan/);
      expect(w.holds('knows', 'party', 'region__gate_lull_beyond')).toBe(true);
      expect(w.s.aim).toBe('Take the north track from the old ride toward the Lull.');
      // A gold-follower: the one row in the aim's gold, else out of the talk; nothing chosen for its words.
      // Its way in is in the town's own hex (OR-8125): a track off the old woods, hidden until Finnan told of it.
      for (let i = 0; i < 12 && w.at() !== 'region__way_lull' && !w.wiped(); i++) {
        const gold = w.rows().find(x => x.aspects.includes('undertaking'));
        const leave = w.rows().find(x => /^Take your leave/.test(x.label));
        const next = gold ?? leave;
        if (!next) { throw new Error(`nothing leads on at ${w.at()}: ${w.rows().map(x => x.label).join(' | ')}`); }
        await w.say(next.id, next.label);
      }
      expect(w.at()).toBe('region__way_lull');
      expect(w.campaign.installed).toContain('plull');
      expect(w.breaches).toEqual([]);
      expect(w.path.breaches).toEqual([]);
    }, 600000);
  // Found without its lead too (OR-9520): a sign at the wild's place its track leaves, noticed by the watch against an
  // easy difficulty, after the first return, only for the way the town leads to now (the scene's prose). The first trip
  // by the same ride sees none of it.
  it('after the first return, the old ride shows one track, found without asking the lead, and it leads into the Lull',
    async () => {
      const w = await TwoExpeditions.start({ follow: true, census: true });
      await w.first();
      expect(w.holds('knows', 'party', 'region__way_lull_known')).toBe(false);
      await w.back('main');
      w.trip = 'sign';
      await w.to('green'); await w.to('wood_edge'); await w.to('wood_ride');
      const told = w.s.scene.prose.join(' '), found = /A track goes (north|east|south|west) from/;
      expect(told).toMatch(/A track goes north from the old ride, toward the Lull\./);
      // One at a time: the Lull's, the first the town leads to, and no other.
      expect(told.match(new RegExp(found, 'g'))?.length).toBe(1);
      expect(w.holds('knows', 'party', 'region__way_lull_known')).toBe(true);
      expect(w.holds('region__gate_lull_lead_led', 'party')).toBe(false);
      await w.say('exit:region__way_lull', 'To the way to the Lull');
      expect(w.at()).toBe('region__way_lull');
      expect(w.campaign.installed).toContain('plull');
      expect(w.breaches).toEqual([]);
    }, 600000);
});
