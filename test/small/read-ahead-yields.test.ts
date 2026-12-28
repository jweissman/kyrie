import { describe, expect, it, spyOn } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';
import { EngineTakeUp } from '../../web/engine/engine-take-up';
import { Supposed } from '../../src/campaign/supposed';
import { PlayerView } from '../../src/presentation/player-view';
import { CampaignGrounding } from '../../src/campaign/campaign-grounding';
import { ReadsOracle } from '../../src/campaign/reads-oracle';
import { Twins } from '../support/twins';
import { AttentionReads } from '../../src/presentation/attention-reads';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenModel } from '../../src/ui/screen-model';
import { HexBoundary } from '../../src/hex-boundary';
import { JoinOrder } from '../../src/campaign/join-order';
import type { PlaySession } from '../../src/session/play-session';

// What the next page reads is worked out while the player reads, a step at a time (OR-7614): in one piece it had kept a
// press waiting half a second after a country was taken up. A press heard after a step leaves the rest to it; with
// none, everyone the world holds has their painting before a page shows any of them (OR-5350).
describe('what the next page reads, worked out ahead', () => {
  const yard = 'Place aheadyard "the yard" is room outdoors. Company party "You" of 1 at aheadyard.';
  // The world's first holdings just taken up (PlaySession.soon), and nothing charged.
  const taken = (s: PlaySession) => ({ campaign: s.campaign, told: s.told, soon: () => Promise.resolve(true),
    first: () => new Set(), charging: () => () => undefined }) as unknown as PlaySession;
  const watched = () => ({ ready: spyOn(AttentionReads, 'ready'), cast: spyOn(EngineTakeUp, 'cast'),
    built: spyOn(ScreenModel, 'build'), told: spyOn(Narrator, 'leaf'), doors: spyOn(HexBoundary, 'ready'),
    names: spyOn(EngineTakeUp, 'sorted'), order: spyOn(JoinOrder, 'ahead') });
  it('is all read where no one presses, the casting among it', async () => {
    const t = await Tiny.start(yard, { horizon: [] }), seen = watched();
    try {
      await new EngineTakeUp(() => ({ toward: [] }), () => undefined).soon(taken(t.session));
      expect(Object.values(seen).map(x => x.mock.calls.length > 0)).toEqual(Object.values(seen).map(() => true));
    } finally { Object.values(seen).forEach(x => { x.mockRestore(); }); }
  });
  it('stops after the step under way where one is pressed', async () => {
    const t = await Tiny.start(yard, { horizon: [] }), seen = watched();
    try {
      const up = new EngineTakeUp(() => ({ toward: [] }), () => undefined), reading = up.soon(taken(t.session));
      while (!seen.ready.mock.calls.length) { await new Promise(r => { setTimeout(r, 0); }); }
      await up.yieldTo(); await reading;
      expect([seen.built, seen.told, seen.order].filter(x => x.mock.calls.length)).toEqual([]);
    } finally { Object.values(seen).forEach(x => { x.mockRestore(); }); }
  });
  // What is come near is taken up a module at a time, each asking first whether a press was made: heard only where the
  // asking gives the loop a turn, since the installs wait for nothing but each other (OR-9363: none did).
  it('hears a press between two modules of what is come near', async () => {
    const t = await Tiny.start(yard, { horizon: [] }), up = new EngineTakeUp(() => ({ toward: [] }), () => undefined);
    let modules = 0;
    const near = { ...taken(t.session), takeUp: async (_: readonly string[], stop: () => Promise<boolean>) => {
      while (modules < 200) { if (await stop()) { return false; } modules++; }
      return true;
    } } as unknown as PlaySession;
    const taking = up.run(near);
    setImmediate(() => { void up.yieldTo('go'); });
    expect(await taking).toBe(false);
    expect(modules).toBeLessThan(200);
  });
  // The reading a while after a page (EngineTakeUp.at) goes a step at a time as well: in one piece, with everyone's
  // painting in it, a press had waited a tenth of a second and more behind it (OR-10803).
  it('a while after a page, gives way to a press between two steps', async () => {
    const t = await Tiny.start(yard, { horizon: [] }), grace = EngineTakeUp.grace, done: string[] = [];
    const cast = spyOn(EngineTakeUp, 'cast').mockImplementation(function* () {
      for (const step of ['one', 'two', 'three']) { done.push(step); yield; }
    });
    EngineTakeUp.grace = 0;
    try {
      const up = new EngineTakeUp(() => ({ toward: [] }), () => undefined);
      up.at(taken(t.session));
      while (!done.length) { await new Promise(r => { setTimeout(r, 0); }); }
      await up.yieldTo();
      await new Promise(r => { setTimeout(r, 20); });
      expect(done).toEqual(['one']);
    } finally { EngineTakeUp.grace = grace; cast.mockRestore(); }
  });
  // Asked while something is still being taken up, it goes on once that is done (OR-12321). It had been dropped, and
  // nothing asked it again before the next press.
  it('a while after a page, waits for what is being taken up and then goes on', async () => {
    const t = await Tiny.start(yard, { horizon: [] }), { grace } = EngineTakeUp, session = taken(t.session);
    const up = new EngineTakeUp(() => ({ toward: [] }), () => undefined);
    const run = spyOn(up, 'run').mockImplementation(() => Promise.resolve(false));
    const { promise, resolve } = Promise.withResolvers<void>();
    session.soon = () => promise;
    EngineTakeUp.grace = 0;
    try {
      const taking = up.soon(session);
      up.at(session);
      await new Promise(r => { setTimeout(r, 20); });
      expect(run.mock.calls.length).toBe(0);
      resolve(); await taking;
      await new Promise(r => { setTimeout(r, 50); });
      expect(run.mock.calls.length).toBe(1);
    } finally { EngineTakeUp.grace = grace; }
  });
  // And the page of each way on nobody has walked, and that the page has a row for, is read as if the company stood
  // where it leads (OR-5350, OR-13110; what it comes to is test/small/page-ahead's): once for each place,
  // and what is offered there when it comes is what a cold grounding gives, none of it held from the step supposed.
  it('asks once what is offered where each way not yet walked leads, and the step finds it as it is', async () => {
    const t = await Tiny.start(`${yard} Place aheadbarn "the barn" is room indoors.
      Passage aheaddoor "a door" is path between aheadyard and aheadbarn.
      Item aheadpail "a pail" is torch at aheadbarn.`, { horizon: ['inhabitants', 'belongings'] });
    new Runner(t.session).said();
    const ahead = spyOn(PlayerView, 'observe'), c = t.campaign, ids = () => c.offered().map(o => o.id);
    try {
      const up = new EngineTakeUp(() => ({ toward: [] }), () => undefined), session = taken(t.session);
      await up.soon(session); await up.soon(session);
      const supposed = new Set(ahead.mock.calls.flatMap(([at]) => at instanceof Supposed ? [at] : []));
      expect([...supposed].map(at => at.world.one('at', 'party'))).toEqual(['t__aheadbarn']);
      const here = ids();
      expect(here).toEqual(await Twins.afresh(() => CampaignGrounding.cold(c).map(o => o.id)));
      await ReadsOracle.during(async () => {
        await t.perform(here.find(id => id.includes('aheadbarn'))!);
        expect(ids()).not.toEqual(here);
        expect(ids()).toEqual(await Twins.afresh(() => CampaignGrounding.cold(c).map(o => o.id)));
      });
    } finally { ahead.mockRestore(); }
  });
});
