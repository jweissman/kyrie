import { z } from 'zod';
import { PlayRecord } from './play-record';
import type { SessionRepository, StoredSession } from './session-repository';

const session = { sessionId: z.string().min(1).max(64).describe('Durable Kyrie campaign session id') };
interface Desk { repository: SessionRepository; live: Map<string, unknown> }

// What a room keeps beside its play, read and written without bringing its world into memory: its record (history,
// teleplay), the narrator's own notes, and its closing. A note is the narrator's memory between conversations, never
// the world's: nothing in play reads it (DR-045 keeps what happens in the world).
export class PlayDesk {
  static readonly kept = { notes: 40, length: 600 };
  static readonly note = z.strictObject({ ...session,
    text: z.string().trim().min(1).max(PlayDesk.kept.length).optional()
      .describe('Add a private note; omit to read them all') });
  static readonly close = z.strictObject({ ...session,
    confirm: z.literal(true).describe('Closing puts the room away: it no longer lists, resumes or counts') });
  static readonly operations = new Set(['history', 'teleplay', 'note', 'close_session']);

  static async answer(operation: string, input: Record<string, unknown>, stored: StoredSession, desk: Desk) {
    const { id } = stored;
    switch (operation) {
      case 'history': {
        const dm = input.scope === 'dm', from = Math.max(0, Number(input.from ?? 0));
        const end = from + Math.min(100, Math.max(1, Number(input.limit ?? 20)));
        const receipts = PlayRecord.committed(stored).slice(from, end);
        return { sessionId: id, scope: dm ? 'dm' : 'player', from,
          receipts: dm ? receipts : receipts.map(PlayRecord.player) };
      }
      case 'teleplay': return PlayRecord.script(stored, input);
      case 'note': {
        const text = typeof input.text === 'string' ? input.text : undefined;
        if (text) {
          stored.notes = [...stored.notes ?? [], { revision: stored.receipts.at(-1)?.revisionAfter ?? 0, text }]
            .slice(-this.kept.notes);
          await desk.repository.write(stored);
        }
        return { sessionId: id, notes: stored.notes ?? [] };
      }
      default: {
        if (!desk.repository.close) { throw new Error('This table keeps its rooms'); }
        desk.live.delete(id);
        await desk.repository.close(id);
        return { sessionId: id, closed: true };
      }
    }
  }
}
