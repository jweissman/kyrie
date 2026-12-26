import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { SessionCheckpoint } from '../../session/play-session';

export interface ServiceManifest {
  name?: string;
  moduleDigest?: string;
  build?: string;
  company?: { id: string; name: string; ancestry: string; calling?: string; background?: string }[];
  world?: string;
  campaign?: string;
  seed: string;
  origin?: string;
  opening?: string;
  character?: { name: string; ancestry: string; calling: string; background?: string; standing?: string };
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
export interface StoredSession {
  version: 1;
  id: string;
  createdAt: string;
  updatedAt: string;
  manifest: ServiceManifest;
  setup?: import('./play-situation').Situation;
  startKey?: string;
  suggestions?: Suggestion[];
  opening?: string[];
  checkpoint: SessionCheckpoint;
  receipts: ServiceReceipt[];
  requests: Record<string, StoredResponse>;
}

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
}

export interface SessionRepository {
  list(): Promise<SessionSummary[]>;
  read(id: string): Promise<StoredSession | undefined>;
  write(session: StoredSession): Promise<void>;
}

export class FileSessionRepository implements SessionRepository {
  private summaries?: Map<string, SessionSummary>;
  static readonly idPattern = /^(?!index$)[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
  constructor(readonly directory: string) {}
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
        const stored = JSON.parse(await readFile(join(this.directory, name), 'utf8')) as StoredSession;
        out.push(FileSessionRepository.summary(stored));
      } catch { /* An unreadable session is not advertised as resumable. */ }
    }
    this.summaries = new Map(out.map(s => [s.id, s]));
    return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  async read(id: string): Promise<StoredSession | undefined> {
    try { return JSON.parse(await readFile(this.path(id), 'utf8')) as StoredSession; }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') { return undefined; }
      throw error;
    }
  }
  async write(session: StoredSession): Promise<void> {
    await mkdir(this.directory, { recursive: true });
    const path = this.path(session.id), temporary = `${path}.${crypto.randomUUID()}.tmp`;
    await writeFile(temporary, `${JSON.stringify(session)}\n`, { mode: 0o600, flush: true });
    await rename(temporary, path);
    this.summaries?.set(session.id, FileSessionRepository.summary(session));
    // A failed index refresh cannot uncommit the file already renamed above. Restart scans the session files.
    await this.refresh().catch(() => console.warn(JSON.stringify({ event: 'index_refresh_failed' })));
  }
  private async refresh(): Promise<void> {
    const summaries = await this.list(), index = join(this.directory, 'index.json');
    const indexTemporary = `${index}.${crypto.randomUUID()}.tmp`;
    await writeFile(indexTemporary, `${JSON.stringify({ version: 1, sessions: summaries }, null, 2)}\n`, { mode: 0o600 });
    await rename(indexTemporary, index);
  }
  static summary(session: StoredSession): SessionSummary {
    return { id: session.id, name: session.manifest.name, createdAt: session.createdAt, updatedAt: session.updatedAt,
      scenario: session.checkpoint.transcript.scenario, seed: session.checkpoint.transcript.seed,
      revision: session.receipts.at(-1)?.revisionAfter ?? session.checkpoint.transcript.steps.length,
      character: session.manifest.company?.map(m => m.name).join(', ') ?? session.manifest.character?.name
        ?? 'the campaign company', ...session.manifest.build ? { build: session.manifest.build } : {} };
  }
}
