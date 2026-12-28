import { Battle } from '../battle';
import { CreatureStore } from '../creature-store';
import type { Encounter } from '../campaign/encounters';
import type { Creature } from '../creature';
import type { ItemCatalog } from '../item-catalog';
import { DangerSense, type Reckoning } from '../presentation/danger-sense';
import { Rehearsed } from '../presentation/rehearsed';
import { ReckonSample } from '../presentation/reckon-sample';
import { PlainBlows } from '../presentation/plain-blows';

// One fight of a calibration, as it ended: whether the company won it, whether the one who plays fell in it, and how
// many of the company were down at its end. spent: the share of the hit points the company came in with that it cost.
export interface Fought { won: boolean; lead: boolean; fell: number; spent: number }
// mixed: by turns, as a reckoning plays its own trials (DangerSense: the game's tactics, then plain blows).
export type Play = 'whole' | 'plain' | 'mixed';
// A fight to hold a forecast to: the encounter an act begins (Campaign.encounterOf), its fighters as they stood (a
// copy: the store copies what it is given), and what the company was told of it beforehand.
export interface Position { label: string; reckoning: Reckoning; encounter: Encounter; creatures: Creature[];
  catalog: ItemCatalog }
// What the fights showed of a forecast: over n fights, how often won (and the Wilson interval at 95 in 100 about it),
// how often one of the company was down at the end of a fight won, how often the one who plays fell, what a fight won
// cost (the mean share of the company's hit points: "Combat is trivial", OR-8129), and each way the forecast's words
// are untrue of them.
export interface Reading { label: string; danger: string; text: string; falls?: string;
  stated: readonly [number, number]; n: number;
  won: number; low: number; high: number; downed: number; lead: number; spent: number; untrue: string[] }

// A forecast held to the fight it forecasts (OR-10211, OR-10069): the very encounter the act would begin, fought from
// where everyone stands on many seeds by the game's own fight (Battle, engaged as the page's first row engages it,
// every turn chosen as the page's "Fight on" chooses it: PlainBlows.fight), and what it said beforehand (its band's
// odds, DangerSense.stated; who it said could fall) compared with what came of them. A "likely" lost once is chance;
// a forecast that loses more often than it says, or says "not unhurt" of a fight that downs one of the company often,
// is untrue. It decides nothing and is kept nowhere: an instrument, read by scripts/forecast-calibration.ts over the
// walks' fights and by a spec over a few.
export class ForecastCalibration {
  static readonly z = 1.96;
  // How often one of the company may be down at the end of a fight won before the forecast must say who could fall
  // (DangerSense.falls is its line on the mean of the fights it plays; here, of those fought).
  static readonly downed = DangerSense.downed;
  // The position made into a fight: the encounter on a seed of its own, from a copy of its fighters.
  // Played as "Fight on" plays it (whole), or by plain blows: the company's every turn its first weapon's attack,
  // as a player who only ever presses Attack plays it (the careful readers at Morrow's yard, careful-reader-v3-6).
  // Engaged, as the page's first row begins it, in active time (OR-13041): every fight had been fought by rounds, which
  // the page keeps for whoever asks, and its words were held true of a fight few of its players fight.
  // Its blows are found by what the fight offers (PlainBlows: melee or ranged): asked for an "attack" no fight offers,
  // the plain play had fallen to the game's tactics on every turn, and read as the whole fight did (OR-10211).
  // Nothing of it is written back: a rehearsal, fought blow for blow as the fight itself is (test/small/forecast-asks).
  static fight(p: Pick<Position, 'encounter' | 'creatures' | 'catalog'>, seed: string, play: Play = 'whole'): Fought {
    const store = new CreatureStore(p.catalog, p.creatures);
    const battle = Battle.encounter(store, p.encounter.participants, { ...p.encounter.options, seed, rehearsed: true });
    const whole = this.stand(battle);
    battle.offerTime = true;
    PlainBlows.fight(battle, new Set(p.encounter.participants.filter(x => x.team === 'fighters')
      .map(x => x.creatureId)), play === 'plain');
    const ours = battle.view.combatants.filter(f => f.team === 'fighters'), lead = p.encounter.participants[0]?.creatureId;
    return { won: Rehearsed.won(battle), lead: (ours.find(f => f.id === lead)?.hp ?? 0) === 0,
      fell: ours.filter(f => f.hp === 0).length, spent: 1 - this.stand(battle) / Math.max(1, whole) };
  }
  // The hit points the company has among it.
  private static stand(battle: Battle): number {
    return battle.view.combatants.reduce((n, f) => n + (f.team === 'fighters' ? f.hp : 0), 0);
  }
  // Held to its words as it reckons them (mixed); each way of playing it alone, never more hopeful than either: a
  // forecast whose band the game's own tactics beat is no lie to one who plays them (whole), only one a player of plain
  // blows loses to (OR-10211, careful-reader-v3-7).
  static read(p: Position, n: number, play: Play = 'mixed'): Reading {
    const fought = Array.from({ length: n }, (_, i) => this.fight(p, `calibrate:${p.label}:${i}`,
      play === 'mixed' ? (i % 2 ? 'plain' : 'whole') : play));
    const won = fought.filter(f => f.won), alone = p.encounter.participants.filter(x => x.team === 'fighters').length < 2;
    const stated = DangerSense.stated(p.reckoning, alone), down = won.filter(f => f.fell > 0).length;
    const fell = fought.filter(f => f.lead).length;
    const said = { stated, low: this.wilson(won.length, n, -1), high: this.wilson(won.length, n, 1),
      downed: this.wilson(down, won.length, -1), lead: this.wilson(fell, n, -1) };
    return { label: p.label, danger: p.reckoning.danger, text: p.reckoning.text,
      ...p.reckoning.falls ? { falls: p.reckoning.falls } : {}, stated, n, won: won.length / n,
      low: said.low, high: said.high, downed: won.length ? down / won.length : 0, lead: fell / n,
      spent: won.reduce((n, f) => n + f.spent, 0) / Math.max(1, won.length),
      untrue: this.untrue(p.reckoning, said).filter(u => play === 'mixed' || u !== 'won more often than said') };
  }
  // Each way the words are untrue of the fights, beyond what their number leaves in doubt (each bound at 95 in 100):
  // odds whose whole interval lies outside the band's; "not unhurt" or "no match" of a fight won with one of the
  // company down one time in ten or more; the one who plays falling one fight in ten or more where nothing said so.
  private static untrue(r: Reckoning, o: { stated: readonly [number, number]; low: number; high: number;
    downed: number; lead: number }): string[] {
    // (A fight said to be lost, or likely lost, says as much of anyone in it.)
    const lost = DangerSense.grave.has(r.danger);
    return [...o.high < o.stated[0] ? ['lost more often than said'] : [],
      ...o.low > o.stated[1] ? ['won more often than said'] : [],
      ...!lost && !r.falls && o.downed >= this.downed ? ['one of the company downed, unsaid'] : [],
      ...!lost && !r.mortal && r.falls !== 'you' && o.lead >= ReckonSample.mortality
        ? ['the one who plays falls, unsaid'] : [],
      // "Could fall", of one who falls in more such fights than one in four (ReckonedWords; OR-13042).
      ...!lost && !r.apt && o.lead >= ReckonSample.apt ? ['the one who plays falls oftener than said'] : []];
  }
  private static wilson(k: number, n: number, side: number): number {
    if (!n) { return side < 0 ? 0 : 1; }
    const p = k / n, z2 = this.z * this.z;
    const spread = this.z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
    return Math.min(1, Math.max(0, (p + z2 / (2 * n) + side * spread) / (1 + z2 / n)));
  }
}
