import type { Campaign } from '../../campaign/campaign';
import type { PlaySession } from '../../session/play-session';
import { Runner } from '../runner';
import { PlayRecord } from './play-record';
import type { ServiceManifest, SessionRepository, StoredSession } from './session-repository';

// A life begun and not yet a room. prepared: the country it was opened in, before whoever came into it. plan: what its
// narrator hopes for, kept as the first of the room's private notes.
export interface Begun {
  session: PlaySession; manifest: ServiceManifest; prepared: Campaign; plan?: string | undefined;
}

// A room written for the first time, by whoever began its life: the service, for one begun in a drawn country, or a
// spec's own table, for one begun on an authored campaign as rooms were before DR-675.
export class RoomOpening {
  static async write(id: string, { session, manifest, prepared, plan }: Begun, repository: SessionRepository,
    kept: Pick<StoredSession, 'owner' | 'startKey'> = {}) {
    const runner = new Runner(session), current = runner.said(), now = new Date().toISOString();
    const stored: StoredSession = { version: 1, id, ...kept, createdAt: now, updatedAt: now,
      manifest: { ...manifest, build: PlayRecord.build() }, country: await repository.country?.(prepared),
      checkpoint: session.checkpoint(true), settled: session.campaign.settled,
      opening: PlayRecord.opening(current, runner), receipts: [], requests: {},
      ...plan ? { notes: [{ revision: 0, text: plan }] } : {} };
    await repository.write(stored);
    return { stored, runner, current };
  }
}
