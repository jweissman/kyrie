import type { Frame, Request } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import { ModuleDrafts } from '../../src/campaign/module-drafts';
import { StudioReplay, type Replayed } from '../../src/composition/studio-replay';
import { StudioSources, type StudioView } from '../../src/composition/studio-sources';
import { Scenarios } from '../scenarios';

// What a replay in the studio comes to, as the page is told it: the replayed frame, how many of the commands were
// played again and how long it took, and where it stopped, where an edit took a command away.
export interface StudioReplayed extends Omit<Replayed, 'session'> { frame: Frame }
// What the studio asks of the host: the game in play, and a session played on in its place, its story kept, told as
// a frame (EngineHost.adopt).
export interface StudioHost {
  readonly played: PlaySession | undefined; adopt(session: PlaySession, keep: boolean): Frame;
}

// The engine's side of the minimal Studio (OR-8136; the page's ?studio): its dev mode begun, so that each installation
// keeps the files it was read from (ModuleDrafts.studio); each row and line of the game in play given its source
// (StudioSources); and files saved read as saved (Scenarios.edit) and the game's commands replayed to the same point
// (StudioReplay), the replayed session played on in place of the old one. The ordinary languages and corpus: the
// worker's own source, the edited files in it.
export class EngineStudio {
  static async handle(request: Extract<Request, { kind: `studio${string}` }>, host: StudioHost)
    : Promise<StudioView | StudioReplayed | null> {
    if (request.kind === 'studio') { ModuleDrafts.studio = true; return null; }
    const session = host.played;
    if (!session) { return null; }
    if (request.kind === 'studio-sources') {
      return StudioSources.view(session, Scenarios.source(), Object.keys(Scenarios.files));
    }
    const { session: replayed, ...done } = await StudioReplay.replay(session.transcript, Scenarios.edit(request.files));
    return { ...done, frame: host.adopt(replayed, true) };
  }
}
