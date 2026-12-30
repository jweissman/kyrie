import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { JourneyLeg } from '../../src/record/journey-leg';
import type { Campaign } from '../../src/campaign/campaign';
import { CompanyRecall } from '../../src/presentation/company-recall';
import { Itineraries } from '../../src/presentation/itinerary';
import { KnownWays } from '../../src/presentation/known-ways';
import { LedAgain } from '../../src/presentation/led-again';
import { PlayerView } from '../../src/presentation/player-view';
import { Spent } from '../../src/presentation/spent';
import { VisitedPlaces } from '../../src/presentation/visited-places';
import { SeenPerceptions } from '../../src/session/seen-perceptions';
import { ScreenModel } from '../../src/ui/screen-model';

// What is reckoned from the record as it grows reads on from where it last stopped, known by the last entry it read,
// and the record read while a command is under way holds that command's parts, whose kept entries then stand in their
// place (OR-10373; the architecture review's staleness risk). Read at every moment, the middle of a command among
// them, each reading is what one never read before would be. The barrow-king's chamber with his thane
// (test/small/second-assault): a candle's lighting brings two fights after it.
const howe = `
  Place flutes "the fluted hall" is room underground.
  Place throne "the high chamber" is room underground.
  Passage high "the steps up" is steps between flutes and throne.
  Company party "You" of 1 at flutes.
  Person king "the barrow-king" at throne {
    Role "the last king of the Barrow-Kin". Species revenant. Level 1. Temperament territorial. Lair throne.
    Warns "The king on the seat lifts his skull from his chest.".
  }
  Person thane "the barrow-thane" at throne {
    Role "the king's last thane". Species revenant. Level 1. Temperament territorial. Lair throne.
    Warns "The thane by the seat turns his skull toward you.".
  }
  Goal false.`;
class Readings {
  // A value by what it holds, its sets, its maps and its fields in order.
  private static said(value: unknown): string {
    return JSON.stringify(value, (_, v: unknown) => v instanceof Map || v instanceof Set
      ? [...v].map(e => this.said(e)).sort() : v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);
  }
  static of(c: Campaign): Record<string, string> {
    // The number a state of its travels is known by is no part of what they are: no two companies' are ever one
    // (VisitedPlaces.upTo).
    const actor = c.playerActor!, visited = { ...VisitedPlaces.account(c, actor), version: undefined };
    const all = { perceived: PlayerView.observe(c), chronicle: PlayerView.chronicle(c),
      screen: ScreenModel.build(c), recall: CompanyRecall.of(c), again: LedAgain.of(c), spent: Spent.here(c, c.elapsed),
      visited, seen: SeenPerceptions.of(c), ways: KnownWays.graph(c),
      plan: Itineraries.plan(c, 't__flutes') };
    return Object.fromEntries(Object.entries(all).map(([k, v]) => [k, this.said(v)]));
  }
  // The same game, read at these of its moments alone.
  static async played(at: (moment: number) => boolean): Promise<Record<number, Record<string, string>>> {
    const t = await Tiny.start(howe, { horizon: ['inhabitants', 'belongings'],
      party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] }), c = t.campaign, s = t.session;
    const out: Record<number, Record<string, string>> = {}, auto = { fights: 0 };
    let moment = 0;
    const read = () => { if (at(moment)) { out[moment] = this.of(c); } moment++; };
    const perform = (id: string) => s.command({ key: id, quiet: true, unsealed: true }, battle => {
      if (battle.events.length && !this.met.has(battle)) { this.met.add(battle); auto.fights++; read(); }
      return Promise.resolve(battle.chosen());
    });
    await perform('light_item(t__party_1__torch)'); read();
    await perform('go(t__high,t__throne)'); read();
    c.commitWorld(c.world.apply([{ kind: 'set', call: ModuleWriter.call('patience', 't__king'),
      value: ModuleWriter.number(0) }]));
    const mark = c.mark();
    await perform('light_item(t__party_1__candle)'); read();
    expect(auto.fights).toBe(2);
    // Taken back and something else done, past as many parts as it had, and none of them the same.
    c.undo(mark); read();
    await perform('go(t__high,t__flutes)'); read();
    for (let i = 0; i < 4; i++) { await perform('wait'); }
    read();
    return out;
  }
  private static readonly met = new WeakSet<object>();
}
describe('the record, read while a command is under way', () => {
  it('is reckoned from as if never read before, at every moment', async () => {
    const all = await Readings.played(() => true), moments = Object.keys(all).map(Number);
    expect(moments).toHaveLength(8);
    for (const m of moments) { expect([m, all[m]]).toEqual([m, (await Readings.played(x => x === m))[m]!]); }
    // And read in the midst of a command, or after it, and not again until it was taken back and the record grown past
    // it: the entry last read is no longer where it was, though the record is no shorter.
    const last = moments.at(-1)!;
    for (const m of [2, 3, 4]) {
      const read = await Readings.played(x => x === m || x === last);
      expect([m, read[last]]).toEqual([m, all[last]]);
    }
  });
});
// A journey's later legs are marked on the record's own entries, whoever the client (the mark set on what the client
// gave back had reached the record from the page's host alone): one decision to what counts them (LedUnchosen).
describe('a journey\'s legs in the record', () => {
  it('are marked after the first, by a session\'s own journey, and are not written', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room outdoors.
      Place lane "the lane" is room outdoors.
      Place ford "the ford" is room outdoors.
      Passage gate "the gate" is path between yard and lane.
      Passage bank "the bank" is path between lane and ford.
      Company party "You" of 1 at yard.
      Goal false.`, { horizon: [] }), s = t.session;
    for (const id of ['go(t__gate,t__lane)', 'go(t__bank,t__ford)']) { await t.perform(id); }
    await s.command({ key: 'travel:t__yard' });
    const kept = t.campaign.history;
    expect(kept.map(e => JourneyLeg.is(e))).toEqual([false, false, false, true]);
    expect(Object.isFrozen(kept.at(-1))).toBe(true);
    expect(JSON.stringify(kept)).not.toContain('journey-leg');
  });
});
