import { afterEach, describe, expect, it } from 'bun:test';
import { Caches, WorldReads } from 'kyr-lang';
import { ScreenModel } from '../../src/ui/screen-model';
import { PlayerRevision } from '../../src/presentation/player-revision';
import { CharacterSheets } from '../../src/presentation/character-sheet';
import { Tiny } from '../support/tiny';
import { ReadoutReads } from '../../src/campaign/readout-reads';
import { PlayerView } from '../../src/presentation/player-view';
import type { CreatureStore } from '../../src/creature-store';
import type { Campaign } from '../../src/campaign/campaign';

// The readout stamped (the presenter graph's first prerequisite, presenter-graph-2026-12-15.md): a reading over the
// creatures, a group's members and the planners' waiting says what it read of them, and is kept while none of it has
// changed (ReadoutReads), where `campaign.readout` read everything and nothing that asked it could be kept. Its first
// reading kept is who is present where the company stands (PlayerView.present), held by the oracle: every reading held
// worked out whole beside it.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Person reeve "the reeve" at yard { Role "the reeve of the yard". }
  Goal false.`;
const store = (c: Campaign) => (c as unknown as { creatures: CreatureStore }).creatures;
const reeve = (c: Campaign) => ReadoutReads.inhabitants(c, 't__reeve')![0]!;
// One of the reeve's group hurt, as a fight's commit replaces the record (CreatureStore.commit).
const hurt = (c: Campaign, id: string) => {
  const lease = store(c).acquire([id]);
  lease.creatures[0]!.state.hp -= 1;
  lease.commit(lease.creatures);
};
const counted = () => ({ ...ReadoutReads.counted });
afterEach(() => { ReadoutReads.oracle = false; ReadoutReads.keeping = true; });

describe('the readout stamped', () => {
  it('keeps who is present across a turn that changes none of it, by the oracle', async () => {
    ReadoutReads.oracle = true;
    const t = await Tiny.start(yard, { horizon: ['inhabitants'] }), c = t.campaign;
    const first = PlayerView.observe(c).present.find(e => e.id === 't__reeve')!;
    expect(first.members?.length).toBeGreaterThan(0);
    const was = counted();
    await t.perform('wait');
    const again = PlayerView.observe(c).present.find(e => e.id === 't__reeve')!;
    expect(again).toEqual(first);
    expect(ReadoutReads.counted.held).toBeGreaterThan(was.held);
  });
  it('keeps sheets by member version and matches fresh party rows after each change (OR-10282)', async () => {
    const t = await Tiny.start(yard, { horizon: ['inhabitants'] }), c = t.campaign, id = c.partyIds[0]!;
    const rows = () => ScreenModel.build(c).party;
    const fresh = () => {
      PlayerRevision.keeping = CharacterSheets.keeping = ReadoutReads.keeping = false;
      try { return rows(); } finally { PlayerRevision.keeping = CharacterSheets.keeping = ReadoutReads.keeping = true; }
    };
    ReadoutReads.oracle = true;
    const first = rows()[0]!.sheet;
    expect(first).toBeDefined();
    for (let i = 0; i < 3; i++) {
      await t.perform('wait');
      expect(rows()[0]!.sheet).toBe(first);
      expect(rows()).toEqual(fresh());
    }
    hurt(c, reeve(c));
    expect(rows()[0]!.sheet).toBe(first);
    expect(rows()).toEqual(fresh());
    hurt(c, id);
    expect(rows()[0]!.sheet).not.toBe(first);
    expect(rows()).toEqual(fresh());
  });
  it('reads afresh where a creature it read, a group\'s members or the waiting have changed', async () => {
    const t = await Tiny.start(yard, { horizon: ['inhabitants'] }), c = t.campaign, id = reeve(c);
    let times = 0;
    const read = () => ReadoutReads.memo(c, 'hp', () => {
      times++;
      return { hp: ReadoutReads.creature(c, id)!.state.hp, of: ReadoutReads.inhabitants(c, 't__reeve')!.length,
        waiting: Object.keys(ReadoutReads.waiting(c) ?? {}).length };
    });
    const hp = read().hp;
    expect([read().hp, times]).toEqual([hp, 1]);
    hurt(c, id);
    expect([read().hp, times]).toEqual([hp - 1, 2]);
    expect([read().hp, times]).toEqual([hp - 1, 2]);
    const readout = c.readout;
    readout.inhabitants.t__reeve = [...readout.inhabitants.t__reeve!];
    expect([read().of, times]).toEqual([1, 3]);
    (c as unknown as { current: { waiting?: Record<string, number> } }).current.waiting = { 'reeve|home': 9 };
    expect([read().waiting, times]).toEqual([1, 4]);
    expect([read().waiting, times]).toEqual([1, 4]);
  });
  it('holds nothing kept in a campaign forked from it', async () => {
    const t = await Tiny.start(yard, { horizon: ['inhabitants'] }), c = t.campaign, id = reeve(c);
    let times = 0;
    const read = (of: Campaign) => ReadoutReads.memo(of, 'name', () => { times++; return ReadoutReads.creature(of, id)!.name; });
    read(c);
    const copy = (c as unknown as { fork(): Campaign }).fork();
    expect(read(copy)).toBe(read(c));
    expect(times).toBeGreaterThan(1);
  });
  // A reading of another module's world never holds, and each kept held the module it was read of: once a reading of
  // another is asked (an install, a placement taken up), those kept are let go (OR-8821: eight readings of old modules
  // had kept 47 MB over the experience gate's walk).
  it('lets go every reading kept once another module is read', async () => {
    const a = (await Tiny.start(yard, { horizon: ['inhabitants'] })).campaign;
    const b = (await Tiny.start(yard, { horizon: ['inhabitants'] })).campaign;
    const kept = () => Caches.report().find(r => r.name === 'readout readings')!.entries;
    ReadoutReads.memo(a, 'one', () => reeve(a));
    ReadoutReads.memo(a, 'two', () => reeve(a));
    expect(kept()).toBe(2);
    ReadoutReads.memo(b, 'one', () => reeve(b));
    expect(kept()).toBe(1);
  });
  it('is read as everything by a reading that keeps no readout, as readout is', async () => {
    const t = await Tiny.start(yard, { horizon: ['inhabitants'] }), c = t.campaign, id = reeve(c);
    expect(WorldReads.of(() => ReadoutReads.creature(c, id)).reads).toBeUndefined();
    expect(WorldReads.of(() => c.module.id).reads).toEqual([]);
    // Nor by one outside a keeper; a keeper within another notes its parts in it, so that the outer one is read again
    // where they change.
    expect(WorldReads.of(() => ReadoutReads.memo(c, 'within', () => ReadoutReads.creature(c, id)!.name)).reads)
      .toBeUndefined();
    let inner = 0;
    const outer = () => ReadoutReads.memo(c, 'outer', () => ReadoutReads.memo(c, 'inner', () => {
      inner++; return ReadoutReads.creature(c, id)!.state.hp; }));
    const hp = outer();
    hurt(c, id);
    expect([outer(), inner]).toEqual([hp - 1, 2]);
  });
});
