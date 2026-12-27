import { mkdir, readFile, readdir, rename } from 'node:fs/promises';
import { join } from 'node:path';
import type { Campaign } from '../../campaign/campaign';
import type { SessionCheckpoint } from '../../session/play-session';
import { Costs } from '../../costs';
import { KeptFile } from './kept-file';
import { RoomCountries } from './room-countries';
import { RoomCountry, type RoomSave } from './room-country';
import { RoomGround, type RoomPart } from './room-ground';
import { RoomInstalls } from './room-installs';

export interface ServiceManifest {
  name?: string;
  moduleDigest?: string;
  build?: string;
  company?: { id: string; name: string; ancestry: string; calling?: string; background?: string;
    specialization?: string }[];
  world?: string;
  campaign?: string;
  seed: string;
  origin?: string;
  opening?: string;
  character?: { name: string; ancestry: string; calling: string; background?: string; standing?: string;
    specialization?: string };
  specified: string[];
  generated: string[];
  unsupported: string[];
}

export interface ServiceReceipt {
  id: string;
  category: 'canonical' | 'adjudicated';
  adjudication?: { proposalId: string; terms: import('./play-adjudication').Proposal;
    effects?: { name: string; args: readonly string[] }[] };
  sessionId: string;
  revisionBefore: number;
  revisionAfter: number;
  command: string;
  by?: string;
  suggestionId?: string;
  kind?: 'action' | 'focus' | 'continuation' | 'fight';
  location?: string;
  elapsed?: { start: number; end: number };
  checks?: Extract<import('../../model').CombatEvent, { type: 'check' }>[];
  digest?: string;
  eventId?: string;
  turn?: number;
  worldStep?: number;
  actor?: string;
  resolution?: 'success' | 'failure' | 'partial' | 'interrupted';
  outcome: 'success' | 'failure' | 'undone' | 'pending';
  action?: string;
  act?: unknown;
  parameters: Record<string, string>;
  changes: string[];
  consequences: unknown[];
  narration: string[];
  dialogue: { by?: string; text: string }[];
  timings?: Record<string, number>;
  at: string;
}

export interface Suggestion {
  id: string; by: string; revision: number; intent: string; actionId?: string; category: 'intention';
}
export interface StoredResponse { operation: string; response: unknown; fingerprint?: string }
// country: what its room was opened in and has had installed there, where its repository keeps those apart from rooms.
// settled: everyone's facts were as the build that wrote it projects them (Campaign.settled), and, of one read back,
// what is read is what was written.
export interface StoredSession {
  version: 1;
  country?: RoomGround;
  settled?: boolean;
  id: string;
  // The tenant that opened it, at a hosted table (PlayRooms); none for an operator's or a seat's room.
  owner?: string;
  createdAt: string;
  updatedAt: string;
  manifest: ServiceManifest;
  setup?: import('./play-situation').Situation;
  startKey?: string;
  suggestions?: Suggestion[];
  // The narrator's own notes, private to the room's DM (PlayDesk): never read by play.
  notes?: { revision: number; text: string }[];
  opening?: string[];
  checkpoint: SessionCheckpoint;
  receipts: ServiceReceipt[];
  requests: Record<string, StoredResponse>;
}

// A room's own file: its life alone, and what it needs by its digest, the country it is in (RoomCountries) and what was
// installed there (RoomInstalls), where anything was. One of version 2 holds the last itself, and one of version 1 is
// the whole room, its world with it, as every room was kept until 26 December: each is read as it is. One whose facts
// were settled as it was written begins with the digest of the rest of it, and is settled where that still holds.
type KeptRoom = Omit<StoredSession, 'version' | 'country' | 'checkpoint'> & { version: 2 | 3; country: string;
  installed?: string; checkpoint: Omit<SessionCheckpoint, 'save'> & { save: RoomSave } };

export interface SessionSummary {
  id: string;
  name?: string;
  createdAt: string;
  updatedAt: string;
  scenario: string;
  seed: string;
  revision: number;
  character: string;
  build?: string;
  owner?: string;
}

export interface SessionRepository {
  list(): Promise<SessionSummary[]>;
  read(id: string): Promise<StoredSession | undefined>;
  // The session is written out before anything is waited for: its checkpoint may be the live game's own (PlaySession.
  // checkpoint), which plays on once this is done.
  write(session: StoredSession): Promise<void>;
  // The country a room is opened in, as it was prepared, kept for the room to be written against.
  country?(prepared: Campaign): Promise<RoomGround>;
  // Put a room away: no longer listed, read or counted; kept aside where a repository can (PlayDesk).
  close?(id: string): Promise<void>;
}

export class FileSessionRepository implements SessionRepository {
  private summaries?: Map<string, SessionSummary>;
  static readonly idPattern = /^(?!index$)[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
  private readonly countries: RoomCountries;
  private readonly installs: RoomInstalls;
  constructor(readonly directory: string) {
    this.countries = new RoomCountries(directory);
    this.installs = new RoomInstalls(directory);
  }
  country(prepared: Campaign): Promise<RoomGround> {
    return Costs.timed('room kept', async () => new RoomGround(await this.countries.of(prepared)));
  }
  private path(id: string): string {
    if (!FileSessionRepository.idPattern.test(id)) { throw new Error('Session ids use 1-64 letters, digits, _ or -'); }
    return join(this.directory, `${id}.json`);
  }
  async list(): Promise<SessionSummary[]> {
    if (this.summaries) {
      return [...this.summaries.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    await mkdir(this.directory, { recursive: true });
    const out: SessionSummary[] = [];
    for (const name of await readdir(this.directory)) {
      if (!name.endsWith('.json') || name === 'index.json') { continue; }
      try {
        const kept = JSON.parse(await readFile(join(this.directory, name), 'utf8')) as StoredSession | KeptRoom;
        out.push(FileSessionRepository.summary(kept));
      } catch { /* An unreadable session is not advertised as resumable. */ }
    }
    this.summaries = new Map(out.map(s => [s.id, s]));
    return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  read(id: string): Promise<StoredSession | undefined> { return Costs.timed('room read', () => this.found(id)); }
  private async found(id: string): Promise<StoredSession | undefined> {
    const text = await KeptFile.text(this.path(id));
    if (text === undefined) { return undefined; }
    const kept = JSON.parse(text) as StoredSession | KeptRoom, settled = FileSessionRepository.whole(text);
    if (kept.version === 1) { return { ...kept, settled }; }
    const { installed, checkpoint, ...room } = kept, on = await this.countries.read(kept.country);
    const country = new RoomGround(on, installed ? await this.installs.read(id, installed, on) : undefined);
    return { ...room, version: 1, settled, country,
      checkpoint: { ...checkpoint, save: country.whole(checkpoint.save) } };
  }
  write(session: StoredSession): Promise<void> { return Costs.timed('room kept', () => this.put(session)); }
  // What was installed in the room since it was last written goes to the disk before the room that names it, and what
  // it had before is cleared once the room is there: a stop anywhere between leaves a room that can be opened.
  private async put(session: StoredSession): Promise<void> {
    const { id, country } = session, path = this.path(id), part = country?.apart(session.checkpoint.save);
    const kept = part ? FileSessionRepository.kept(session, part) : session;
    const text = FileSessionRepository.sealed(kept), summary = FileSessionRepository.summary(session);
    await mkdir(this.directory, { recursive: true });
    if (part?.text) { await this.installs.keep(id, part.on.digest, part.text); }
    await KeptFile.write(path, text);
    if (part && country!.moved(part)) { await this.cleared(id, country!.names(part)); }
    this.summaries?.set(id, summary);
    // A failed index refresh cannot uncommit the file already renamed above. Restart scans the session files.
    await this.refresh().catch(() => console.warn(JSON.stringify({ event: 'index_refresh_failed' })));
  }
  // Moved aside, not deleted: an operator can put it back by hand (closed/<id>.<when>.json).
  async close(id: string): Promise<void> {
    const aside = join(this.directory, 'closed');
    await mkdir(aside, { recursive: true });
    await rename(this.path(id), join(aside, `${id}.${Date.now()}.json`));
    this.summaries?.delete(id);
    await this.refresh().catch(() => console.warn(JSON.stringify({ event: 'index_refresh_failed' })));
  }
  private static readonly seal = /^\{"settled":"([0-9a-f]{64})",/;
  // A room's text, beginning with the digest of the rest where its facts were settled.
  private static sealed({ settled, ...kept }: StoredSession | KeptRoom): string {
    const text = `${JSON.stringify(kept)}\n`;
    return settled ? `{"settled":"${RoomCountry.named(text)}",${text.slice(1)}` : text;
  }
  // Whether a room's text says that they were, and is as it was written.
  private static whole(text: string): boolean {
    const [seal, digest] = this.seal.exec(text) ?? [];
    return !!seal && RoomCountry.named(`{${text.slice(seal.length)}`) === digest;
  }
  private static kept(session: StoredSession, part: RoomPart): KeptRoom {
    const installed = session.country!.names(part);
    return { ...session, version: 3, country: session.country!.country.digest, ...installed ? { installed } : {},
      checkpoint: { ...session.checkpoint, save: part.save } };
  }
  // The room is written already, so that one not cleared is only room on the disk, until the next time.
  private async cleared(id: string, installed?: string): Promise<void> {
    await this.installs.clear(id, installed)
      .catch(() => console.warn(JSON.stringify({ event: 'installs_not_cleared' })));
  }
  private async refresh(): Promise<void> {
    const sessions = await this.list();
    await KeptFile.write(join(this.directory, 'index.json'), `${JSON.stringify({ version: 1, sessions }, null, 2)}\n`,
      false);
  }
  static summary(session: StoredSession | KeptRoom): SessionSummary {
    return { id: session.id, name: session.manifest.name, createdAt: session.createdAt, updatedAt: session.updatedAt,
      scenario: session.checkpoint.transcript.scenario, seed: session.checkpoint.transcript.seed,
      revision: session.receipts.at(-1)?.revisionAfter ?? session.checkpoint.transcript.steps.length,
      character: session.manifest.company?.map(m => m.name).join(', ') ?? session.manifest.character?.name
        ?? 'the campaign company', ...session.manifest.build ? { build: session.manifest.build } : {},
      ...session.owner ? { owner: session.owner } : {} };
  }
}
