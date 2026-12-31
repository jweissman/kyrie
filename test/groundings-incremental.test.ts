import { describe, expect, it } from 'bun:test';
import type { Operator } from 'kyr-lang';
import { CampaignGrounding } from '../src/campaign/campaign-grounding';
import { ReadsOracle } from '../src/campaign/reads-oracle';
import type { Campaign } from '../src/campaign/campaign';
import { PlayTool } from '../src/cli/play-tool';
import { GoldenWalk } from './support/golden-walk';
import { Played } from './support/played';
import { Twins } from './support/twins';

// Incremental equals full (OR-183), of the campaign's whole offer (OR-10217); what the kept groundings give each
// actor on every turn of the census's three walks is test/census-walks'. What Campaign.offered gives after every
// command of a seeded wander through the golden walk's adit (a draw among what it offers: no fight, no waiting the
// day away, no journey off the hex) is what CampaignGrounding.cold gives, nothing kept from one world to the next,
// in order; and every grounding passed over as kept is held to one made afresh (ReadsOracle). A small world's walk
// is test/small/offered-equals-cold's.
const ids = (ops: readonly Operator[]) => ops.map(o => o.id);
const cold = (c: Campaign) => Twins.afresh(() => ids(CampaignGrounding.cold(c)));
const draws = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const wanders = (a: Operator) => a.resolve?.name !== 'combat' && !/^(wait|rest|sleep|travel)/.test(a.id);
describe('the legal actions on a seeded world, against the cold computation', () => {
  it('agree after every command of a seeded wander through the adit', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const s = journey.session, c = s.campaign, next = draws(10217);
    let commands = 0;
    await ReadsOracle.during(async () => {
      for (let step = 0; step < 30 && c.running && !c.fighting; step++) {
        const offered = c.offered().filter(wanders);
        if (!offered.length) { break; }
        await Played.perform(s, offered[Math.floor(next() * offered.length)]!.id);
        commands++;
        expect(ids(c.offered()), `after ${commands} commands`).toEqual(await cold(c));
      }
    });
    expect(commands).toBeGreaterThan(10);
    expect(ReadsOracle.checked.groundings).toBeGreaterThan(100);
  }, 120000);
});
