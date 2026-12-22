import { afterEach, describe, expect, it } from 'bun:test';
import { type Entity, EntityIndex, ModuleWriter, type Change } from 'kyr-lang';
import { HostTransitions } from '../../src/campaign/host-transitions';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { EventDelta } from '../../src/campaign/event-delta';
import { JoinedCheck } from '../../src/campaign/joined-check';
import { PlaySession } from '../../src/session/play-session';
import { KeptGame } from '../../web/engine/kept-game';
import { Tiny } from '../support/tiny';

// Who and what an ordinary command brings into the world as itself (World.introduce; OR-10482, its fourth step): in the
// command's delta and its history, there after a save and in a game kept in the browser, gone when the command is
// undone, and asked after by the world's own queries. A thing given of a kind is one, by the language as it is; a room
// and the way to it are brought by an effect the spec declares (Mason), since no author's form asks for one yet.
class Mason {
  static readonly yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 1, 0 outdoors.
  Passage ramp "the ramp" is path between yard and lane taking 1 minutes.
  Company party "You" of 1 at yard.
  Person ama "Ama" at yard { Role "a mason". Peaceable. }
  Topic light with ama "Ask Ama for a light" when true {
    Says "'Have it,' says Ama.". On discuss { Give lantern to actor. }
  }
  Topic back with ama "Give Ama her light back" when true {
    Says "'So soon?' says Ama.". On discuss { Spend lantern from actor. }
  }
  Relation dug(place).
  Query onward(from: place, to: place) means connects(?way, from, to).
  Action dig "Dig a cellar" at yard { Requires not dug(yard). Time 1.
    On success { Assert dug(yard). } Result "It is dug.". }
  Goal false.`;
  // A module of its own to come with it, as a country does.
  static readonly nook = new OverlayBundleSource(NodeBundleSource.shared, {
    'nook/module.json': JSON.stringify({ version: 1, source: 'nook.kyr', rules: ['world'] }),
    'nook/nook.kyr': 'Module nook "A nook" {\n  Place nook "a nook" is room.\n  Goal false.\n}' });
  static readonly cellar: Entity = { id: 't__cellar', type: 'place', name: 'the new cellar',
    space: { kind: 'room', shelter: 'underground' } };
  static readonly steps: Entity = { id: 't__steps', type: 'passage', name: 'the new steps' };
  static readonly facts: readonly Change[] = [['connects', 't__steps', 't__yard', 't__cellar'],
    ['connects', 't__steps', 't__cellar', 't__yard'], ['passageKind', 't__steps', 'way_path'],
    ['indoors', 't__cellar']].map(([name, ...args]) => ({ kind: 'assert', call: ModuleWriter.call(name!, ...args) }));
  // What the act does beside what its author wrote: the cellar, and the steps down to it.
  private static readonly apply = HostTransitions.apply;
  static working(come: readonly Entity[] = [this.cellar, this.steps]) {
    HostTransitions.apply = (world, action, schema, success) => {
      const done = Mason.apply.call(HostTransitions, world, action, schema, success);
      return action.schema === 't__dig' && success ? done.introduce(come, Mason.facts) : done;
    };
  }
  static done() { HostTransitions.apply = this.apply; }
  static start(): Promise<Tiny> { return Tiny.start(this.yard, { horizon: ['belongings'] }); }
  static act(s: PlaySession, of: string): string { return s.campaign.offered().find(o => o.id.startsWith(of))!.id; }
  // A topic put to Ama, talk opened with her first where it is not open.
  static async ask(s: PlaySession, topic: string) {
    for (const act of s.campaign.offered().some(o => o.id.startsWith(topic)) ? [topic] : ['talk_to', topic]) {
      await s.command({ key: this.act(s, act), quiet: true, unsealed: true });
    }
  }
  static dig(s: PlaySession) { return s.command({ key: this.act(s, 't__dig'), quiet: true, unsealed: true }); }
  static has(s: PlaySession, id: string): boolean {
    return EntityIndex.of(s.campaign.module.entities).byId.has(id);
  }
  // Whether the world says one can go on from the yard to the cellar: by the query its author wrote.
  static onward(s: PlaySession): boolean {
    return s.campaign.world.test(ModuleWriter.call('t__onward', 't__yard', 't__cellar'));
  }
  static again(s: PlaySession): PlaySession { return PlaySession.resume(JSON.parse(JSON.stringify(s.checkpoint()))); }
}
describe('a room and a passage brought into the world by a command', () => {
  afterEach(() => { Mason.done(); });
  it('are in its delta, are asked after by a query, and are gone into', async () => {
    const t = await Mason.start(), s = t.session, module = s.campaign.module, whole = JoinedCheck.counts.whole;
    Mason.working();
    expect(Mason.onward(s)).toBe(false);
    const done = await Mason.dig(s);
    expect(done.delta.introduced).toEqual([Mason.cellar, Mason.steps]);
    expect(done.delta.installed).toBeUndefined();
    expect(done.delta.changes.filter(c => c.name === 'connects').map(c => c.args[2]).sort())
      .toEqual(['t__cellar', 't__yard']);
    expect([Mason.onward(s), s.campaign.world.module === s.campaign.module]).toEqual([true, true]);
    // The module it came into is as it was, and the whole of it was not checked again.
    expect([module.entities.some(e => e.id === 't__cellar'), JoinedCheck.held(s.campaign.module),
      JoinedCheck.counts.whole]).toEqual([false, true, whole]);
    const down = s.campaign.offered().find(o => o.bindings?.destination === 't__cellar')!;
    await s.command({ key: down.id, quiet: true, unsealed: true });
    expect(s.campaign.world.one('at', 'party')).toBe('t__cellar');
  });
  it('are there in a game saved and taken up again, whose history says they came', async () => {
    const t = await Mason.start(), s = t.session;
    Mason.working(); await Mason.dig(s);
    const again = Mason.again(s);
    expect(again.canonical()).toBe(s.canonical());
    expect([Mason.has(again, 't__cellar'), Mason.onward(again)]).toEqual([true, true]);
    expect(EventDelta.of(again.campaign.history.at(-1)!)).toEqual(EventDelta.of(s.campaign.history.at(-1)!));
    expect(again.campaign.history.at(-1)!.introduced).toEqual([Mason.cellar, Mason.steps]);
  });
  it('are gone when it is undone, and back when it is done again or replayed', async () => {
    const t = await Mason.start(), s = t.session, before = s.canonical(), { module } = s.campaign;
    Mason.working();
    const mark = s.mark(), act = Mason.act(s, 't__dig');
    await Mason.dig(s);
    const after = s.campaign.world.key(), steps = s.transcript.steps;
    s.retract(mark, act);
    expect([s.canonical() === before, s.campaign.module === module, Mason.has(s, 't__cellar'), Mason.onward(s)])
      .toEqual([true, true, false, false]);
    await Mason.dig(s);
    expect([s.campaign.world.key() === after, Mason.has(s, 't__steps'), Mason.onward(s)]).toEqual([true, true, true]);
    const other = (await Mason.start()).session;
    await other.replay(steps);
    expect(other.canonical()).toBe(s.canonical());
  });
  it('are said apart from what an installation brings by the same command, whose entities are its own to say', async () => {
    const t = await Mason.start(), s = t.session, before = s.canonical(), mark = s.mark(), act = Mason.act(s, 't__dig');
    const whole = JoinedCheck.counts.whole;
    s.extend({ expand: c => c.install({ id: 'nook', bundle: Mason.nook.resolve('nook/module.json') }, Mason.nook) });
    Mason.working();
    const { delta } = await Mason.dig(s);
    expect([delta.installed, delta.introduced]).toEqual([['nook'], [Mason.cellar, Mason.steps]]);
    expect(['nook__nook', 't__cellar'].map(id => Mason.has(s, id))).toEqual([true, true]);
    // What joined after is checked for itself alone, as it was before anyone came so.
    expect(JoinedCheck.counts.whole).toBe(whole);
    expect(Mason.again(s).canonical()).toBe(s.canonical());
    s.retract(mark, act);
    expect(s.canonical()).toBe(before);
  });
  it('undo the whole command where one of them cannot be', async () => {
    const t = await Mason.start(), s = t.session, before = s.canonical();
    Mason.working([{ ...Mason.cellar, space: { kind: 'room', parent: 't__moat' } }, Mason.steps]);
    await expect(Mason.dig(s)).rejects.toThrow('t__cellar is of t__moat, which is no place');
    Mason.working([{ ...Mason.cellar, space: { kind: 'plane', parent: 't__yard' } }, Mason.steps]);
    await expect(Mason.dig(s)).rejects.toThrow('A plane cannot be contained by a place');
    expect(s.canonical()).toBe(before);
  });
  it('are kept beside the world a browser keeps once, which is not written again for them', async () => {
    const t = await Mason.start(), s = t.session, world = KeptGame.keyed(s.checkpoint(true));
    Mason.working(); await Mason.dig(s);
    const checkpoint = s.checkpoint(true);
    expect(KeptGame.still(world, checkpoint)).toBe(true);
    const state = JSON.parse(JSON.stringify(KeptGame.split(checkpoint, world, [], s.campaign.world)));
    expect(state.checkpoint.save.introduced).toEqual([Mason.cellar, Mason.steps]);
    const whole = KeptGame.join(state, JSON.parse(world.text)), again = PlaySession.resume(whole.checkpoint);
    expect([again.canonical() === s.canonical(), Mason.onward(again)]).toEqual([true, true]);
    // Taken up again, the world it was opened with is the one kept still, and they the state's (OR-10494).
    const taken = KeptGame.taken(state.world, JSON.parse(world.text), again.checkpoint(true).save);
    await again.command({ key: Mason.act(again, 'wait'), quiet: true, unsealed: true });
    const next = again.checkpoint(true);
    expect(KeptGame.still(taken, next)).toBe(true);
    expect(KeptGame.split(next, taken, []).checkpoint.save.introduced).toEqual([Mason.cellar, Mason.steps]);
  });
});
describe('a thing given of a kind', () => {
  it('comes into the world by the command that gives it, and is gone with it', async () => {
    const t = await Mason.start(), s = t.session, { module } = s.campaign, mark = s.mark();
    const n = module.entities.length;
    await Mason.ask(s, 't__light');
    const came = EventDelta.of(s.campaign.history.at(-1)!).introduced;
    expect(came).toEqual([{ id: 'lantern_given1', type: 'item', name: 'a lantern' }]);
    expect([Mason.has(s, 'lantern_given1'), module.entities.length]).toEqual([true, n]);
    expect(s.campaign.world.one('itemKind', 'lantern_given1')).toBe('lantern');
    expect(Mason.again(s).canonical()).toBe(s.canonical());
    // Used up, and another given: that is another, of another name (OR-10493).
    await Mason.ask(s, 't__back'); await Mason.ask(s, 't__light');
    expect(EventDelta.of(s.campaign.history.at(-1)!).introduced?.map(e => e.id)).toEqual(['lantern_given2']);
    s.retract(mark, 't__light');
    expect([Mason.has(s, 'lantern_given1'), s.campaign.module === module]).toEqual([false, true]);
  });
  // Told by what people carried alone, the second took the name of the first, set down, which was gone from where it
  // lay (OR-10493).
  it('is another where one like it lies on the ground, and the first lies where it was set down', async () => {
    const s = (await Mason.start()).session;
    const held = () => s.campaign.world.related('ownedItem').map(r => r.args[0]!).filter(id => id.startsWith('lantern_'));
    await Mason.ask(s, 't__light');
    await s.command({ key: Mason.act(s, 'put_item(party,lantern_given1'), quiet: true, unsealed: true });
    expect([held(), s.campaign.world.one('at', 'lantern_given1')]).toEqual([[], 't__yard']);
    await Mason.ask(s, 't__light');
    expect([held(), s.campaign.world.one('at', 'lantern_given1')]).toEqual([['lantern_given2'], 't__yard']);
  });
});
