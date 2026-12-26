import { beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { HeadsBuild } from '../scripts/heads-build';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { MemorySessionRepository } from '../src/cli/service/memory-session-repository';
import { PlayService } from '../src/cli/service/play-service';
import { Digest } from '../src/session/digest';
import { PlaySession } from '../src/session/play-session';
import { Composition } from '../src/world/compose/composition';
import { WorldDrawings } from '../src/world/world-drawings';

// A generated country is drawn, and its stories placed, for the first room of the service opened in it, and taken up by
// the next (DR-467, CountryCache): which is the very room the first was as it opened, made whole. In a tree whose
// adventures' heads are not made yet (HeadsFile) the first start names other files for them than every start after it,
// and the country is made once more for the second: so they are made first, as a build makes them.
class CountryRooms {
  readonly repository = new MemorySessionRepository();
  readonly service = new PlayService(this.repository);
  private call(operation: string, input: Record<string, unknown>) {
    return this.service.call({ operation, input }, { role: 'dm' });
  }
  async open(sessionId: string): Promise<void> {
    await this.call('start_session', { sessionId, world: 's0', character: { name: 'Wren', calling: 'warrior' } });
  }
  async hour(sessionId: string): Promise<void> {
    await this.call('command', { sessionId, expectedRevision: 0, requestId: 'hour', actionId: 'wait_hour' });
  }
  async kept(id: string) { return (await this.repository.read(id))!.checkpoint; }
}
describe('two rooms opened in one generated country', () => {
  beforeAll(() => HeadsBuild.main(), 120000);
  it('have it drawn and its stories placed once, and are two lives', async () => {
    const rooms = new CountryRooms();
    WorldDrawings.forget(NodeBundleSource.shared);
    const placed = spyOn(Composition, 'expand');
    try {
      await rooms.open('a');
      expect(placed).toHaveBeenCalledTimes(1);
      await rooms.open('b');
      expect(placed).toHaveBeenCalledTimes(1);
    } finally { placed.mockRestore(); }
    const [a, b] = [await rooms.kept('a'), await rooms.kept('b')];
    expect(JSON.stringify(b) === JSON.stringify(a)).toBe(true);
    await rooms.hour('b');
    expect(JSON.stringify(await rooms.kept('a')) === JSON.stringify(a)).toBe(true);
    const digest = Digest.of(PlaySession.resume(await rooms.kept('b')).campaign);
    expect(digest).not.toBe(Digest.of(PlaySession.resume(a).campaign));
  }, 120000);
});
