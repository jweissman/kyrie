import { afterEach, describe, expect, it } from 'bun:test';
import { EntityIndex, ModuleParser } from 'kyr-lang';
import type { Campaign } from '../../../src/campaign/campaign';
import { ModuleInstallations } from '../../../src/campaign/module-installations';
import { Construction } from '../../../src/ports/construction';
import { PlaySession } from '../../../src/session/play-session';
import { Tiny } from '../../../test/support/tiny';
import { Planner, Soundness, WorldOps } from '../src';
import { Keep } from './keep';
import { KyrSide } from './kyr-side';

// A mason's act, as an author writes it: what it builds is a slot of the keep's own plan.
const yard = `Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.
  Kind plot. Entity chamber9: plot "a chamber more".
  Action raise(actor: group, plot: plot, site: place) "Raise {plot}" {
    Requires able(actor) and at(actor, site) and not raised(plot). Cost 0. Time 1. Result "The masons raise it.".
    Resolve build(site, plot). On success { Assert raised(plot). } }
  Relation raised(plot).`;
const plan = Keep.plan({ from: 't__yard' }), room = 'keep__ground__chamber9';
const has = (c: Campaign, id: string) => EntityIndex.of(c.module.entities).byId.has(id);
const started = async () => {
  const t = await Tiny.start(yard, { own: true, horizon: [], night: 'none' }), c = t.campaign;
  const built = Planner.within(c.world, plan);
  c.commitWorld(WorldOps.apply(built.world, [...KyrSide.ways(id => has(c, id)), ...KyrSide.clothed(built.ops)]).world);
  Construction.given = (world, [, what]) => {
    const more = Planner.elaborate(world, plan, { at: 'keep__ground', slot: 'chamber', named: what!.replace(/^t__/, '') });
    return more.ok ? WorldOps.apply(more.world, KyrSide.clothed(more.ops)).world : more.trace.refusals().at(-1)!;
  };
  return t;
};
describe('one room added in play by the planner that built the house', () => {
  afterEach(() => { Construction.given = undefined; });
  it('is a command\'s own delta, checked, kept, undone and walked into', async () => {
    const t = await started(), s = t.session, c = t.campaign, before = c.world, module = c.module;
    const act = c.offered().find(a => a.schema === 't__raise')!;
    const parse = ModuleParser.parseWithin; let parsed = 0;
    ModuleParser.parseWithin = (...a) => { parsed++; return parse.apply(ModuleParser, a); };
    const mark = s.mark(), done = await s.command({ key: act.id }).finally(() => { ModuleParser.parseWithin = parse; });
    expect([parsed, done.receipt?.outcome]).toEqual([0, 'success']);
    // The command's delta has the fact it asserts and what it built, and says who came.
    expect(done.delta.changes.filter(x => x.name === 'connects').map(x => x.args)).toHaveLength(2);
    expect(done.delta.relations.has('t__raised')).toBe(true);
    expect(done.delta.introduced?.map(e => e.id)).toEqual([room, 'slot_chamber9', `${room}__way`, `${room}__way__wall`]);
    expect([has(c, room), Soundness.of(c.world, 'keep', plan)]).toEqual([true, []]);
    ModuleInstallations.check(c.module, c.world);
    // Kept and taken up again, it is the same game, and is walked into.
    const again = PlaySession.resume(JSON.parse(JSON.stringify(s.checkpoint())));
    expect([again.canonical() === s.canonical(), has(again.campaign, room)]).toEqual([true, true]);
    const go = async (to: string) => {
      const a = again.campaign.offered().find(x => x.bindings?.destination === to);
      expect([to, !!a]).toEqual([to, true]); await again.command({ key: a!.id });
    };
    const host = again.campaign.world.related('connects', `${room}__way`)[0]!.args[1]!;
    await go('keep__ground__landing'); if (host !== 'keep__ground__landing') { await go(host); } await go(room);
    expect(again.campaign.world.one('at', 'party')).toBe(room);
    // Undone, nothing of it is left.
    s.retract(mark, act.id);
    expect([c.module === module, c.world.key() === before.key(), has(c, room)]).toEqual([true, true, false]);
  });
  it('is refused whole where it cannot be', async () => {
    const t = await started(), c = t.campaign, act = c.offered().find(a => a.schema === 't__raise')!;
    Construction.given = world => Planner.elaborate(world, plan, { at: 'keep__ground', slot: 'turret', named: 'turret' }).trace.refusals().at(-1)!;
    const key = c.world.key();
    await expect(t.session.command({ key: act.id })).rejects.toThrow('Cannot build t__yard, t__chamber9: keep__ground: keep__ground has no slot turret');
    expect(c.world.key()).toBe(key);
  });
});
