import type { Runner, Said } from '../runner';
import { FictionalTime } from '../../time/fictional-time';
import type { StoredSession } from './session-repository';

type Kept = Record<string, unknown>;
interface Room { stored: StoredSession; runner: Runner; current: Said }

// What the request log keeps of a call beside its times: who asked, in which room and world, who is played and where
// they stand, what was done in the words of its row, and why a thing was refused. Never a credential, and never what
// somebody typed: an intention or a ruling is logged by its operation alone.
export class PlayTrace {
  // Who asks: the client by the first of its user agent's names, and the seat it is let in by.
  static asker(request: Request, access: { role: string; principal?: string }): Kept {
    const client = /^[\w.-]+(?:\/[\w.-]+)?/.exec(request.headers.get('user-agent') ?? '')?.[0].slice(0, 40);
    return { client, as: access.principal ?? access.role };
  }
  // What a message of the protocol is, where it is no call of a tool; one that greets us says who it is besides.
  static message(body: string): Kept {
    try {
      const { method, params } = JSON.parse(body) as { method?: string; params?: { clientInfo?: {
        name?: string; version?: string } } }, who = params?.clientInfo;
      return { rpc: method, ...who?.name ? { client: [who.name, who.version].filter(Boolean).join('/').slice(0, 40) } : {} };
    } catch { return {}; }
  }
  // The room as it stands: its world and seed, the life, where and when.
  static room({ stored, runner, current }: Room): Kept {
    const { manifest, checkpoint } = stored, { campaign } = runner.session, hero = manifest.character;
    const world = manifest.world ?? /([^/]+?)(?:\.campaign)?\.json$/.exec(checkpoint.transcript.scenario)?.[1];
    return { room: stored.id, world: [...new Set([world, manifest.seed].filter(Boolean))].join('/'),
      life: hero ? `${hero.name}, ${hero.calling}` : manifest.company?.map(m => m.name).join(', '), place: current.at,
    time: FictionalTime.at(campaign.elapsed, campaign.minutes), revision: stored.receipts.at(-1)?.revisionAfter,
    ...current.moment === 'fight' ? { fight: true } : {} };
  }
  // The act asked for, in its row's own words, read before it is done and gone.
  static act({ runner, current }: Room, id: unknown): Kept {
    if (typeof id !== 'string') { return {}; }
    return { act: id, words: runner.choices(current).find(a => (a.does ?? a.id) === id)?.label };
  }
  // Why it was refused, as the answer itself says.
  static async why(response: Response): Promise<string> {
    const said = await response.clone().text();
    try {
      const { error } = JSON.parse(said) as { error?: string | { message?: string } };
      return typeof error === 'string' ? error : error?.message ?? said.slice(0, 200);
    } catch { return said.slice(0, 200); }
  }
}
