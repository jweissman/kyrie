import { beforeAll, describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { FirstHourBands, type Banded } from '../scripts/first-hour-bands';
import { NoviceCountry } from '../scripts/novice-country';
import { NoviceMeeting } from '../scripts/novice-meeting';
import { NoviceViability } from '../scripts/novice-viability';

// A first-level thief alone against every band met away from a town (CB-32): Wren, a human thief with 7 hit points,
// set out in Iscoed, and each band its ways reach out of town (in a site or the wild; not one held in reserve, like a
// barrow's newcomers), fought ten seeded times by the game's own tactics: standing to the end, and carefully (running
// on her own turn once she is down to half, or when the page calls a fight that came at her grave or deadly:
// NoviceFights). Measured 24 November: 74 bands; standing she wins 302 of 740 (the beasts of the wild, mostly) and is
// beaten in 438, and of the 49 that stand and fight she wins six; carefully she gets away 224 times and is beaten 272.
// Fifty can kill her, and every one gives her a turn first (it warns, holds off or lets her be), shows itself on the
// way in, is heard next door, or is shut behind a barred way she must open. Over sixteen drawn countries (s1 to s16),
// one had not: s2's den, whose leader (a banshee) was left to its kind's temper and fell on whoever came into the den
// at once, while the pack it leads waited. It waits with them now (data/situations/den/extras.kyr).
// Thirty trials a band, not ten (OR-6302's keyed dice): over ten, a band she wins seven times in ten reads as hers for
// the taking one time in three, and the fifth's ceiling read 16 of 64; over thirty, 8 of 56 (won 44% both ways).
// And a hundred and twenty, not thirty, since 24 December: over thirty, how many carefully fell for each who fell
// standing scatters by 0.016, and read 0.724 of the main line and 0.752 with foes' blows landing as the SRD says and
// toughness no armour (OR-11018, OR-11016), against the 0.75 held below. Over a hundred and twenty it is 3739 of 5191
// (0.720) and 3834 of 5158 (0.743), a scatter of 0.008 on each: running saves her a little less often than it did, and
// still in many.
// 25 December, once beasts and chiefs gather their blows (OR-11142): 3822 of 5088 (0.751) by running at half her hit
// points alone, which a leap for 11 to 26 at her seven never leaves her at. Its card says so a turn ahead, and a
// careful player runs from it: 3427 of 5088 (0.674).
// The same day, three easy bands more in the country and no beast gathering at prey as small as she is (HeavyBlow
// .worthwhile): standing she wins 5165 of 10440 (0.495), where packs that gathered at her had it at 0.506, over the
// half held below; carefully 3568 fall for 5275 (0.676).
const trials = 120, all = Number.MAX_SAFE_INTEGER;
const kills = (b: Banded) => b.fell * 10 >= b.trials * 3;
const warned = (b: Banded) => b.meeting !== 'at once' || b.signed || b.heard || b.shut;
const sum = (xs: Banded[], k: 'won' | 'fled' | 'beaten' | 'fell' | 'trials') => xs.reduce((n, b) => n + b[k], 0);
describe('a first-level thief alone against the bands away from a town', () => {
  let stand: Banded[] = [], careful: Banded[] = [];
  beforeAll(async () => {
    // The country whole (--whole): every band it holds, whether or not a life has neared it yet (OR-1822).
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', 'human/thief/Wren',
      '--whole']));
    const c = journey.session.campaign, wren = c.readout.creatures.find(x => x.id === c.readout.partyIds[0])!;
    expect([wren.raceId, wren.classId, wren.base.level, wren.base.maxHp]).toEqual(['human', 'thief', 1, 7]);
    stand = FirstHourBands.bands(c, trials, { who: 'alone', reach: all });
    careful = FirstHourBands.bands(c, trials, { who: 'alone', reach: all, policy: 'careful' });
  }, 600000);

  it('meets every band the ways reach out of town, the same alike', () => {
    expect(stand.length).toBeGreaterThanOrEqual(70);
    expect(careful.map(b => b.band)).toEqual(stand.map(b => b.band));
    expect(stand.every(b => Number.isFinite(b.minutes))).toBe(true);
  });
  it('is given a turn, a sign, a sound or a barred way before every band that can kill her', () => {
    expect(stand.filter(kills).length).toBeGreaterThanOrEqual(40);
    expect(stand.filter(b => kills(b) && !warned(b)).map(b => b.name)).toEqual([]);
    expect(careful.filter(b => kills(b) && !warned(b)).map(b => b.name)).toEqual([]);
  });
  it('finds a den\'s leader waiting at the back with its pack, of whatever kind', async () => {
    const dens = stand.filter(b => /^den\d*__/.test(b.band));
    expect(dens.length).toBeGreaterThanOrEqual(4);
    expect(dens.map(b => [b.band, b.meeting])).toEqual(dens.map(b => [b.band, 'lets be']));
    const c = await NoviceViability.start('s2', 'thief', 'debt'), w = c.world;
    const leaders = NoviceCountry.read(c, 's2').bands.filter(b => /^den\d*__leader$/.test(b.id));
    expect(leaders.filter(b => w.one('temperament', b.id)?.endsWith('temper_savage')).length).toBeGreaterThan(0);
    const company = [c.readout.creatures.find(x => x.id === c.readout.partyIds[0])!];
    expect(leaders.map(b => [b.id, NoviceMeeting.read(c, b, company).meeting]))
      .toEqual(leaders.map(b => [b.id, 'lets be']));
  }, 60000);
  it('wins what the reckoning calls fair or slight', () => {
    // Six, where there had been eight: since a beast strikes at the SRD's rate (FixedStatBlock.natural) the reckoning
    // reads more of the wild's beasts as hard, and every one it still calls fair or slight she wins (read 5 December:
    // a ticking charge, two otters, a badger and two curlews, 28 to 30 of 30).
    const easy = stand.filter(b => b.said === 'fair' || b.said === 'slight');
    expect(easy.length).toBeGreaterThanOrEqual(6);
    expect(easy.filter(b => b.won * 10 < b.trials * 8).map(b => b.name)).toEqual([]);
  });
  it('loses most fights that stand, and running saves her in many', () => {
    const won = sum(stand, 'won') / sum(stand, 'trials');
    expect(won).toBeGreaterThanOrEqual(0.33);
    expect(won).toBeLessThanOrEqual(0.5);
    const fights = stand.filter(b => FirstHourBands.median(b.rounds) > 1);
    // Few of them hers for the taking: a fifth at most (10 of 49 had been the ceiling; 11 of 62 since the deep holds
    // more bands, OR-1230 to OR-1234).
    expect(fights.filter(b => b.won * 10 >= b.trials * 8).length).toBeLessThanOrEqual(fights.length / 5);
    expect(sum(careful, 'fled') / sum(careful, 'trials')).toBeGreaterThanOrEqual(0.2);
    expect(sum(careful, 'fell')).toBeLessThan(sum(stand, 'fell') * 0.75);
  });
});
