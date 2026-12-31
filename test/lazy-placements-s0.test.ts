import { describe, expect, it } from 'bun:test';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PendingPlacements } from '../src/campaign/pending-placements';
import { PlayTool } from '../src/cli/play-tool';
import { PresenterNode } from '../src/presentation/presenter-graph';
import { ProcessNeeds, type Waited } from '../src/process/process-needs';
import { Creation } from '../web/engine/creation';
import { DrawnWorld } from '../src/composition/drawn-world';
import { PlaySession } from '../src/session/play-session';
import { LazyProof } from './support/lazy-proof';
import { WalkedFaces } from './support/walked-faces';
import { Played } from './support/played';

// s0 begun eagerly and lazily (PendingPlacements, lazy-provinces.md's proof on a world): the lazy life installs none
// of the first country's placements its scenarios let wait (the factors, the players, the brood, the tower, the
// arcology, the howe, the keep, the fellowship and the road to the abbey, their words anchored by OR-1821, all two
// hexes or more from the first inn; the walk, which eats at the inns of four towns wherever the company is, waits only
// to its day, where the first frame is waited for, and is installed here: OR-13906; the circus, the den and the drover,
// marked too, are near enough or imported, and installed), each of them fit to wait (PendingPlacements.unfit: no one of
// theirs acting on goals that ask after the company, no pressure, nothing said wherever the company is); two hundred
// hours in the first town are
// the same to the company in both lives, step by step; and at 0, 30, 100 and 200 hours each held back, taken up then
// in a copy of the lazy life, holds what the world installed whole holds, caught up through the watches it waited, its
// people by their planner (CampaignTick.caughtUp, OR-1822: the brood's Garth has burnt the hollow out by the hundredth
// hour, and the howe's levy is dead after its raid by the two hundredth). Two s0 starts and their walk: CI's, not the
// push lane's.
const seed = 's0', source = NodeBundleSource.shared, marks = [0, 30, 100, 200];
class LazyS0 {
  static start(lazy: boolean): Promise<PlaySession> {
    const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior', rolled: Creation.rolled(seed, 'warrior') }];
    return DrawnWorld.start(seed, { party, origin: 'wanderer', ...lazy ? { lazy: true } : {} }, source);
  }
  // Each held back taken up in a copy of the lazy life (so that the life goes on holding them), against the eager.
  static async taken(eager: PlaySession, lazy: PlaySession, hours: number) {
    const copy = PlaySession.resume(lazy.checkpoint());
    for (const p of [...PendingPlacements.held(copy.campaign)]) {
      const ids = p.requests.map(r => r.id);
      await PendingPlacements.needed(copy.campaign, ids, source);
      expect([hours, p.id, LazyProof.owned(copy.campaign, ids)])
        .toEqual([hours, p.id, LazyProof.owned(eager.campaign, ids)]);
    }
    expect(PendingPlacements.held(copy.campaign)).toEqual([]);
  }
}
describe('s0, its far placements held back', () => {
  it('installs none of them, is the same to the company meanwhile, and each is, taken up, what it would have been', async () => {
    const eager = await LazyS0.start(false), lazy = await LazyS0.start(true);
    const held = PendingPlacements.held(lazy.campaign).map(p => p.id);
    // Those who tell of the raiders in the inns further on wait too, however many inns the world drew them in.
    const teller = /^raidersWord\d+Teller\d+$/, tellers = held.filter(id => teller.test(id));
    expect(held.filter(id => !teller.test(id))).toEqual(['factors', 'players', 'broodhollow', 'unquiettower',
      'arcology', 'boundhowe', 'silentlord', 'fellowship', 'greatabbey']);
    expect(tellers).toEqual(eager.campaign.installed.filter(id => teller.test(id)));
    expect(tellers.length).toBeGreaterThan(0);
    expect(lazy.campaign.installed.filter(id => LazyProof.pending(lazy.campaign).includes(id))).toEqual([]);
    for (const p of PendingPlacements.held(lazy.campaign)) {
      expect([p.id, PendingPlacements.unfit(eager.campaign, p.requests.map(r => r.id))]).toEqual([p.id, []]);
    }
    expect(LazyProof.seen(lazy)).toEqual(LazyProof.seen(eager));
    for (let h = 0; h <= marks.at(-1)!; h++) {
      if (marks.includes(h)) { await LazyS0.taken(eager, lazy, h); }
      if (h === marks.at(-1)) { break; }
      const a = await Played.perform(eager, 'wait_hour(party)'), b = await Played.perform(lazy, 'wait_hour(party)');
      expect([h, LazyProof.seen(lazy, b)]).toEqual([h, LazyProof.seen(eager, a)]);
    }
    expect(PendingPlacements.held(lazy.campaign).map(p => p.id)).toEqual(held);
  }, 600000);
});

// Every face the golden walk shows is the same whether its far placements are held back and taken up late or the
// world is installed whole, and no one's face changes on the way (OR-8742: the traveller recruited in the first
// taproom had changed face when the tinkers far off were taken up, Sittings painting the placed people a placement
// brought before every unplaced one met earlier). A placement that may wait is painted after everyone else, from what
// they leave (PendingPlacements.mayWait, the state's `waits`). Two walks of the golden walk, Iscoed's (kept in this
// file, beside s0's, so that no new file starts a whole world): CI's, not the push lane's.
// And the far kits that may wait (KitManifest.lazy, OR-7850: the tinkers of the other towns, 6 to 21 hexes off)
// are held back from the golden walk's life, each fit to wait in the world installed whole; the walk is
// the same to the company step by step, its rows, its words and its faces; and each taken up on the way (at s5 and
// s4) holds, at the walk's end, what the world installed whole holds of it, caught up through the watches it waited.
// So do the two who tell of the raiders' hold in the inns of s5 and s4 (14 and 19 hexes off), each held apart from the
// hold and its folk (a placement's word apart from its body, Placement.tellers): they hold no one, so are not among
// those that may wait for the paintings, and each is its one module.
describe('the golden walk held back and whole', () => {
  // The walk held back, walked once for both.
  let held: ReturnType<typeof WalkedFaces.of> | undefined;
  const heldBack = () => held ??= WalkedFaces.of(false);
  it('is the same to the company, every face one, each placement taken up what it would have been', async () => {
    const lazy = await heldBack(), whole = await WalkedFaces.of(true);
    const kits = ['tinker5', 'tinker1', 'tinker2', 'tinker3'], tellers = ['raidersWord1Teller1', 'raidersWord1Teller2'];
    expect(lazy.waits).toEqual(whole.waits);
    expect(lazy.waits).toEqual(expect.arrayContaining(['unquiettower', 'den2', ...kits]));
    expect(lazy.held).toEqual(expect.arrayContaining([...kits, ...tellers]));
    expect(whole.held).toEqual([]);
    const modules = (id: string) => PendingPlacements.waits(whole.session.campaign).find(w => w.id === id)?.modules
      ?? (tellers.includes(id) ? [id] : []);
    for (const id of lazy.held) {
      expect([id, PendingPlacements.unfit(whole.session.campaign, modules(id))]).toEqual([id, []]);
    }
    expect(Object.keys(lazy.faces).length).toBeGreaterThan(40);
    expect(Object.entries(lazy.faces).filter(([, f]) => f.length > 1)).toEqual([]);
    expect(lazy.faces).toEqual(whole.faces);
    lazy.steps.forEach((step, i) => expect([i, step]).toEqual([i, whole.steps[i]]));
    const still = new Set(PendingPlacements.held(lazy.session.campaign).map(p => p.id));
    const taken = lazy.held.filter(id => !still.has(id));
    expect(taken).toEqual(expect.arrayContaining(['tinker2', 'tinker3', ...tellers]));
    for (const id of taken) {
      expect([id, LazyProof.owned(lazy.session.campaign, modules(id))])
        .toEqual([id, LazyProof.owned(whole.session.campaign, modules(id))]);
    }
  }, 300000);
  // What is near held through the first frame too (OR-7850), as the page begins a life: its first frame reads none of
  // it, and it is taken up by the session's own step before the first command that needs any of it
  // (PendingPlacements.needs, OR-7850: here the way out of the adit, where none of it stands, the walk's first eleven
  // acts done before it), in the world's order (the page's between frames); the walk the same life, what the company
  // could know at every step and its record byte for byte. Its people are painted after everyone else, as a far
  // placement's (PendingPlacements.mayWait), so the faces are its own, and no one's changes on the way. With them the
  // first town's goings-on (the pans, the sea-gate, the evening, the shore) and the raiders' hold, which wait only
  // through the first frame (LazyUnit.frame), their tellers apart. The howe, the arcology and the tolled road (whose
  // keepers buy an inn's bread wherever the company is, from the first night: OR-13906) wait on past the first act
  // to the day their first hook may fire (ScenarioManifest.due, OR-9360), or until a place each binds is where the
  // company stands or an act offered goes; and the price on the raiders, whose rules fire only where the company is,
  // until that alone (KitManifest.due 'neared', OR-9513).
  it('holds what is near through the first frame, and is the same life', async () => {
    const lazy = await heldBack(), framed = await WalkedFaces.of('frame');
    const near = ['factors', 'iscoedpans', 'iscoedgate', 'iscoedevening', 'iscoedshore', 'den', 'collegerider', 'raiders',
      'tinker4'],
      due = ['arcology', 'boundhowe', 'price', 'toll'], first = 'take-up:';
    expect(framed.held).toEqual(expect.arrayContaining([...near, ...due, ...lazy.held]));
    const steps = framed.session.transcript.steps.map(s => s.command);
    const taking = steps.findIndex(c => c.startsWith(first));
    expect([steps.slice(0, 2), steps[taking - 1]]).toEqual([['light_item(region__party_1__torch)',
      'take_item(adit__bait,region__member_party_1)'], 'go(adit__end_of_the_old_drift,region__s1_adit_mouth)']);
    // What is held to its day comes with it where that is needed there too, or later, before the command that would
    // read it (OR-9360): the same life.
    const later = steps.slice(taking).filter(c => c.startsWith(first)).flatMap(c => c.slice(first.length).split(','));
    expect(steps[taking]!.slice(first.length).split(',')).toEqual(expect.arrayContaining(near));
    expect(later).toEqual(expect.arrayContaining(due));
    expect(Object.keys(framed.faces).sort()).toEqual(Object.keys(lazy.faces).sort());
    expect(Object.entries(framed.faces).filter(([, f]) => f.length > 1)).toEqual([]);
    const known = (steps: unknown[]): unknown[][] => steps.map(s => [(s as unknown[])[0], (s as unknown[])[2]]);
    const was = known(lazy.steps);
    known(framed.steps).forEach((step, i) => expect([i, ...step]).toEqual([i, ...was[i] ?? []]));
    expect(JSON.stringify(framed.session.campaign.history)).toBe(JSON.stringify(lazy.session.campaign.history));
  }, 300000);
});
// A drawn country's stories taken up one after another, the page asked for after each: every reading kept over a join
// (OR-13895) is what it is worked out afresh, the ways and what bars them by the nodes' oracle, and what every aim
// waits on by a copy of the module that was joined from none.
const said = ({ calls, toward }: Waited) => JSON.stringify([calls, [...toward]]);
describe('the readings kept as stories come into a country', () => {
  it('are those of the country read afresh', async () => {
    const o = PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna', '--frame']);
    const { session } = (await PlayTool.start(o)).journey;
    session.framed();
    let was = new Map<string, Waited>(), kept = 0;
    PresenterNode.oracle = true;
    try {
      for (const { id } of [...PendingPlacements.held(session.campaign)]) {
        await session.command({ key: `take-up:${id}` });
        const { module } = session.campaign, fresh = { ...module }, now = new Map<string, Waited>();
        for (const aim of module.objectives ?? []) {
          const waits = ProcessNeeds.of(module, aim, 'down');
          expect([aim.id, said(waits)]).toEqual([aim.id, said(ProcessNeeds.of(fresh, aim, 'down'))]);
          kept += Number(was.get(aim.id) === waits);
          now.set(aim.id, waits);
        }
        was = now;
        session.framed();
      }
    } finally { PresenterNode.oracle = false; }
    expect(kept).toBeGreaterThan(was.size * 10);
  }, 300000);
});
