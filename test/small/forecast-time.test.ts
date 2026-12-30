import { describe, expect, it } from 'bun:test';
import { PlaySession } from '../../src/session/play-session';
import { ForecastTool } from '../../src/cli/forecast-tool';
import { DangerSense } from '../../src/presentation/danger-sense';
import { FightBudget } from '../../src/presentation/fight-budget';
import { ReckonedAhead } from '../../src/presentation/reckoned-ahead';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Campaign } from '../../src/campaign/campaign';

// What the company makes of a fight before it is joined is a dozen or more fights played out (DangerSense), and the
// owner felt it, 18 November: "a fight takes a long time to start, and finishing a quest is expensive" (OR-114). The
// stable reckoning (OR-6803) plays a fight near a line of its odds to the most, and the ford road's four bands for a
// pair of novices came to about 1.4 s of processor time, past a wall-clock bound that a loaded machine failed three
// landings on (OR-7320). So the forecast is made when the threat is known, while the player reads (ReckonedAhead), kept
// by what it depends on, and the act that joins the fight reads it: what is bounded here is what joining costs once it
// was made ahead, in fights played (none) and in this process's processor time, not the wall clock; and what a forecast
// made afresh costs, in fights, not milliseconds.
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' },
  { name: 'Wenna 2', raceId: 'human', classId: 'warrior' }];
// Begun with nothing kept: another spec's game of the same world and life is the same game, and its forecasts its own.
const begun = async () => {
  const campaign = (await PlaySession.start('test/fixtures/ford-road/campaign.json', 'forecast',
    NodeBundleSource.shared, party)).campaign;
  DangerSense.forget();
  return campaign;
};
const cpu = (since: NodeJS.CpuUsage) => { const u = process.cpuUsage(since); return (u.user + u.system) / 1000; };
// The company gone along the way to a place, and what joining the fight there cost: the reckoning of its band as the
// place's screen shows it, or of the fight it is drawn into on coming (an assault), in fights and in processor time.
const joined = (campaign: Campaign, place: string) => {
  const go = campaign.offered().find(o => o.id.startsWith('go(') && o.id.endsWith(`,world__${place})`))!;
  const cost = { fights: 0, ms: 0, joins: 0 };
  const join = (reckon: () => unknown) => {
    const from = DangerSense.played, at = process.cpuUsage();
    reckon();
    cost.fights += DangerSense.played - from; cost.ms += cpu(at); cost.joins++;
  };
  campaign.execute(go.id, battle => { join(() => DangerSense.of(battle)); Campaign.autofight(battle); });
  const band = campaign.offered().find(o => o.resolve?.name === 'combat')?.resolve!.args[0];
  if (band) { join(() => DangerSense.reckon(campaign, band)); }
  return cost;
};

describe('a fight reckoned before it is joined', () => {
  // A step of it is all that a press made meanwhile waits: three fights whatever they took were 55 to 102 ms where a
  // band was first met (OR-12075).
  it('is reckoned so many fights a step, one at least, and no more once its time is gone', () => {
    const asked = (budget: FightBudget) => Array.from({ length: 4 }, () => budget.spent());
    expect(asked(new FightBudget(3, Infinity))).toEqual([false, false, false, true]);
    expect(asked(new FightBudget(3, -1))).toEqual([false, true, true, true]);
    expect(asked(new FightBudget(0, Infinity))).toEqual([true, true, true, true]);
  });
  it('is made afresh in as few fights as settle what it says', async () => {
    const campaign = await begun(), from = DangerSense.played;
    const said = ForecastTool.bands(campaign).map(band => DangerSense.reckon(campaign, band)?.text);
    expect(said.filter(Boolean)).toHaveLength(4);
    // Thirty fights for the badger, whose odds are far from every line; a hundred and two for the wolf and seventy-two
    // for the wild dog, thirty each until their leap was one to be afraid of (25 December): nearly every fight with
    // one is won, and one in ten or so costs dear, near the line between an easy fight and a fair one. Forty-eight for
    // the owlbear, under one in four and near it, since harm adds up against the blow it gathers and more of them are
    // won (OR-11144; twenty-four before, and eighteen until a guard put up a barrier, OR-11181): its odds sat on that
    // line, and were played to the most, until its stomp was weighed by all it holds (OR-10500); it was twenty-four
    // until the warriors' hit die was the SRD's d10 (OR-10655), and twelve while a guard was ready one turn in four
    // and turned no heavy blow (OR-3304). Engaged in active time, as the page begins them (OR-13041), seventy-two for
    // the wolf, thirty for the dog, which is no match for them so, and eighteen for the owlbear, far under its line;
    // seventy-two for it since a blow gathered against one it can no longer strike is gathered anew (DR-601), so
    // that more of them are won, and it stands near its line again, though what is said of it is the same.
    expect(DangerSense.played - from).toBe(30 + 72 + 30 + 72);
  }, 30000);

  // The dog in the copse falls on the company as it comes (its forecast the fight joined's, made ahead: braced); the
  // owlbear in the thicket is shown on its room's screen, to be attacked.
  it('is joined at once where it was made while the player read', async () => {
    for (const place of ['copse', 'thicket']) {
      const campaign = await begun();
      // A step at a time, as the host's idle takes them.
      Array.from(ReckonedAhead.steps(campaign));
      const cost = joined(campaign, place);
      expect(cost.joins).toBe(1);
      expect(cost.fights).toBe(0);
      expect(cost.ms).toBeLessThan(process.env.CI ? 400 : 100);
    }
  }, 30000);
});
