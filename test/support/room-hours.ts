// A play service on the files of a directory, its room waiting one hour after another until it is stopped from outside
// (test/room-files kills it): each hour is said once it is answered, as a player would have been told of it.
//   bun test/support/room-hours.ts <directory> <room>
import '../../src/boot/preload';
import { PlayService } from '../../src/cli/service/play-service';

export class RoomHours {
  // The request each hour is asked by, the same whoever asks it again.
  static asked(sessionId: string, at: number, actionId: string) {
    return { operation: 'command', input: { sessionId, expectedRevision: at, requestId: `hour-${at}`, actionId } };
  }
  static async main(directory: string, sessionId: string): Promise<void> {
    const service = PlayService.files(directory);
    const { revision, actions } = await service.call({ operation: 'available_actions', input: { sessionId } },
      { role: 'dm' }) as { revision: number; actions: { id: string; label: string }[] };
    const hour = actions.find(a => a.label === 'Wait an hour')!.id;
    for (let at = revision; ; at++) {
      await service.call(this.asked(sessionId, at, hour), { role: 'dm' });
      console.log(`${at + 1} ${hour}`);
    }
  }
}
if (import.meta.main) { await RoomHours.main(process.argv[2]!, process.argv[3]!); }
