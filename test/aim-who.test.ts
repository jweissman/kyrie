import { describe, expect, it } from 'bun:test';
import { AutoplayRun } from '../src/autoplay/run';
import { ScreenModel } from '../src/ui/screen-model';
import { Played } from './support/played';
import { Called } from './support/called';

// An aim whose place the map cannot show says who it names, who might know where (the product-design review's PD-12:
// following an aim whose place was not known, the map gave no direction and said nothing of who might know).
describe('an aim not yet on the map', () => {
  it('names whom to ask: the notice on the green at Lowmouth sends the company to the priest', async () => {
    const s = await AutoplayRun.start({ seed: 'a1', origin: 'wanderer', policy: 'follow', steps: 0,
      protagonist: { name: 'Wenna', raceId: 'human', classId: 'cleric' } });
    await Played.leg(s, 'go(party,region__s1_approach_way,region__s1_approach,region__s1_green)');
    await Played.leg(s, 'region__s1_u_notice_read(party,region__s1_green)');
    const screen = ScreenModel.build(s.campaign), aims = screen.aims ?? [];
    // Whom to ask, and where: said on the notice itself (the owner's own session, 7 November), now a lead in the
    // Notes and not an aim (HP-01), so the map needs no "may know where" of him.
    expect(aims.some(a => /under the churchyard/.test(a.text))).toBe(false);
    expect(screen.knowledge.map(k => k.text).join(' ')).toMatch(Called.town(s).like(/Ask {priest} at the shrine of \S+\./));
    // The father's own errand names no one to ask.
    expect(aims.find(a => /your father/i.test(a.text))?.who).toBeUndefined();
  }, 120000);
});
