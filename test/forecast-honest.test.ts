import { describe, expect, it } from 'bun:test';
import { Gauntlet, type Bout } from './support/gauntlet';
import { DangerSense } from '../src/presentation/danger-sense';
import { FightPace } from '../src/presentation/fight-pace';
import { SparedReading } from '../src/presentation/spared-reading';

// The forecast is held to the fights it forecasts (the owner, 15 November: danger readable before the player commits;
// CB-02, a reckoning that did not match the fight). A lone level-one mage, thief and warrior against one to four rats,
// each fight played out on the real kernel by the game's own tactics, and the game's word for it beforehand compared
// with how often the company wins: a fight called deadly is mostly lost, one called slight or fair mostly won, and
// more rats never read safer; a fight called merely hard is not mostly lost. Each cell is 120 seeded fights (about four
// in a hundred of noise): at 24, once a fight's draws were keyed by who draws them (OR-6302), a mage against two rats
// read 88% won against its forecast's grave, where two hundred fights put it at 77%, under grave's ceiling of 80%.
const cells: [string, number][] = [['mage', 1], ['mage', 2], ['mage', 3], ['mage', 4], ['thief', 2], ['thief', 3],
  ['thief', 4], ['warrior', 4]];
const rank = ['slight', 'fair', 'hard', 'grave', 'deadly'];
const seen = cells.map(([calling, rats]) => ({ calling, rats,
  danger: DangerSense.of(Gauntlet.encounter({ calling, foe: 'rat', count: rats }, 'reckon')).danger,
  won: Gauntlet.wins({ calling, foe: 'rat', count: rats }, 120) }));
describe('the fight forecast, against the fights it forecasts', () => {
  it('calls deadly or grave what is mostly lost, slight or fair what is mostly won', () => {
    const wrong = seen.filter(s => Gauntlet.contradicts(s.danger, s.won))
      .map(s => `${s.calling} v ${s.rats} rats: said ${s.danger}, won ${Math.round(100 * s.won)}%`);
    expect(wrong).toEqual([]);
  });
  it('never reads safer for more foes, and never wins more often against more', () => {
    for (const calling of ['mage', 'thief']) {
      const mine = seen.filter(s => s.calling === calling);
      for (let i = 1; i < mine.length; i++) {
        expect([calling, rank.indexOf(mine[i]!.danger)]).toEqual([calling, expect.any(Number)]);
        expect(rank.indexOf(mine[i]!.danger)).toBeGreaterThanOrEqual(rank.indexOf(mine[i - 1]!.danger));
        expect(mine[i]!.won).toBeLessThanOrEqual(mine[i - 1]!.won + 0.15);
      }
    }
  });
  // A fight one alone loses is that one's fall, and the end of the life: talirawe's old wolf, a level 1 warrior's
  // first fight underground, was lost 12 times in the 192 it was reckoned by, to its one leap, and said to be easily
  // won; it was lost on the second press (OR-12444). Fought as the reckoning fights it, by turns well played and by
  // plain blows.
  it('never says no match for one alone of what brings them down one time in twenty-five', () => {
    const wolf = { calling: 'warrior', foe: 'wolf', count: 1 }, rat = { ...wolf, foe: 'rat' };
    const said = (bout: typeof wolf) => DangerSense.of(Gauntlet.encounter(bout, 'reckon'));
    const lost = (bout: typeof wolf) => 1 - Gauntlet.wins(bout, 200, 'mixed');
    expect(lost(wolf)).toBeGreaterThan(0.04);
    expect(said(wolf)).toMatchObject({ danger: 'fair', text: 'You should beat it, though it could bring you down.' });
    expect(lost(rat)).toBe(0);
    expect(said(rat).danger).toBe('slight');
  });
  // "Easily won: It is no match for you", and in the fight's first round "That could bring Caradoc down" (OR-14025).
  it('never calls easily won a fight that warns of one of the company', () => {
    const said = (bout: Bout) => DangerSense.of(Gauntlet.encounter(bout, 'reckon'));
    const four = { calling: 'warrior', mates: ['cleric', 'thief', 'mage'], count: 1 }, warns = (bout: Bout) =>
      Array.from({ length: 24 }, (_, i) => Gauntlet.warned(bout, `w${i}`)).filter(Boolean).length;
    // The blow a ghoul gathers could fell the least of four, and is broken every time: nobody falls, and it is said.
    const ghoul = { ...four, foe: 'ghoul' }, rat = { ...four, foe: 'rat' };
    expect(warns(ghoul)).toBe(24);
    expect(said(ghoul)).toMatchObject({ danger: 'fair', falls: expect.any(String),
      text: expect.stringMatching(/[Yy]ou should beat it, though .+ could go down\.$/) });
    expect(warns(rat)).toBe(0);
    expect(said(rat).danger).toBe('slight');
  });
  // Two readings, never one mixed of both: a mage who beats two zombies nearly every time with her spells was to be
  // told she may well lose, for an order spends none of them (OR-14105) and is beaten one time in three.
  it('says what a fight takes where an order would spare it, on the outlook and on the order\'s own row', () => {
    const zombies = { calling: 'mage', foe: 'zombie', count: 2, level: 5 };
    const of = (bout: Bout) => {
      const battle = Gauntlet.encounter(bout, 'reckon');
      battle.offerTime = true;
      return DangerSense.of(battle);
    };
    const mage = of(zombies);
    expect(Gauntlet.wins(zombies, 60, 'mixed')).toBeGreaterThan(0.9);
    expect(mage).toMatchObject({ danger: 'fair', spared: { danger: 'grave', kept: 'spells' },
      text: expect.stringMatching(/ It will take your spells\.$/) });
    // It is no fight to be pressed through unasked, and the row that presses it on says why.
    expect(SparedReading.pressed(mage)).toBe('grave');
    expect(FightPace.on({ foes: [], allies: [], spared: mage.spared }, true)[0]).toMatchObject({
      label: 'Fight on, your spells kept', note: 'until something changes · could be lost', stakeBrief: 'could be lost' });
    expect(FightPace.plain('company_strike', { spared: mage.spared })).toBe('you too, your spells kept · could be lost');
    // Whoever has nothing of the kind has one reading.
    expect(of({ ...zombies, calling: 'warrior' }).spared).toBeUndefined();
  });
});
