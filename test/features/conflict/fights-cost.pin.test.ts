import { beforeAll, describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { FirstHourFights, type Fought } from '../../../scripts/first-hour-fights';
import { FirstHourBands, type Banded } from '../../../scripts/first-hour-bands';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › Fights that cost (CB-01; BRIEF §3.3:
// consequential, legible, genuinely risky): the first hour's fights on the supported route, as its own company plays
// them (scripts/first-hour-fights.ts): the golden walk's, and every band in the first hour's reach of a new life's
// start (the big ruin's barrow, the first ruin's keeper, the raiders' ring-fort, Redkeep, the Numbered House), fought
// by the warrior and the first town's hire, a hundred seeded trials a band (ten until the keyed dice, OR-6302, then
// thirty: the raiding party, which kills a third of the time, read 6 of 30, 15 of 60 and 34 of 100). Floors,
// not a score (AGENTS.md: experiential pins): a fight that stands costs the company something; the one the company's
// reckoning calls grave or deadly can kill; one it calls fair or slight is won; a boss lives past the first round.
// Measured 24 November: the walk meets
// one fight (the gate-well's conger: two rounds, two hit points, the conger standing after the first); 20 bands in
// reach, every one told as it goes; the beasts of the wild (a fox, a butterfly) flee before a blow is struck.
describe('Conflict › Fights that cost', () => {
  let walk: Fought[] = [], bands: Banded[] = [], plain: Banded[] = [];
  beforeAll(async () => {
    walk = await FirstHourFights.walk(FirstHourFights.walks[0]!);
    const begun = (await PlayTool.start(PlayTool.parse(['--earned', '--world', 'iscoed', '--as', 'human/warrior/Wenna']))).journey;
    bands = FirstHourBands.bands(begun.session.campaign, 100);
    plain = FirstHourBands.bands(begun.session.campaign, 100, { policy: 'plain' });
  }, 600000);
  // A band that stands and fights (one most often over in its first round is not a fight).
  const standing = () => bands.filter(b => FirstHourBands.median(b.rounds) > 1);

  it('meets a fight on the golden walk, and it costs the company something past its first round', () => {
    // One the company's own reckoning calls slight is over as it says (the road's two footpads, met by a warrior and
    // her hire, since 29 December: OR-12097); the walk meets one that is not.
    const meant = walk.filter(f => f.said !== 'slight');
    expect(meant.length).toBeGreaterThan(0);
    for (const f of meant) {
      // Past its first round, its leader standing. Whether this one fight's foe lands a blow is not held here: a lone
      // warrior is hit by the conger in about three fights in eight (75 of 200 keyed, 77 of 200 on the old stream),
      // and the cost of fights that stand is the bands' to hold, over thirty trials each, below.
      expect([f.command, f.rounds > 1, f.leaderLived]).toEqual([f.command, true, true]);
    }
  });
  it('costs the company something in most fights that stand: hit in most trials, in nearly every band', () => {
    expect(standing().length).toBeGreaterThan(10);
    const costly = standing().filter(b => b.hit * 2 >= b.trials);
    expect(costly.length / standing().length).toBeGreaterThanOrEqual(0.8);
  });
  it('can kill where the company\'s reckoning says grave or deadly, and is won where it says fair or slight', () => {
    const grave = bands.filter(b => b.said === 'grave' || b.said === 'deadly');
    expect(grave.length).toBeGreaterThan(2);
    // Fought by plain blows, as the reckoning's own fights are half the time: a heavy blow answered wins some of these
    // (28 December: the great hound 95 in 100, and 7 by plain blows), which is what the choice is for (OR-11030).
    const kills = new Map(plain.map(b => [b.band, b.fell * 10 >= b.trials * 3]));
    expect(grave.filter(b => !kills.get(b.band)).map(b => b.name)).toEqual([]);
    const easy = bands.filter(b => b.said === 'fair' || b.said === 'slight');
    expect(easy.filter(b => b.won * 10 < b.trials * 8).map(b => b.name)).toEqual([]);
  });
  // The drinker (a lone boss) and the beetles' leader had stood under these floors (20 and 19 of 40 past the first
  // round) and were held apart, failing (OR-6801). A warrior's blows are the SRD's now (OR-1396): 80 and 57 of 100.
  // Read from the round the fight opens on since 28 December: a leader dead in that round had been counted as living,
  // and one dead in the second as dead in the first. So read, three bands' stoutest falls in the first (OR-11034): the
  // snakes'; and, since foes' blows land as the SRD says and toughness is no armour, the swift beetles', whose fight
  // stands past its first round now, and the bats', slight until then and fair now. A slight band's is meant to.
  const early = ['the snakes', 'the swift beetles', 'the bats'];
  const felled = () => [...standing().filter(b => b.members === 1 && b.leaderLived * 10 < b.trials * 7),
    ...standing().filter(b => b.leaderLived * 2 < b.trials && b.said !== 'slight' && !early.includes(b.name))].map(b => b.name);
  it('keeps a boss on its feet past the first round', () => {
    expect(standing().filter(b => b.members === 1).length).toBeGreaterThan(3);
    expect(felled()).toEqual([]);
  });
});
