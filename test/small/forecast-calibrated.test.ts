import { describe, expect, it, spyOn } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { DangerSense } from '../../src/presentation/danger-sense';
import { PlainBlows } from '../../src/presentation/plain-blows';
import { ForecastCalibration, type Position } from '../../src/autoplay/forecast-calibration';
import type { Creature } from '../../src/creature';

// A fight's forecast held to the fights it forecasts (OR-10211, OR-10069, OR-10182). Each fight is reckoned as the
// page reckons a band met (DangerSense.between), then fought on many seeds by the game's own fight
// (ForecastCalibration: the very encounter the act begins, from a copy of its fighters, engaged as the page engages it
// and every turn as its "Fight on" chooses it), and the odds its words claim and who they say could fall are held to
// what came of them. The fights are two the warrior's walk of talirawe meets after the oubliette
// (scripts/forecast-calibration.ts --keep, test/fixtures/forecast): the barn rats at the chute's top, Wenna at three of
// thirteen (impatient-presser v3-1, P54-P62: "should be won, though not unhurt", and Wenna was downed; the walks'
// calibration found her downed in 12% of the fights won), and the haulage stores' ghouls. Held at no fight whose words
// are untrue: a ratchet at its floor. Played by plain blows as well as the game's tactics (PlainBlows, by turns: the
// careful readers' yard), Wenna is down at the end of four rat fights won in ten, and of six against the ghouls
// (impatient-presser-v3-3, P57-P68: "should be won … not unhurt", and Wenna was downed, Tam left at four of sixteen):
// both were hard, and said she could fall. A warrior begins with fewer techniques to spend turns on since OR-10497, and
// the rats down her in one win of seventeen: "though not unhurt" is true of them now. By the SRD's modifiers (OR-1396)
// the ghouls' odd scores add a point less to their blows and their armour: they are beaten every time and down her in
// one win of six, and that is what is said. Engaged in active time, as the page's first row begins them (OR-13041), the
// ghouls down her in one win of five, and it is hard again and says so. And the drowned cistern's water elemental
// (pufopude, impatient-presser-v3-9, P84), the warrior at nine of fifteen and his mage at two of four: beaten seven
// times in ten and the warrior down in one of three, it had been "you would likely beat it" (OR-13040).
type Kept = Omit<Position, 'catalog' | 'reckoning'>;
class Fights {
  static readonly kept = ['talirawe-warrior', 'pufopude-drowned'].flatMap(f =>
    JSON.parse(readFileSync(`test/fixtures/forecast/${f}.json`, 'utf8')) as Kept[]);
  static reckoned(p: Kept): Position {
    const side = (ours: boolean) => p.encounter.participants.filter(x => (x.team === 'fighters') === ours)
      .map(x => p.creatures.find(c => c.id === x.creatureId)!);
    return { ...p, catalog: ItemCatalog.canon,
      reckoning: DangerSense.between(side(true), side(false), p.encounter.options, ItemCatalog.canon) };
  }
}
describe('a fight\'s forecast, held to the fights it forecasts', () => {
  const positions = Fights.kept.map(p => Fights.reckoned(p));
  const readings = positions.map(p => ForecastCalibration.read(p, 100));
  it('claims the odds the fights bear out, and says who could fall where one of the company is downed', () => {
    const untrue = readings.filter(r => r.untrue.length).map(r => `${r.label}: ${r.text} (won ${
      Math.round(100 * r.won)}%, downed ${Math.round(100 * r.downed)}% of wins): ${r.untrue.join('; ')}`);
    expect(untrue).toEqual([]);
    expect(readings.map(r => r.danger)).toEqual(['fair', 'hard', 'hard']);
    // And the ghouls are the harder, one of the company downed in more of the fights won: it is said of them alone.
    expect(readings[1]!.downed).toBeGreaterThan(Math.max(0.1, readings[0]!.downed));
  });
  it('says who the ghouls could down, never only "not unhurt"', () => {
    const ghouls = positions.find(p => /haulage_stores/.test(p.label))!;
    // Either of the two, as the tactics have it: Wenna Hale, and Tam since a hold is weighed (OR-10500).
    expect(ghouls.reckoning.text).toMatch(/[Yy]ou would likely beat them, but (?:Wenna Hale|you) could fall\./);
    expect(ghouls.reckoning.falls).toMatch(/^(?:Wenna Hale|you)$/);
  });
  it('says the one who plays may well fall in the drowned cistern, and not that they would likely win', () => {
    expect(positions.at(-1)!.reckoning.text).toBe('Emeny Crane reckons you could beat it, but you may well fall.');
  });
  // OR-13041: the page's first row begins a fight in active time, and every forecast and calibration had played one by
  // rounds, where a turn guarded costs the company more and a foe's heavy blow comes otherwise.
  it('plays the fight the page would begin: engaged in active time, but by rounds where that was chosen', () => {
    const { encounter, creatures, catalog } = positions.at(-1)!, played: boolean[] = [];
    const fight = PlainBlows.fight.bind(PlainBlows);
    const spy = spyOn(PlainBlows, 'fight').mockImplementation((battle, ...rest) => {
      fight(battle, ...rest); played.push(battle.activeTime);
    });
    const all = () => [...new Set(played.splice(0))];
    try {
      const [lead, mate, foe] = structuredClone(creatures);
      mate!.state.hp = 3;
      DangerSense.between([lead!, mate!], [foe!], encounter.options, catalog);
      expect(all()).toEqual([true]);
      ForecastCalibration.fight({ encounter, creatures, catalog }, 'engaged');
      expect(all()).toEqual([true]);
      const joined = (offered: boolean): Battle => {
        const battle = Battle.encounter(new CreatureStore(catalog, structuredClone(creatures)), encounter.participants,
          { ...encounter.options, seed: `joined:${offered}` });
        battle.offerTime = offered; return battle;
      };
      DangerSense.of(joined(true));
      expect(all()).toEqual([true]);
      DangerSense.of(joined(false));
      expect(all()).toEqual([false]);
    } finally { spy.mockRestore(); }
  });
  // The fight joined is reckoned on its own terms (OR-10211): a bout had been played out by the banner's reckoning as a
  // fight to the death, and its words had dropped that it is a bout, once a blow had changed it from the row's.
  it('reckons a bout joined as a bout', () => {
    const content = new Content('bout-joined');
    const mk = (id: string, asked: object): Creature => content.createCreature(ItemCatalog.canon, id, asked as never);
    const ours = [mk('gytha', { classId: 'ranger', raceId: 'human' }), mk('wenna', { classId: 'warrior', raceId: 'human' })];
    const battle = Battle.encounter(new CreatureStore(ItemCatalog.canon,
      [...ours, mk('captain', { classId: 'warrior', raceId: 'human', level: 2 })]), [
      ...ours.map(c => ({ creatureId: c.id, team: 'fighters' as const })), { creatureId: 'captain', team: 'goblins' }],
    { seed: 'bout', laws: [], terms: { yields: true } });
    expect(DangerSense.of(battle)).toMatchObject({ bout: true, text: expect.stringContaining(DangerSense.bout) });
  });
});
