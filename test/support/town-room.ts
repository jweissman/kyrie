import { PlaySession } from '../../src/session/play-session';
import type { PlayService } from '../../src/cli/service/play-service';
import { FileSessionRepository, type ServiceReceipt } from '../../src/cli/service/session-repository';
import { TownLife } from './town-life';

type Row = { id: string; label: string };
// A room of the play service's, played by the labels it offers as its host plays it, and read back from the file it is
// kept in: what a service begun again on the same files has to go on from.
export class TownRoom {
  private static asked = 0;
  constructor(readonly service: PlayService, private readonly directory: string, readonly id: string) {}
  private call(operation: string, input: Record<string, unknown> = {}): Promise<unknown> {
    return this.service.call({ operation, input: { sessionId: this.id, ...input } }, { role: 'dm' });
  }
  async open(campaign: string): Promise<{ manifest: { moduleDigest: string } }> {
    return await this.call('start_session', { campaign }) as { manifest: { moduleDigest: string } };
  }
  private async offered(): Promise<{ actions: Row[]; revision: number }> {
    return await this.call('available_actions') as { actions: Row[]; revision: number };
  }
  async play(...labels: string[]): Promise<void> {
    for (const label of labels) {
      const { actions, revision } = await this.offered(), row = actions.find(a => a.label === label);
      if (!row) { throw new Error(`${this.id} offers no "${label}": ${actions.map(a => a.label).join('; ')}`); }
      await this.call('command', { expectedRevision: revision, requestId: `ask-${TownRoom.asked++}`, actionId: row.id });
    }
  }
  // The inn's price and stock and whether the east road is tolled, as the file has them, and the ration as the room
  // offers it.
  async trade(): Promise<unknown[]> {
    const { inn, tolls } = await this.kept(), { actions } = await this.offered();
    return [inn, tolls[0]![0], actions.find(a => /ration/.test(a.label))?.label];
  }
  async receipts(): Promise<ServiceReceipt[]> {
    return (await this.call('history', { scope: 'dm', limit: 100 }) as { receipts: ServiceReceipt[] }).receipts;
  }
  // The life in the room's file, taken up apart from the service.
  async kept(): Promise<TownLife> {
    const stored = await new FileSessionRepository(this.directory).read(this.id);
    return new TownLife(PlaySession.resume(stored!.checkpoint));
  }
  // The places of the room's world, by their ids.
  async places(): Promise<string[]> {
    return (await this.kept()).campaign.module.entities.filter(e => e.type === 'place').map(e => e.id);
  }
}
