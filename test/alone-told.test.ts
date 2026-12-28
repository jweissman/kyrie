import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { WorldAssembler } from '../src/world/world-assembler';
import { Foundings } from '../src/world/founding';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { ScreenModel } from '../src/ui/screen-model';
import { Narrator } from '../src/presentation/narrator';
import { GeneratedWorld } from './support/generated';
import { Played } from './support/played';

// One who comes alone knows, wherever in the town they begin, who at its inn would come with them, by name: said only
// on the town's green, it was never heard by one who began at its shrine (play 7), and alone a mage, a thief or a bard
// does not get far (PT-11). It is in their notes from the first, and the inn's keeper says it in the telling of the
// inn; it is not told on the first page, where it had stood between the way in and why they came (OWN-17). It is the
// inn of the town they begin in: a drover's child coming home to a town ten hours from the country's first had been
// told of the first one's inn, and the keeper's word was on no card a desktop shows (the opening's critique).
describe('one who comes alone', () => {
  it.each([['order'], ['kin']])('begun as %s, knows who at the inn would come along, and hears it there walking in',
    async origin => {
      const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared,
        { origin, party: [{ name: 'Aud', raceId: 'human', classId: 'mage' }] });
      const s = await PlaySession.start(w.path, 'kite', w.source), at = s.campaign.world.one('at', 'party')!;
      const town = w.report.region.settlements.find(t => at.startsWith(`region__${t.id}_`))!;
      const hire = `At ${Foundings.house(w.report.region, town).house} in ${town.name}, ${town.traveller}, `;
      expect(ScreenModel.build(s.campaign).knowledge.find(k => k.text.startsWith(hire))?.kind).toBe('known');
      expect(PlayerView.observe(s.campaign).observations.map(o => o.text).join(' ')).not.toContain('looking for work');
      // Told as who, and where they are to be found, for the page to lead by, never in words alone (OR-11544).
      expect(s.campaign.world.related('tellsWhere').map(r => r.args)).toEqual([['arrival__hire',
        `region__${town.id}_traveller`, s.campaign.world.one('at', `region__${town.id}_innkeeper`)!]]);
      // Walked in from where the company begins, its keeper says so, until the one looking for work has been asked.
      const keeper = `region__${town.id}_innkeeper`, traveller = `${town.id}_traveller`;
      await GeneratedWorld.travel(s, s.campaign.world.one('at', keeper)!.replace(/^region__/, ''));
      const told = () => Narrator.leaf(s.campaign, ScreenModel.build(s.campaign)).situation.join(' ');
      expect(told()).toMatch(new RegExp(`points out ${town.traveller}\\. .That one is looking for work`));
      const ask = PlayerView.choices(s.campaign).find(c => c.choice.id.includes(`${traveller}_brings`))!;
      await Played.leg(s, ask.choice.id);
      expect(PlayerView.observe(s.campaign).observations.map(o => o.text).join(' ')).not.toContain('looking for work');
    }, 120000);
  // One of the callings the town had nobody of, taken on (DR-487, OR-12618): in s0's Streamhold the one looking for
  // work at Finnan's fire is a warrior, as the one who plays is, so that the notes and the house tell of another,
  // Clarice, a nun, at the shrine (TownHires.other). The first page says nothing of anybody for hire; at the shrine
  // she is asked whether she would come along, says why she would and for what, and is of the company from then, for
  // coin the purse a life sets out with has.
  it('of the calling of the one at the inn is told of another in the town, who says why they would come, and joins',
    async () => {
      const { journey: j } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Aud']));
      const known = () => ScreenModel.build(j.session.campaign).knowledge.map(k => k.text);
      expect(j.page).not.toMatch(/Clarice|looking for work/);
      expect(known().filter(k => k.includes('looking for work'))).toEqual([expect.stringMatching(
        /^At the shrine in Streamhold, Clarice \w+, a nun, is looking for work/)]);
      await j.step('To the landing at Streamhold');
      expect(await j.step('To Finnan\'s house')).toMatch(/Clarice \w+, at the shrine\. That one is looking for work/);
      await j.step('To the landing at Streamhold');
      await j.step('To the shrine');
      expect(j.offers('to join the company')).toBe(false);
      expect(await j.step('Ask Clarice \\w+ whether she would come along')).toMatch(/Our roof came in with the snow.*Six coin/);
      const purse = () => j.measure('quantity', 'party', 'gold'), had = purse();
      await j.step('Ask Clarice \\w+ to join the company');
      expect(j.holds('travelsWith', 'region__s1_hire_monk', 'party')).toBe(true);
      expect(had - purse()).toBe(6);
      const { world } = j.session.campaign, of = world.related('memberOf').filter(r => r.args[1] === 'party');
      expect(of.map(r => world.one('hasCalling', r.args[0]!)).sort()).toEqual(['calling_monk', 'calling_warrior']);
    }, 60000);
});
