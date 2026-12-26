import { FileSessionRepository, type SessionRepository, type SessionSummary,
  type StoredSession } from './session-repository';

export class MemorySessionRepository implements SessionRepository {
  private readonly sessions = new Map<string, StoredSession>();
  async list(): Promise<SessionSummary[]> { return [...this.sessions.values()].map(FileSessionRepository.summary); }
  async read(id: string): Promise<StoredSession | undefined> {
    const found = this.sessions.get(id);
    return found && structuredClone(found);
  }
  async write(session: StoredSession): Promise<void> {
    // Exercise the file repository's wire format here too. Live engine frames can carry lazy accessors.
    this.sessions.set(session.id, JSON.parse(JSON.stringify(session)) as StoredSession);
  }
  async close(id: string): Promise<void> { this.sessions.delete(id); }
}
