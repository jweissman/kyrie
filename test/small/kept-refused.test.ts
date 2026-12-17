import { describe, expect, it, spyOn } from 'bun:test';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Campaign } from '../../src/campaign/campaign';
import { KeptShape } from '../../src/kept/kept-shape';
import { PlaySession, type SessionCheckpoint } from '../../src/session/play-session';
import { KeptRecord } from '../../src/session/kept-record';
import { CheckpointStore, type KeyValueStorage } from '../../src/session/checkpoint-store';
import { Traces } from '../../src/cli/traces';
import { KeptGame } from '../../web/engine/kept-game';
import { Played } from '../support/played';

// Incompatible versions (BRIEF §5C: "clear incompatible-version diagnostics";
// doc/features/VI-platform/state-refused.feature):
// a save, a saved game or a game's record of another shape or version is refused whole, said by what it is and where
// it differs, and never half loaded. There is no save-compatibility promise yet, so nothing is migrated. On the ford
// road's small campaign: what the mechanism promises, whatever the world. Before this, a record of version 2 had been
// replayed as 1, a saved game whose steps were not a list had opened, and a save without its state or module had
// thrown "undefined is not an object" from deep within the restore.
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }, { name: 'Bran', raceId: 'elf', classId: 'ranger' }];
const kept = async (): Promise<SessionCheckpoint> => {
  const s = await PlaySession.start('test/fixtures/ford-road/campaign.json', 'refused', NodeBundleSource.shared, party);
  await Played.leg(s, 'wait');
  return JSON.parse(JSON.stringify(s.checkpoint())) as SessionCheckpoint;
};
type Bent = Record<string, any>;
// Each a saved game bent out of this build's shape, and the words that say how.
const bent: [string, (c: Bent) => unknown, RegExp][] = [
  ['of a later version', c => ({ ...c, version: 3 }), /saved game cannot be opened: it is of version 3, and this build reads versions 1 and 2/],
  ['of no version', c => ({ ...c, version: undefined }), /saved game cannot be opened: it names no version/],
  ['whose record is of another version', c => ({ ...c, transcript: { ...c.transcript, version: 2 } }),
    /saved game's record cannot be opened: it is of version 2, and this build reads version 1/],
  ['whose campaign is of another version', c => ({ ...c, save: { ...c.save, version: 2 } }),
    /saved game's campaign cannot be opened: it is of version 2, and this build reads version 1/],
  ['without its campaign', c => ({ ...c, save: undefined }), /saved game's campaign cannot be opened: it is not a save at all/],
  ['whose campaign holds no state', c => ({ ...c, save: { ...c.save, state: undefined } }), /it holds no state/],
  ['whose state holds no world', c => ({ ...c, save: { ...c.save, state: { ...c.save.state, world: undefined } } }),
    /its state holds no world/],
  ['whose campaign holds no module', c => ({ ...c, save: { ...c.save, module: undefined } }), /it holds no module/],
  ['whose steps are not a list', c => ({ ...c, transcript: { ...c.transcript, steps: 'wait' } }), /its steps are not a list/],
  ['whose step has no command', c => ({ ...c, transcript: { ...c.transcript, steps: [{ digest: 'x' }] } }),
    /its step 1's command is missing/],
  ['that is nothing', () => null, /cannot be opened: it is (not a saved game at all|neither a .* saved game nor a campaign save)/],
];
class Storage implements KeyValueStorage {
  readonly map = new Map<string, string>();
  get length() { return this.map.size; }
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
  removeItem(k: string) { this.map.delete(k); }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
}

describe('a saved game of another shape or version', () => {
  it('is refused whole by every way in, said by what differs, and nothing of it made', async () => {
    const good = await kept();
    expect(PlaySession.resume(structuredClone(good)).campaign.history).toHaveLength(1);
    const made = spyOn(Campaign, 'restore');
    for (const [, bend, said] of bent) {
      made.mockClear();
      const odd = bend(structuredClone(good)) as SessionCheckpoint;
      expect(() => PlaySession.resume(structuredClone(odd))).toThrow(said);
      expect(() => CheckpointStore.parse(JSON.stringify(odd))).toThrow(said);
      // Never half loaded: no campaign restored from what the saved game held, before or after its record is read.
      expect(made).not.toHaveBeenCalled();
      // Kept in a slot, it is listed as unreadable, and why; read, it is refused the same.
      const storage = new Storage(), store = new CheckpointStore(storage, () => '2026-12-01');
      storage.setItem(`${CheckpointStore.prefix}odd`, JSON.stringify({ savedAt: '2026-12-01', checkpoint: odd }));
      expect(store.list()[0]?.unreadable).toMatch(said);
      expect(() => store.read('odd')).toThrow(said);
    }
    made.mockRestore();
  }, 30000);
  it('opened in the browser, is said on the title with the edition that kept it, a new game offered', async () => {
    const odd = { checkpoint: { ...await kept(), version: 7 }, build: 'abc123' };
    let error: unknown;
    try { PlaySession.resume(odd.checkpoint as unknown as SessionCheckpoint); } catch (e) { error = e; }
    expect(KeptShape.is(error)).toBe(true);
    expect(KeptGame.unopened(odd as never, error).message).toBe('This saved game cannot be opened: it is of version 7, '
      + 'and this build reads versions 1 and 2. Nothing of it was read. It was kept by another edition of Kyr (edition '
      + 'abc123). A new game can be begun from the title page.');
  }, 30000);
  it('a bare campaign save of another version or shape is refused by Campaign.restore and the store alike', async () => {
    const save = (await kept()).save as unknown as Bent;
    const bare = [[{ ...save, version: 0 }, /campaign save cannot be opened: it is of version 0/],
      [{ ...save, events: {} }, /its history's events are not a list/],
      [{ ...save, creatures: undefined }, /its creatures are missing/]] as const;
    for (const [odd, said] of bare) {
      expect(() => Campaign.restore(structuredClone(odd) as never)).toThrow(said);
      expect(() => CheckpointStore.parse(JSON.stringify(odd))).toThrow(said);
    }
    expect(() => CheckpointStore.parse('{"version":1}')).toThrow(/neither a .* saved game nor a campaign save/);
    expect(() => CheckpointStore.parse('not json')).toThrow('This file cannot be opened: it is not JSON');
  }, 30000);
});

describe('a game\'s record of another shape or version', () => {
  it('is refused before any world is begun to replay it, said by what differs', async () => {
    const record = (await kept()).transcript, dir = mkdtempSync(join(tmpdir(), 'kept-refused-'));
    const begun = spyOn(PlaySession, 'start');
    const odds = [
      [{ ...record, version: 2 }, /game record cannot be opened: it is of version 2, and this build reads version 1/],
      [{ ...record, seed: 5 }, /its seed is not a string/],
      [{ ...record, steps: [{ command: 'wait', combat: 'x' }] }, /its step 1's moves in a fight are not a list/]] as const;
    for (const [odd, said] of odds) {
      const file = join(dir, 'odd.transcript.json');
      writeFileSync(file, JSON.stringify(odd));
      expect(() => KeptRecord.read(JSON.stringify(odd))).toThrow(said);
      await expect(Traces.transcript(file)).rejects.toThrow(said);
    }
    expect(begun).not.toHaveBeenCalled();
    begun.mockRestore();
    expect(() => KeptRecord.read('{')).toThrow('This game record cannot be opened: it is not JSON');
    // The record as kept is read as it was.
    expect(KeptRecord.read(JSON.stringify(record))).toEqual(record);
  }, 30000);
});
