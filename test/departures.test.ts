import { beforeAll, describe, expect, it } from 'bun:test';
import { QuantityExpeditions, type Trip } from '../scripts/quantity/expeditions';
import type { PlaySession } from '../src/session/play-session';

// A return changes the next departure (OR-2053; the seventh review, 28 November: "nothing tests that each expedition's
// return changes the decision topology of the next departure, only that five expeditions happen"; the owner's
// archaeology of 21 December, A06: "returning to town must not simply restore the original narrative equilibrium").
// Five expeditions of the quantity gate's careful player on the reference seed s0 and on s4, each departure read as it
// sets out (Watch.on): for every return, what of the next departure differs because of the trip before it, by kind,
// read from the world's own record of the company and the town.
// - route: a place below made sure (passages.kyr's secured), gone down to from the town in one act;
// - company: who travels with it; capability: a level gained; preparation: what it set out carrying;
// - standing: what the town's people hold of it (standing, gratitude, the Company's deeds and rank, a job done);
// - danger: a band below it is forewarned of, or the bands able below; knowledge: a fact newly known.
// Read 21 December: every return names one, the later ones thinly (s0's fourth and s4's fourth by danger and knowledge
// alone: nothing in the town answers them); the board chalked the first level's stair head at the first return and
// never again. Now (OR-9342) each return from a level with a way on down that the board has not chalked is met by
// its keeper's chalk, and the next departure goes down to it in one act. About a minute and a half, two lives of five
// expeditions: CI's suite and the night's.
// And on s2 (27 December, OR-12304), whose company was turned back at the foot of the stair by the same band, trip
// after trip: it had set out again as it had come, the town with nothing to say of it (a return of eight had been let
// by here until then). Each such return is answered at the inn before the next departure: how the band is gone in on,
// and, sent back by it again, the Company's old hand for half her hire.
interface Departure { secured: Set<string>; company: string[]; levels: string; facts: Set<string>; bands: number;
  unanswered: string[] }
interface Life { seed: string; trips: Trip[]; departures: Departure[]; told: string[] }
const below = (s: PlaySession) => s.campaign.module.entities.filter(e => e.id.startsWith('region__s1_ud_')
  && s.campaign.world.test({ kind: 'call', name: 'secured', args: [e.id] })).map(e => e.id);
const facts = (s: PlaySession) => {
  const w = s.campaign.world, out = new Set<string>();
  for (const name of ['grateful', 'forewarned', 'knows', 'willing', 'onTheHouse']) {
    for (const r of w.relates(name) ? w.related(name) : []) { out.add(`${name}(${r.args.join(',')})`); }
  }
  for (const name of ['standingWith', 'deedsFor', 'rankIn']) {
    for (const m of w.measures(name) ? w.measured(name) : []) { out.add(`${name}(${m.call.args.join(',')})=${m.value}`); }
  }
  return out;
};
const depart = (s: PlaySession): Departure => {
  const r = s.campaign.readout, us = r.partyIds.flatMap(x => r.creatures.filter(c => c.id === x));
  return { secured: new Set(below(s)), company: us.map(c => c.name).sort(), levels: us.map(c => c.base.level).join(','),
    facts: facts(s), bands: s.campaign.module.entities.filter(e => e.type === 'group' && e.id.startsWith('region__s1_ud_')
      && s.campaign.world.test({ kind: 'call', name: 'able', args: [e.id] })).length,
    // While whoever keeps the inn holds the Company's news of a first return, that is said alone, and the band waits
    // its turn (bonds.kyr's hearsSent).
    unanswered: s.campaign.world.test({ kind: 'call', name: 'holdsNews', args: ['region__s1_innkeeper'] }) ? []
      : s.campaign.world.related('sentBack').map(x => x.args[1]!) };
};
// What differs at the next departure, by kind.
const differs = (a: Departure, b: Departure, trip: Trip, last: Trip): string[] => {
  const added = [...b.facts].filter(f => !a.facts.has(f));
  return [...[...b.secured].some(p => !a.secured.has(p)) ? ['route'] : [],
    ...a.company.join() !== b.company.join() ? ['company'] : [], ...a.levels !== b.levels ? ['capability'] : [],
    ...trip.prepared.join() !== last.prepared.join() ? ['preparation'] : [],
    ...added.some(f => /^(standingWith|grateful|deedsFor|rankIn|willing|onTheHouse)\(/.test(f)) ? ['standing'] : [],
    ...added.some(f => f.startsWith('forewarned(')) || a.bands !== b.bands ? ['danger'] : [],
    ...added.some(f => f.startsWith('knows(party,')) ? ['knowledge'] : []];
};
const lives: Life[] = [];
beforeAll(async () => {
  for (const seed of ['s0', 's4', 's2']) {
    const departures: Departure[] = [];
    const trips = await QuantityExpeditions.run(5, { grammar: true }, seed, {
      start() { /* read at each departure */ }, on(s) { departures.push(depart(s)); return true; } });
    const told = QuantityExpeditions.session!.campaign.history.flatMap(e => (e.perceptions ?? [])
      .filter(p => p.kind === 'event').map(p => p.text));
    lives.push({ seed, trips, departures, told });
  }
}, 600_000);
describe('a return to the first town', () => {
  it('changes the next departure, every one of four, and names how', () => {
    // A company that falls has no next departure: s0's, on its fourth expedition, in the long gallery of the second
    // level (25 December, the levels held at their gates: OR-11176; seven more of the reference seeds make all five).
    expect(lives.map(l => l.trips.length >= 4)).toEqual(lives.map(() => true));
    expect(Math.max(...lives.map(l => l.trips.length))).toBe(5);
    for (const l of lives) {
      for (let k = 1; k < l.trips.length; k++) {
        const kinds = differs(l.departures[k - 1]!, l.departures[k]!, l.trips[k]!, l.trips[k - 1]!);
        expect([l.seed, k, kinds.length > 0]).toEqual([l.seed, k, true]);
      }
    }
  });
  it('sent back by who stands in the way, is answered before the next departure', () => {
    expect(lives.flatMap(l => l.departures.flatMap(d => d.unanswered))).toEqual([]);
    const again = (l: Life) => l.told.some(x => /^'So it was .+ again,'/.test(x));
    const sent = lives.filter(l => l.told.some(x => x.includes('sent you back,')));
    // Some life is sent back by a band and told how to go in on it, and is not sent back by that band again: what the
    // town says is of use. (28 December, OR-13005: none of these three is now sent back twice by one band, s2 among
    // them; the hand at half her hire, which this had asked of one of them, is test/small/sent-back's.)
    expect(sent.some(l => !again(l))).toBe(true);
    for (const l of lives.filter(again)) {
      // Named the first time and answered; and the second, a hand is offered whom the company could pay.
      expect(sent).toContain(l);
      expect(new Set(l.departures.map(d => d.company.length)).size).toBeGreaterThan(1);
    }
  });
  it('from deeper than the board has chalked, sets the next out to it in one act', () => {
    // A life that came home from below the first level and set out again has a place below made sure that its first
    // departure had not; and one of them a place its second had not (the first return's chalk): on s0 0, 0, 2, 2, 2.
    // It had been asked of both lives, whatever they reached; s4's now reaches the second level on its fifth trip
    // (26 December, OR-11896: a pull in its first room), and sets out no sixth time.
    const deeper = lives.filter(l => l.trips.slice(0, -1).some(t => t.approach.deepest > 0));
    const routes = deeper.map(l => l.departures.map(d => d.secured.size));
    expect(routes.length).toBeGreaterThan(0);
    expect(routes.map(r => Math.max(...r) > r[0]!)).toEqual(routes.map(() => true));
    expect(routes.some(r => Math.max(...r) > (r[1] ?? 0))).toBe(true);
  });
});
