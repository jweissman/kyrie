import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it, spyOn } from 'bun:test';
import { Discovery, ModuleCompiler } from 'kyr-lang';
import type { BundleSource } from '../../src/campaign/bundle-source';
import { JoinedCheck } from '../../src/campaign/joined-check';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { PendingPlacements } from '../../src/campaign/pending-placements';
import { PlaySession } from '../../src/session/play-session';
import { EngineStarts } from '../../web/engine/engine-starts';
import { EngineTakeUp } from '../../web/engine/engine-take-up';

// What may not be made before a new life's first frame (OR-12320): a check of what its world declares. No page reads
// one and no act does, so a life begun by the page's worker is given its first frame with none made, and each is made
// after, while the player reads. The same checks: of the same modules in the same order, the joined whole last, and
// one that fails said in the words that refuse the start of a life checked first. Only the page's worker asks it.
// Counted, never timed. Lowmouth and Farholm (test/lazy-placements), its stories held through the first frame.
const world = 'test/fixtures/lazy-placements/world.campaign.json', home = 'test/fixtures/lazy-placements/home/home.kyr';
class Checks {
  // The modules checked since the last life was begun, in order.
  static made: string[] = [];
  // A life begun, its stories taken up as the page takes them up after its first frame, and how many checks were made
  // by each.
  static async life(owes: boolean, seed: string, source: BundleSource = NodeBundleSource.shared) {
    this.made = [];
    const session = (await PlaySession.start(world, seed, source, { lazy: 'frame', owes }))
      .extend({ expand: c => PendingPlacements.nearing(c, source),
        takeUp: (c, ids, stop) => PendingPlacements.takeUp(c, ids, source, stop) });
    const framed = this.made.length;
    await session.soon();
    return { session, made: this.made, framed, taken: this.made.length };
  }
  // The country with an act that writes a relation nobody declares: nothing reads it until it is done.
  static async unsound(): Promise<BundleSource> {
    const text = await NodeBundleSource.shared.read(home);
    return new OverlayBundleSource(NodeBundleSource.shared, { [home]: text.replace(/}\s*$/,
      `  Action unsound(actor: group) "Do what cannot be done" { Requires able(actor).
    On success { Assert noSuchRelation(actor). } }\n}\n`) });
  }
}
const { validate } = ModuleCompiler.prototype, discovered = Discovery.validate.bind(Discovery);
const spies = [spyOn(ModuleCompiler.prototype, 'validate').mockImplementation(function (this: ModuleCompiler, ...a) {
  Checks.made.push(a[0].id); validate.apply(this, a);
}), spyOn(Discovery, 'validate').mockImplementation((...a) => { Checks.made.push(a[0].id); discovered(...a); })];
afterAll(() => { for (const s of spies) { s.mockRestore(); } });

describe('the checks of a life begun in the page', () => {
  it('are none before its first frame, nor as its stories are taken up, and all made after', async () => {
    const first = await Checks.life(false, 'checks-after'), after = await Checks.life(true, 'checks-after');
    expect(first.framed).toBeGreaterThan(0);
    expect({ framed: after.framed, taken: after.taken }).toEqual({ framed: 0, taken: 0 });
    Array.from(EngineTakeUp.owed(after.session));
    // The world whole is checked last (a life checked first has it checked before its stories are taken up).
    const whole = after.session.campaign.module.id, modules = (ids: string[]) => ids.filter(id => id !== whole);
    expect(modules(after.made)).toEqual(modules(first.made));
    expect(after.made.slice(-2)).toEqual([whole, whole]);
    expect(JoinedCheck.held(after.session.campaign.module)).toBe(true);
    expect(after.session.campaign.owed).toBeUndefined();
    expect(after.session.campaign.world.key()).toBe(first.session.campaign.world.key());
  }, 9000);
  it('are made a step at a time between frames, and given up for a press', async () => {
    const { session, made } = await Checks.life(true, 'checks-stepped'), grace = EngineTakeUp.grace;
    const up = new EngineTakeUp(() => ({ toward: [] }), () => undefined);
    EngineTakeUp.grace = 0;
    try {
      up.at(session);
      while (!made.length) { await up.heard(); }
      // Nothing held between two of them: a game kept meanwhile is kept (OR-12299).
      expect([session.campaign.owed !== undefined, up.under]).toEqual([true, undefined]);
      expect(session.checkpoint(true).save.state.elapsed).toBe(0);
      await up.yieldTo('wait_hour(party)');
      const pressed = made.length;
      await up.heard(20);
      expect(made.length).toBeLessThanOrEqual(pressed + 1);
      expect(session.campaign.owed).toBeDefined();
      up.at(session);
      while (session.campaign.owed) { await up.heard(); }
      expect(JoinedCheck.held(session.campaign.module)).toBe(true);
    } finally { EngineTakeUp.grace = grace; }
  }, 9000);
  it('say a fault as the start of a life checked first says it, and are red under a spec', async () => {
    const unsound = await Checks.unsound();
    const refused = await Checks.life(false, 'checks-unsound', unsound).then(() => 'begun', (e: Error) => e.message);
    expect(refused).toContain('noSuchRelation');
    const { session } = await Checks.life(true, 'checks-unsound', unsound);
    expect(() => Array.from(EngineTakeUp.owed(session))).toThrow(refused);
  }, 9000);
  it('are put off by the page\'s worker alone', () => {
    expect(EngineStarts.owes).toBe(false);
    expect(readFileSync('web/engine/engine-worker.ts', 'utf8')).toContain('EngineStarts.owes = true;');
  });
});
