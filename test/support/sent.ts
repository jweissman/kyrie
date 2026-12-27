import type { Glance } from '../../src/presentation/glance-types';
import type { PlaySession } from '../../src/session/play-session';
import { EngineHost } from '../../web/engine/engine-host';

// The frame a client is sent, by the page's own host: what crosses to it is the message alone.
export class Sent {
  static async glance(session: PlaySession): Promise<Glance> {
    const host = new EngineHost(() => undefined);
    (host as unknown as { session: PlaySession }).session = session;
    const frame = JSON.stringify(await host.handle({ kind: 'unbind' }));
    return (JSON.parse(frame) as { leaf: { glance: Glance } }).leaf.glance;
  }
}
