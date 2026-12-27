import { describe, expect, it, spyOn } from 'bun:test';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PendingPlacements } from '../src/campaign/pending-placements';
import { PlaySession } from '../src/session/play-session';
import { OverlayBundleSource } from '../src/campaign/overlay-bundle-source';
import { KyrLint } from '../src/cli/kyr-lint';
import { LazyProof } from './support/lazy-proof';
import { Digest } from '../src/session/digest';
import { ReadsOracle } from '../src/campaign/reads-oracle';
import { RuleWakes } from '../src/campaign/rule-wakes';
import { Costs } from '../src/costs';
import { Composition } from '../src/world/compose/composition';
import { Played } from './support/played';
import { EngineTakeUp } from '../web/engine/engine-take-up';

// A placement held back until the company nears it reaches, as it is first neared, the state the same world installed
// whole has there (PendingPlacements; lazy-provinces.md's proof, on its cheapest rung). Lowmouth and Farholm, ten hexes
// apart on one land: the drover's story on Lowmouth green (near where the company begins, so never held back) and the
// fever on Farholm green (held back). The same commands played in both worlds: at every step the company is where it
// was, offered the same rows, told the same words and the same itself; and on Farholm green, where the lazy world takes
// the fever up, it holds what the eager world's fever holds, its people and its facts. A game kept on the road, before
// the fever is taken up, takes it up on coming in as the game never kept does; and its transcript replays to the same
// digests. Taken up late, the fever is caught up: its rules run through the watches it was held back for
// (CampaignTick.caughtUp). The bell on Farholm green (OR-1821) is held back with it: its noon toll on the second day is
// heard only within Farholm and its ringer's nod waits on the company, so nothing of it is said at Lowmouth in either
// world, and taken up it has tolled at the same watch. Its twin with the toll unanchored is what neither the lint nor
// PendingPlacements.unfit lets wait: the one census (CampaignTick.heardAnywhere). The fold on Farholm green is held
// back too (OR-1822): its shepherd acts on a goal of his own, out onto the green on the second morning to burn the old
// hay, and taken up he is caught up by his planner over the watches waited, where the world installed whole has him.
// And a lookout climbed (the taproom's high window, which shows Farholm) takes up what is held back there, as nearing
// does.
const root = 'test/fixtures/lazy-placements', seed = 'lazy', source = NodeBundleSource.shared;
const held = ['fever', 'bell', 'fold'];
// Two days and more on Lowmouth green first: the fever has taken the child on Farholm green at the second dawn (its
// lost_child, at the fortieth hour, an hour before first light) by the time the company comes in, in both worlds.
const waits = Array<string>(64).fill('wait_hour(party)');
const walk = [...waits, 'go(party,home__green_road,home__green,home__road)', 'wait_hour(party)',
  'go(party,home__road_far,home__road,home__far_green)', 'wait_hour(party)'];
class Lazily {
  static async start(lazy: boolean | 'frame'): Promise<PlaySession> {
    const s = await PlaySession.start(`${root}/world.campaign.json`, seed, source, lazy ? { lazy } : {});
    return this.extended(s);
  }
  static extended(s: PlaySession): PlaySession {
    return s.extend({ expand: c => PendingPlacements.nearing(c, source),
      due: (c, toward) => PendingPlacements.due(c, toward),
      takeUp: (c, ids, stop) => PendingPlacements.takeUp(c, ids, source, stop) });
  }
}
describe('a placement held back until it is neared', () => {
  it('is, when first neared, what the world installed whole holds there, and nothing else differs', async () => {
    const eager = await Lazily.start(false), lazy = await Lazily.start(true);
    expect([LazyProof.pending(eager.campaign), LazyProof.pending(lazy.campaign)]).toEqual([[], held]);
    expect(lazy.campaign.installed.filter(id => held.includes(id))).toEqual([]);
    expect(PendingPlacements.unfit(eager.campaign, held)).toEqual([]);
    expect(LazyProof.seen(lazy)).toEqual(LazyProof.seen(eager));
    // Held back, they put nothing into the world: no one acting, no rule, nothing the company could know, no row.
    const nothing = { actors: [], rules: [], entities: [], facts: [], measures: [], rows: [] };
    expect(LazyProof.contributed(lazy.campaign, held)).toEqual(nothing);
    expect(LazyProof.contributed(eager.campaign, held)).not.toEqual(nothing);
    const pending: string[][] = [];
    for (const command of walk) {
      const a = await Played.perform(eager, command), b = await Played.perform(lazy, command);
      expect([command, LazyProof.seen(lazy, b)]).toEqual([command, LazyProof.seen(eager, a)]);
      pending.push(LazyProof.pending(lazy.campaign));
      if (pending.at(-1)!.length) {
        expect([command, LazyProof.contributed(lazy.campaign, pending.at(-1)!)]).toEqual([command, nothing]);
        continue;
      }
      expect(LazyProof.owned(lazy.campaign, held)).toEqual(LazyProof.owned(eager.campaign, held));
    }
    // Held back until the company came in to Farholm green, and taken up there, the watch recorded.
    expect(pending).toEqual([...waits.map(() => held), held, held, [], []]);
    expect(LazyProof.owned(lazy.campaign, ['bell']).facts).toEqual(expect.arrayContaining(['bell__nodded()', 'bell__tolled()']));
    expect(LazyProof.owned(lazy.campaign, ['fever']).entities.length).toBeGreaterThan(2);
    expect(LazyProof.owned(lazy.campaign, ['fever']).facts).toContain('fever__lost(fever__mother)');
    expect(LazyProof.owned(lazy.campaign, ['fold']).facts).toEqual(expect.arrayContaining(['fold__restless()',
      'state(fold__hay, fold__burnt)']));
    expect(lazy.campaign.world.one('at', 'fold__shepherd')).toBe('home__far_green');
    const at = lazy.campaign.history.at(-2)!.elapsed;
    expect(PendingPlacements.neared(lazy.campaign)).toEqual(held.map(id => ({ id, at })));
  }, 30000);
  // Taken up, its modules joined to the world: the world's rules held idle before are held across the join where
  // nothing they read was written (RuleWakes.joined, OR-127), not asked afresh as each settles; the full computation
  // the oracle, every rule passed over solved afresh behind (ReadsOracle), from the walk's first step to its last.
  // Held through the first frame too (Assembly.lazy 'frame', as the page begins a life: OR-7850), the drover on the
  // green the company begins on is taken up before the first frame, which reads him (PendingPlacements.framed): the
  // same first frame and the same walk as the world installed whole, the far ones held as ever.
  it('is taken up before the first frame where that frame reads it, held through it as near', async () => {
    const eager = await Lazily.start(false), framed = await Lazily.start('frame');
    expect(LazyProof.pending(framed.campaign)).toEqual(held);
    expect(PendingPlacements.soon(framed.campaign)).toEqual([]);
    expect(PendingPlacements.neared(framed.campaign)).toEqual([{ id: 'drover', at: 0 }]);
    expect(LazyProof.seen(framed)).toEqual(LazyProof.seen(eager));
    for (const command of walk.slice(-4)) {
      const a = await Played.perform(eager, command), b = await Played.perform(framed, command);
      expect([command, LazyProof.seen(framed, b)]).toEqual([command, LazyProof.seen(eager, a)]);
    }
  }, 30000);
  it('holds the rules idle before it across its join, each held to the full computation', async () => {
    const lazy = await Lazily.start(true), descends = spyOn(RuleWakes, 'descends');
    try {
      await ReadsOracle.during(async () => { for (const command of walk) { await Played.perform(lazy, command); } });
      expect(LazyProof.pending(lazy.campaign)).toEqual([]);
      expect(descends.mock.results.filter(r => r.value === true).length).toBeGreaterThan(50);
      expect(ReadsOracle.checked.rules).toBeGreaterThan(1000);
    } finally { descends.mockRestore(); }
  }, 30000);
  // Taken up between frames (OR-6680): the session's own step, take-up:<ids>, taken where the company comes within two
  // hexes of it (as a page's host takes it while the player reads), so that the command that comes near finds it in
  // the world. At every step what the world installed whole has; its transcript holds the step, and replays to the
  // same digests; and played without the step (a transcript kept before, a runner), the same world comes of it.
  it('taken up between frames by a step of its own, is what the world whole holds, and replays so', async () => {
    const eager = await Lazily.start(false), lazy = await Lazily.start(true);
    const taken: string[] = [], projected: number[] = [];
    for (const command of walk) {
      const mark = Costs.mark();
      if (await lazy.takeUp()) {
        taken.push(lazy.transcript.steps.at(-1)!.command);
        projected.push(Costs.since(mark).project?.n ?? 0);
      }
      const a = await Played.perform(eager, command), b = await Played.perform(lazy, command);
      expect([command, LazyProof.seen(lazy, b)]).toEqual([command, LazyProof.seen(eager, a)]);
    }
    expect(taken.length).toBeGreaterThan(0);
    expect(taken.every(t => t.startsWith('take-up:'))).toBe(true);
    // Placements due at one boundary taken up as one batch, everyone projected once after it (OR-9362; the owner's
    // review of 21 December, item 5.2 and 5.3), never once a placement.
    expect(taken.some(t => t.split(',').length > 1)).toBe(true);
    expect(projected).toEqual(taken.map(() => 1));
    expect(LazyProof.pending(lazy.campaign)).toEqual([]);
    expect(LazyProof.owned(lazy.campaign, held)).toEqual(LazyProof.owned(eager.campaign, held));
    // Replayed where the step stands, the same digests at every step.
    const again = await Lazily.start(true);
    await again.replay(lazy.transcript.steps);
    expect(again.transcript.steps.map(s => s.digest)).toEqual(lazy.transcript.steps.map(s => s.digest));
    // Without the step: what the command that comes near takes up after it, the same world at the end.
    const without = await Lazily.start(true);
    for (const command of walk) { await Played.perform(without, command); }
    expect(LazyProof.owned(without.campaign, held)).toEqual(LazyProof.owned(lazy.campaign, held));
    expect(without.transcript.steps.some(s => s.command.startsWith('take-up:'))).toBe(false);
  }, 30000);
  // Given up for a command pressed meanwhile (EngineTakeUp.yieldTo): the step stopped at its next module, the world put
  // back as it was, no step kept; the command that comes near takes it up as before, the same world.
  it('is put back whole where its taking up between frames is given up for a command', async () => {
    const lazy = await Lazily.start(true), eager = await Lazily.start(false);
    let given = 0;
    for (const command of walk) {
      const before = Digest.of(lazy.campaign), steps = lazy.transcript.steps.length;
      const stopped = await lazy.takeUp([], () => true)
        .then(() => false, (e: Error) => e.message === PendingPlacements.stopped);
      if (stopped) {
        given++;
        expect([Digest.of(lazy.campaign), lazy.transcript.steps.length]).toEqual([before, steps]);
      }
      const a = await Played.perform(eager, command), b = await Played.perform(lazy, command);
      expect([command, LazyProof.seen(lazy, b)]).toEqual([command, LazyProof.seen(eager, a)]);
    }
    expect(given).toBeGreaterThan(0);
    expect(LazyProof.owned(lazy.campaign, held)).toEqual(LazyProof.owned(eager.campaign, held));
  }, 30000);
  // As the page takes it up: a press made in the midst of it is heard at its next module, not after the last (OR-9363:
  // each asked whether one had been made, and none gave the loop a turn to hear it).
  it('is given up for a press made while the page is taking it up', async () => {
    const lazy = await Lazily.start(true), up = new EngineTakeUp(() => ({ toward: [] }), () => undefined);
    let heard = 0;
    for (const command of walk) {
      const before = Digest.of(lazy.campaign), taking = up.run(lazy);
      await new Promise(resolve => { setTimeout(resolve, 0); });
      const under = !!up.under;
      await up.yieldTo(command);
      const taken = await taking;
      if (under && !taken) { heard++; expect(Digest.of(lazy.campaign)).toBe(before); }
      expect([command, under && taken]).toEqual([command, false]);
      await Played.perform(lazy, command);
    }
    expect(heard).toBeGreaterThan(0);
  }, 30000);
  it('is taken up when an earned instrument shows its place, a lookout climbed, as the world installed whole has it', async () => {
    const eager = await Lazily.start(false), lazy = await Lazily.start(true);
    const climb = [...waits.slice(0, 40), 'go(party,home__green_taproom,home__green,home__taproom)', 'wait_hour(party)'];
    for (const command of climb) {
      const a = await Played.perform(eager, command), b = await Played.perform(lazy, command);
      expect([command, LazyProof.seen(lazy, b)]).toEqual([command, LazyProof.seen(eager, a)]);
    }
    expect(lazy.campaign.world.test({ kind: 'call', name: 'witnessed', args: ['party', 'home__farholm_seen'] })).toBe(true);
    expect(LazyProof.pending(lazy.campaign)).toEqual([]);
    expect(LazyProof.owned(lazy.campaign, held)).toEqual(LazyProof.owned(eager.campaign, held));
    const at = lazy.campaign.history.at(-2)!.elapsed;
    expect(PendingPlacements.neared(lazy.campaign)).toEqual(held.map(id => ({ id, at })));
  }, 30000);
  it('is held back in a game kept, and taken up on coming in, as in the game never kept; its record replays', async () => {
    const lazy = await Lazily.start(true);
    for (const command of walk.slice(0, -2)) { await Played.perform(lazy, command); }
    const kept = Lazily.extended(PlaySession.resume(lazy.checkpoint()));
    expect(LazyProof.pending(kept.campaign)).toEqual(held);
    for (const command of walk.slice(-2)) { await Played.perform(lazy, command); await Played.perform(kept, command); }
    expect(LazyProof.owned(kept.campaign, held)).toEqual(LazyProof.owned(lazy.campaign, held));
    expect(kept.transcript.steps.map(s => s.digest)).toEqual(lazy.transcript.steps.map(s => s.digest));
    // Its record the same, in the order the world holds it: the game kept takes it up at its slot (KeptJoins).
    expect(JSON.stringify(kept.campaign.history)).toBe(JSON.stringify(lazy.campaign.history));
    const again = await Lazily.start(true);
    await again.replay(lazy.transcript.steps);
    expect(again.transcript.steps.map(s => s.digest)).toEqual(lazy.transcript.steps.map(s => s.digest));
  }, 30000);
  it('is unfit to wait, by the lint and by the world alike, where a rule of its own is heard anywhere', async () => {
    const twin = new OverlayBundleSource(source, { [`${root}/bell/bell.kyr`]:
      (await source.read(`${root}/bell/bell.kyr`)).replace('Rule tolls heard within town when', 'Rule tolls when') });
    const s = await PlaySession.start(`${root}/world.campaign.json`, seed, twin);
    expect(PendingPlacements.unfit(s.campaign, ['bell'])).toEqual(['bell__tolls is heard anywhere']);
    const found = await KyrLint.campaign(twin.resolve(`${root}/world.campaign.json`), twin);
    expect(found.filter(f => f.check === 'everywhere').map(f => f.message.split(' ')[0])).toEqual(['bell__tolls']);
  }, 30000);
});
describe('a placement held near with no day', () => {
  // Held near past the first act, no day given ('neared', OR-9513: the toll-road's and the price on the raiders', whose
  // rules fire only where the company is): the world begun as if on Farholm green (its manifest's start), so the fever,
  // the bell and the fold lie near. The first frame takes none of them up: the fever binds the road a way from
  // Lowmouth green goes to, which the frame tells by the road alone (re-pinned on purpose, OR-7850: it had been made
  // before it), and is taken up as soon as that frame is told. The bell and the fold are held on past the first act,
  // through the sixty-four hours on Lowmouth green, until a way offered goes to a place each binds; taken up between
  // frames then, what the world installed whole holds, step by step; a game kept meanwhile holds them as they are, and
  // its record replays.
  it('waits until it is come to, and is what the world whole holds', async () => {
    const file = source.resolve(`${root}/world.campaign.json`);
    const manifest = JSON.parse(await source.read(file)) as { lazy: { id: string }[] };
    const near = new OverlayBundleSource(source, { [file]: JSON.stringify({ ...manifest, start: 'home__far_green',
      lazy: manifest.lazy.filter(u => held.includes(u.id)).map(u => ({ ...u, due: 'neared' })) }) });
    const start = async (lazy: boolean) => (await PlaySession.start(file, seed, near, lazy ? { lazy: 'frame' } : {}))
      .extend({ expand: c => PendingPlacements.nearing(c, near), due: (c, toward) => PendingPlacements.due(c, toward),
        takeUp: (c, ids, stop) => PendingPlacements.takeUp(c, ids, near, stop) });
    const eager = await start(false), lazy = await start(true);
    const later = ['bell', 'fold'];
    expect(PendingPlacements.neared(lazy.campaign)).toEqual([]);
    expect(PendingPlacements.held(lazy.campaign).map(p => [p.id, p.due])).toEqual(held.map(id => [id, 'neared']));
    expect(PendingPlacements.soon(lazy.campaign)).toEqual([]);
    expect(LazyProof.seen(lazy)).toEqual(LazyProof.seen(eager));
    const taken: [number, string][] = [];
    for (const [i, command] of walk.entries()) {
      if (await lazy.takeUp()) { taken.push([i, lazy.transcript.steps.at(-1)!.command]); }
      const a = await Played.perform(eager, command), b = await Played.perform(lazy, command);
      expect([command, LazyProof.seen(lazy, b)]).toEqual([command, LazyProof.seen(eager, a)]);
      if (i === waits.length) {
        const kept = PlaySession.resume(JSON.parse(JSON.stringify(lazy.checkpoint())) as ReturnType<PlaySession['checkpoint']>);
        expect(PendingPlacements.held(kept.campaign).map(p => p.due)).toEqual(later.map(() => 'neared'));
      }
    }
    // The two held through the sixty-four hours, taken up once a way to Farholm green was offered.
    expect(taken.map(([, t]) => t)).toEqual(['take-up:fever', `take-up:${later.join(',')}`]);
    expect([taken[0]![0], taken[1]![0] > waits.length]).toEqual([0, true]);
    expect(LazyProof.owned(lazy.campaign, held)).toEqual(LazyProof.owned(eager.campaign, held));
    const again = await start(true);
    await again.replay(lazy.transcript.steps);
    expect(again.transcript.steps.map(x => x.digest)).toEqual(lazy.transcript.steps.map(x => x.digest));
    // A kit's placement says it as a scenario's does (KitManifest.due): the price on the raiders, waiting only through
    // the first frame, its teller apart, and the toll.
    const placed = (id: string, lazy: true | 'frame', tellers: string[] = []) => ({ kit: id, id, bindings: {},
      choices: {}, entities: {}, modules: [{ id, bundle: '' }, ...tellers.map(t => ({ id: t, bundle: '' }))], lazy,
      due: 'neared' as const, ...tellers.length ? { tellers } : {} });
    expect(Composition.waiting([placed('price', 'frame', ['priceWord']), placed('toll', true)]).lazy).toEqual([
      { id: 'price', frame: true, modules: ['price'], due: 'neared' }, { id: 'priceWord', modules: ['priceWord'], word: true },
      { id: 'toll', modules: ['toll'], due: 'neared' }]);
  }, 30000);
});
