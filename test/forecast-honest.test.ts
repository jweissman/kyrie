import { describe, expect, it } from 'bun:test';
import { Gauntlet, type Bout } from './support/gauntlet';
import { Content } from '../src/content';
import { DangerSense } from '../src/presentation/danger-sense';
import { PlainBlows } from '../src/presentation/plain-blows';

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
  // Two rats before a mage of the first level: an order spends none of her spells (OR-14105), and wins six in ten.
  it('reckons the fight of one who casts as an order fights it too, her spells unspent', () => {
    const rats = { calling: 'mage', foe: 'rat', count: 2 }, battle = Gauntlet.encounter(rats, 'reckon');
    battle.offerTime = true;
    expect(DangerSense.of(battle).danger).toBe('grave');
    const fought = Gauntlet.encounter(rats, 'spent'), own = fought.view.combatants.find(f => f.id === 'pc0')!;
    fought.offerTime = true;
    PlainBlows.fight(fought, new Set([own.id]), true);
    expect(fought.record.filter(e => e.type === 'action' && e.command.actor === own.id
      && (Content.ability(e.command.ability)?.spell?.level ?? 0) > 0)).toEqual([]);
  });
});
