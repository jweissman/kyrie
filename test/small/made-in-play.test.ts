import { describe, expect, it } from 'bun:test';
import { EntityIndex, ModuleWriter, World, type Call, type Entity } from 'kyr-lang';
import type { Declared } from '../../src/installed-by';
import { EventDelta } from '../../src/record/event-delta';
import { PlaySession } from '../../src/session/play-session';
import { Tiny } from '../support/tiny';

// What an author's act makes (Make { … }, OR-10482's seventh step): a shelter raised at a camp, in the declarations a
// module makes its places, ways and things by, with nothing of it in the engine. It is in the world by the command
// that raised it: gone into, asked after by the author's own query, slept in and stripped by later acts; there after a
// save, gone when it is undone, and the same shelter when it is raised again.
class Camp {
  // One stands at the ridge from the first, declared by the module, for what is made in play to be held against.
  static readonly kyr = `
  Place camp "the camp" is room outdoors.
  Place ridge "the ridge" is room outdoors.
  Passage path "the path" is path between camp and ridge taking 1 minutes.
  Place old "a lean-to" is room within ridge indoors.
  Passage old_flap "the canvas flap" between ridge and old.
  Thing old_hearth "a ring of stones" at old { }
  Company party "You" of 1 at camp.
  Relation shelters(place, place).
  Relation slept(group, place).
  Query roofed(ground: place) means shelters(?roof, ground).
  Initially Assert shelters(old, ridge).
  Action raise "Raise a lean-to" at camp { Time 60.
    On success { Make {
      Place lean "a lean-to" is room within camp indoors.
      Passage flap "the canvas flap" between camp and lean.
      Thing hearth "a ring of stones" at lean { }
      Assert shelters(lean, camp).
    } }
    Result "Poles, canvas, turf. It will keep the rain off.". }
  Action lie(actor: group, roof: place) "Lie up in {roof}" {
    Requires at(actor, roof) and shelters(roof, camp) and not slept(actor, roof). Time 60.
    On success { Assert slept(actor, roof). } Result "You sleep, and wake dry.". }
  Action strip(actor: group, roof: place, site: place) "Strip the turf from {roof}" {
    Requires at(actor, site) and shelters(roof, site). Time 10.
    On success { Retract shelters(roof, site). } Result "The sky shows through the poles.". }
  Goal false.`;
  static tiny(): Promise<Tiny> { return Tiny.start(this.kyr, { horizon: ['probing'] }); }
  static async start(): Promise<PlaySession> { return (await this.tiny()).session; }
  static able(s: PlaySession, of: string): string[] {
    return s.campaign.offered().filter(o => o.id.startsWith(of)).map(o => o.id);
  }
  static async act(s: PlaySession, of: string) {
    return s.command({ key: this.able(s, of)[0]!, quiet: true, unsealed: true });
  }
  static roofed(s: PlaySession): boolean { return s.campaign.world.test(ModuleWriter.call('t__roofed', 't__camp')); }
  static made(what: string, time: number): string { return `t__raise_made__${what}__party__t__camp__${time}`; }
  static has(s: PlaySession, id: string): boolean { return EntityIndex.of(s.campaign.module.entities).byId.has(id); }
  // Every fact and number that names one of these, each written by the name given it.
  static of(world: World, names: Record<string, string>): string[] {
    const said = (c: Call) => World.format({ ...c, args: c.args.map(a => names[a] ?? a) });
    const about = (c: Call) => Object.entries(names).some(([id, name]) => name !== 'ground' && c.args.includes(id));
    return [...world.view.relations.filter(about).map(said),
      ...world.view.measures.filter(m => about(m.call)).map(m => `${said(m.call)}=${m.value}`)].sort();
  }
}
describe('what an act makes', () => {
  it('is in the world by the command that made it, asked after by a query, and gone into', async () => {
    const t = await Camp.tiny(), s = t.session;
    expect([Camp.roofed(s), Camp.able(s, 't__lie')]).toEqual([false, []]);
    await t.play('Raise a lean-to');
    expect(EventDelta.of(s.campaign.history.at(-1)!).introduced?.map(e => [e.id, e.type, e.name])).toEqual([[Camp.made('lean', 1), 'place', 'a lean-to'],
      [Camp.made('flap', 1), 'passage', 'the canvas flap'], [Camp.made('hearth', 1), 'thing', 'a ring of stones']]);
    expect(Camp.roofed(s)).toBe(true);
    await t.play('To a lean-to');
    expect(s.campaign.world.one('at', 'party')).toBe(Camp.made('lean', 1));
    // A later act is for it, and does what it does because it stands.
    await t.play('Lie up in a lean-to');
    expect(s.campaign.world.one('t__slept', 'party')).toBe(Camp.made('lean', 1));
  });
  it('is what it would be had the module declared it', async () => {
    const s = await Camp.start(), declared = { t__old: 'lean', t__old_flap: 'flap', t__old_hearth: 'hearth', t__ridge: 'ground' };
    const before = Camp.of(s.campaign.world, declared);
    await Camp.act(s, 't__raise');
    const made = Object.fromEntries(['lean', 'flap', 'hearth'].map(n => [Camp.made(n, 1), n]));
    expect(before.length).toBeGreaterThan(5);
    expect(Camp.of(s.campaign.world, { ...made, t__camp: 'ground' })).toEqual(before);
    // But for the name it has in its module, which what is made has none of, its own being told at its making.
    const { byId } = EntityIndex.of(s.campaign.module.entities), { declaration, ...old } = byId.get('t__old')! as Entity & Declared;
    expect(declaration).toBe('old');
    expect({ ...byId.get(Camp.made('lean', 1)), id: '', space: { ...byId.get(Camp.made('lean', 1))!.space, parent: '' } })
      .toEqual({ ...old, id: '', space: { ...byId.get('t__old')!.space, parent: '' } } as never);
  });
  it('is there in a game saved and taken up again, and told in its history', async () => {
    const s = await Camp.start();
    await Camp.act(s, 't__raise');
    const again = PlaySession.resume(JSON.parse(JSON.stringify(s.checkpoint())));
    expect([again.canonical() === s.canonical(), Camp.roofed(again), Camp.has(again, Camp.made('lean', 1))])
      .toEqual([true, true, true]);
    expect(EventDelta.of(again.campaign.history.at(-1)!)).toEqual(EventDelta.of(s.campaign.history.at(-1)!));
    // The next raised there is another, in the game taken up as in the one it was saved from.
    for (const g of [s, again]) { await Camp.act(g, 't__raise'); }
    expect([again.canonical() === s.canonical(), Camp.has(again, Camp.made('lean', 2))]).toEqual([true, true]);
  });
  it('is gone when it is undone, and is the same when it is made again or replayed', async () => {
    const s = await Camp.start(), before = s.canonical(), { module } = s.campaign, mark = s.mark();
    await Camp.act(s, 't__raise');
    const after = s.campaign.world.key(), { steps } = s.transcript;
    s.retract(mark, 't__raise');
    expect([s.canonical() === before, s.campaign.module === module, Camp.roofed(s)]).toEqual([true, true, false]);
    await Camp.act(s, 't__raise');
    expect(s.campaign.world.key()).toBe(after);
    const other = await Camp.start();
    await other.replay(steps);
    expect(other.canonical()).toBe(s.canonical());
  });
  it('is one of its own each time it is done, and one may be stripped while another keeps the rain off', async () => {
    const s = await Camp.start();
    await Camp.act(s, 't__raise'); await Camp.act(s, 't__raise');
    expect(Camp.able(s, 't__strip').length).toBe(2);
    await Camp.act(s, 't__strip');
    expect([Camp.able(s, 't__strip').length, Camp.roofed(s)]).toEqual([1, true]);
    await Camp.act(s, 't__strip');
    expect(Camp.roofed(s)).toBe(false);
  });
});
