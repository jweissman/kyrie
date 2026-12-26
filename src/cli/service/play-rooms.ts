import type { ServiceAccess } from './play-service';

interface Held { runner: { session: { acting: unknown } } }

// Whose a room is, and which room may be put down to make way. A tenant (one account at a hosted table) sees and
// enters only the rooms it opened; an operator's or a seat's access, which has no tenant, reaches every room.
export class PlayRooms {
  static visible(access: ServiceAccess, owner: string | undefined): boolean {
    return !access.tenant || access.tenant === owner;
  }
  // Another tenant's room is answered as no room at all, so ids say nothing of who else plays here.
  static enter(access: ServiceAccess, room: { id: string; owner?: string }): void {
    if (!PlayRooms.visible(access, room.owner)) { throw new Error(`No session ${room.id}`); }
  }
  static owned(access: ServiceAccess): { owner?: string } {
    return access.tenant ? { owner: access.tenant } : {};
  }
  // The least recently entered room that no request is in and no fight holds. It was saved at its last commit (a room
  // is not saved mid-fight, so a fighting room is never put down) and is read again when next asked for.
  static idle(live: Map<string, Held>, busy: (id: string) => boolean): string | undefined {
    for (const [id, room] of live) { if (!room.runner.session.acting && !busy(id)) { return id; } }
    return undefined;
  }
}
