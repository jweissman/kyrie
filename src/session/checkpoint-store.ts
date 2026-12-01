import type { CampaignSave } from '../campaign/campaign';
import type { SessionCheckpoint } from './play-session';
import { Identity } from '../presentation/identity';
import { KeptShape } from '../kept/kept-shape';
import { KeptRecord } from './kept-record';

// The subset of the Web Storage API this store needs; browsers pass localStorage, tests pass a fake.
export interface KeyValueStorage {
  getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void;
  key(index: number): string | null; readonly length: number;
}
// unreadable: why a slot would not read (it was left out of the list: the architecture review's M8).
export interface SlotSummary {
  name: string; scenario: string; seed: string; elapsed: number; savedAt: string; unreadable?: string;
}
interface StoredSlot { savedAt: string; checkpoint: SessionCheckpoint }

export class CheckpointStore {
  static readonly prefix = 'kyrie:slot:';
  static readonly autosave = 'autosave';
  constructor(private readonly storage: KeyValueStorage, private readonly now: () => string = CheckpointStore.clock) {}
  private static clock(this: void): string { return new Date().toISOString(); }
  write(name: string, checkpoint: SessionCheckpoint) {
    if (!/^[\w .:-]{1,60}$/.test(name)) { throw new Error('Slot names use 1-60 letters, digits, spaces, . : _ or -'); }
    const slot: StoredSlot = { savedAt: this.now(), checkpoint };
    this.storage.setItem(CheckpointStore.prefix + name, JSON.stringify(slot));
  }
  read(name: string): SessionCheckpoint {
    const text = this.storage.getItem(CheckpointStore.prefix + name);
    if (text === null) { throw new Error(`No saved slot ${name}`); }
    return CheckpointStore.checkpoint((JSON.parse(text) as Partial<StoredSlot> | null)?.checkpoint);
  }
  remove(name: string) { this.storage.removeItem(CheckpointStore.prefix + name); }
  list(): SlotSummary[] {
    const slots: SlotSummary[] = [];
    for (let i = 0; i < this.storage.length; i++) {
      const key = this.storage.key(i);
      if (!key?.startsWith(CheckpointStore.prefix)) { continue; }
      try {
        const slot = JSON.parse(this.storage.getItem(key)!) as StoredSlot;
        const { transcript, save } = CheckpointStore.checkpoint(slot.checkpoint);
        slots.push({ name: key.slice(CheckpointStore.prefix.length), scenario: transcript.scenario,
          seed: transcript.seed, elapsed: save.state.elapsed, savedAt: slot.savedAt });
      } catch (error) {
        slots.push({ name: key.slice(CheckpointStore.prefix.length), scenario: '', seed: '', elapsed: 0, savedAt: '',
          unreadable: error instanceof Error ? error.message : String(error) });
      }
    }
    return slots.sort((a, b) => b.savedAt < a.savedAt ? -1 : b.savedAt > a.savedAt ? 1 : 0);
  }
  // Accepts either a session checkpoint or a bare Kyr CampaignSave (as written by the CLI `save` command); anything
  // else, or either of another shape or version, is refused whole, said why (KeptRecord, KeptShape).
  static parse(text: string): SessionCheckpoint | CampaignSave {
    let value: unknown;
    try { value = JSON.parse(text); } catch { throw KeptShape.refused('file', 'it is not JSON'); }
    if (value && typeof value === 'object' && 'transcript' in value) {
      return CheckpointStore.checkpoint(value);
    }
    if (value && typeof value === 'object' && 'module' in value && 'state' in value) {
      KeptShape.save(value);
      return value;
    }
    throw KeptShape.refused('file', `it is neither a ${Identity.spoken()} saved game nor a campaign save`);
  }
  private static checkpoint(value: unknown): SessionCheckpoint {
    KeptRecord.checkpoint(value);
    return value;
  }
}
