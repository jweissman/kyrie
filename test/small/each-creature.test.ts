import { describe, expect, it } from 'bun:test';
import type { Creature } from '../../src/creature';
import type { CreatureStore } from '../../src/creature-store';
import type { Campaign } from '../../src/campaign/campaign';
import { PlaySession } from '../../src/session/play-session';
import { Digest } from '../../src/session/digest';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// An hour waited reads the bodies it moves and no others (OR-12938). Each command's digest had read every creature's
// health, level and experience, and each watch had asked everyone whose condition runs on, once anyone's record had
// changed: 392 creatures on a1 and 506 on s0. What each comes to is what reading every one of them comes to
// (EachCreature), after a command, a body hurt, an undoing, a copy played on beside it and a game opened again; the
// records kept before are played again to the same digests (test/save-restore-loop, test/small/start-snapshots).
const barn = `
  Place lane "the lane" is room outdoors.
  Place barn "the barn" is room.
  Passage door "the barn door" is path between lane and barn.
  Company party "You" of 3 at lane.
  Person rats "the rats" at barn { Role "rats, fat and bold". Species rat. Numbers 12. Level 1. Lair barn. }
  Initially Assert unlit(lane).
  Goal false.`;
const party = ['Ama', 'Bryn', 'Cato'].map(name => ({ name, raceId: 'human', classId: 'warrior' }));
// One life, its torch lit, and a copy of it for each spec.
let life: Promise<PlaySession> | undefined;
const lit = async () => {
  const t = await Tiny.start(barn, { party, horizon: ['inhabitants', 'services'], unread: true });
  await t.perform('light_item(t__party_1__torch)');
  return t.session;
};
const begun = async () => (await (life ??= lit())).copy();
const storeOf = (c: Campaign) => (c as unknown as { creatures: CreatureStore }).creatures;
// The bodies' part of a digest, every creature read.
const whole = (c: Campaign) => {
  let hash = 2166136261;
  for (const { id, state, base } of c.readout.creatures) {
    for (const x of `${id}:${state.hp}:${base.level}:${state.experience};`) {
      hash = Math.imul(hash ^ x.charCodeAt(0), 16777619);
    }
  }
  return (hash >>> 0).toString(36);
};
const taken = (c: Campaign) => Digest.of(c).split('.').at(-1);
const hurt = (c: Campaign, id: string, change: (x: Creature) => void) => {
  const store = storeOf(c), lease = store.acquire([id]);
  try { change(lease.creatures[0]!); store.commit(lease, lease.creatures); } finally { store.release(lease); }
};
// Whose health, level, conditions or things are asked while something is done, the company's own aside: each record
// lent through a watch on it from the turn before (first), so that all that is kept is kept of the records lent.
const read = async (c: Campaign, first: () => Promise<unknown>, work: () => Promise<unknown>) => {
  const store = storeOf(c) as unknown as { records: Map<string, Creature>; listed?: unknown };
  const asked = new Set<string>();
  const lain = [...store.records].filter(([id]) => !c.readout.partyIds.includes(id));
  const lent = (of: Creature) => new Proxy(of, { get: (x, k) => {
    if (k === 'state' || k === 'base') { asked.add(x.id); }
    return Reflect.get(x, k) as unknown;
  } });
  const lay = (as: (x: Creature) => Creature) => {
    for (const [id, x] of lain) { store.records.set(id, as(x)); }
    delete store.listed;
  };
  lay(lent);
  try { await first(); asked.clear(); await work(); } finally { lay(x => x); }
  return [...asked];
};

describe('what an hour waited reads of the creatures there are', () => {
  it('is nobody it does not move, and the torch burns down as it did', async () => {
    const t = await begun(), rats = t.campaign.readout.creatures.length - party.length;
    const torch = () => t.campaign.readout.creatures.flatMap(x => x.state.conditions.map(s => s.remaining));
    const before = torch();
    expect(before.length).toBe(1);
    expect(rats).toBe(12);
    expect(await read(t.campaign, () => Played.perform(t, 'wait'), () => Played.perform(t, 'wait'))).toEqual([]);
    expect(torch()).not.toEqual(before);
    expect(taken(t.campaign)).toBe(whole(t.campaign));
  });
  it('comes to what reading everyone does, whatever is done to them', async () => {
    const t = await begun(), c = t.campaign, rat = c.readout.creatures.at(-1)!.id;
    const all = [taken(c)], held = (of: Campaign) => { all.push(taken(of)); expect(taken(of)).toBe(whole(of)); };
    const mark = c.mark(); hurt(c, rat, x => { x.state.hp--; }); held(c);
    c.undo(mark); held(c);
    expect(all[2]).toBe(all[0]);
    expect(all[1]).not.toBe(all[0]);
    // A copy played on beside it, each asked in turn.
    const beside = t.copy();
    hurt(beside.campaign, rat, x => { x.state.experience += 5; });
    for (const of of [beside.campaign, c, beside.campaign]) { held(of); }
    const opened = PlaySession.resume(structuredClone(t.checkpoint()), { trusted: true });
    held(opened.campaign);
  });
  it('counts whoever a lasting condition comes upon, from the watch it does', async () => {
    const t = await begun(), c = t.campaign, rat = c.readout.creatures.at(-1)!.id;
    const mine = c.readout.creatures[0]!.state.conditions[0]!;
    await Played.perform(t, 'wait');
    const asleep = { ...structuredClone(mine), id: 'asleep', clock: 'world-time' as const, remaining: 9 };
    hurt(c, rat, x => { x.state.conditions = [asleep]; });
    await Played.perform(t, 'wait');
    expect(c.readout.creatures.at(-1)!.state.conditions.map(s => s.remaining)).toEqual([8]);
  });
});

// A thing is one person's, and of the kind it was, whoever's records are written (ItemOwners, OR-12938): asked at a
// commit of what those committed hold, against whose everything is, kept as the records are written, where the things
// of every creature had been gathered again. What it lets by and what it refuses are what gathering them all says.
const stored = async () => storeOf((await begun()).campaign);
const commit = (store: CreatureStore, ids: string[], change: (cs: Creature[]) => void) => {
  const lease = store.acquire(ids);
  try { change(lease.creatures); store.commit(lease, lease.creatures); return 'kept'; }
  catch (error) { return (error as Error).message; } finally { store.release(lease); }
};
const loot = (c: Creature) => c.state.inventory!.find(i => !i.equipped)!;
const given = ([from, to]: Creature[]) => {
  const thing = loot(from!);
  from!.state.inventory = from!.state.inventory!.filter(i => i.id !== thing.id); to!.state.inventory!.push(thing);
};

describe('whose a thing is', () => {
  it('moves with it, from one to the next to the next', async () => {
    const store = await stored(), [a, b, c] = [...store.ids] as [string, string, string];
    const thing = loot(store.peek(a)).id;
    const whose = () => store.live.filter(x => x.state.inventory!.some(i => i.id === thing));
    expect(commit(store, [a, b], given)).toBe('kept');
    expect(whose().map(x => x.id)).toEqual([b]);
    expect(commit(store, [b, c], ([from, to]) => {
      const i = from!.state.inventory!.findIndex(x => x.id === thing);
      to!.state.inventory!.push(...from!.state.inventory!.splice(i, 1));
    })).toBe('kept');
    expect(whose().map(x => x.id)).toEqual([c]);
    // Gone from the first, and so free for anyone to be given again only while nobody has it.
    expect(commit(store, [a], ([x]) => { x!.state.inventory!.push(structuredClone(loot(store.peek(c)))); }))
      .toBe('Item has multiple owners');
  });
  it('is one person\'s, whether both are written or one, and a refusal changes nothing', async () => {
    const store = await stored(), [a, b] = [...store.ids] as [string, string], at = store.version;
    const both = ([from, to]: Creature[]) => { to!.state.inventory!.push(structuredClone(loot(from!))); };
    expect(commit(store, [a, b], both)).toBe('Item has multiple owners');
    expect(commit(store, [b], ([to]) => { both([store.peek(a), to!]); })).toBe('Item has multiple owners');
    expect(store.version).toBe(at);
    expect(commit(store, [a, b], given)).toBe('kept');
  });
  it('and it is of the kind it was, unless its state says another', async () => {
    const store = await stored(), [a, b] = [...store.ids] as [string, string];
    const { id, definition } = loot(store.peek(a));
    const other = store.peek(a).state.inventory!.find(i => i.definition !== definition)!.definition;
    const remake = ([c]: Creature[]) => { c!.state.inventory!.find(i => i.id === id)!.definition = other; };
    expect(commit(store, [a], remake)).toBe('Cannot replace instantiated item identity');
    const lease = store.acquire([a]);
    remake(lease.creatures);
    store.commit(lease, lease.creatures, { remade: new Map([[id, other]]) }); store.release(lease);
    expect(store.peek(a).state.inventory!.find(i => i.id === id)!.definition).toBe(other);
    expect(commit(store, [a, b], given)).toBe('kept');
  });
  it('is known apart in a store and in a copy of it', async () => {
    const store = await stored(), [a, b] = [...store.ids] as [string, string], copy = store.held();
    expect(commit(copy, [a, b], given)).toBe('kept');
    expect(commit(store, [a, b], given)).toBe('kept');
    expect(commit(store, [b, a], given)).toBe('kept');
    expect(copy.live.map(c => c.state.inventory!.length)).not.toEqual(store.live.map(c => c.state.inventory!.length));
  });
});
