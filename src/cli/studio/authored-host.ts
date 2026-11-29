import { EngineHost } from '../../../web/engine/engine-host';
import { Provenance } from '../../frame/provenance';
import { PlayerFrame } from '../../presentation/player-frame';
import type { SourceIndex } from '../../frame/source-index';
import type { Frame, Message, Request } from '../../creation/protocol';
import type { Choice } from '../../ui/choice-list';

// The page's host in an author's mode (Studio, OR-3820): the same host, the same requests, the same frames, each frame
// it answers with carrying where its rows' and its lines' words were written (Provenance). Only Studio makes one; the
// page's worker and the terminal make the plain host, which never reads a source, so play pays nothing for it.
export class AuthoredHost extends EngineHost {
  constructor(post: (message: Message) => void, private readonly index: () => SourceIndex) { super(post); }
  override async handle(request: Request): Promise<unknown> {
    const value = await super.handle(request);
    return AuthoredHost.framed(value) ? this.authored(value) : value;
  }
  authored(frame: Frame): Frame {
    const campaign = this.played?.campaign, rows = campaign && PlayerFrame.of(campaign);
    return { ...frame, provenance: Provenance.of(this.index(), { question: frame.question, leaf: frame.leaf,
      acts: AuthoredHost.act.bind(AuthoredHost, rows) }) };
  }
  // The words a row's act was written in, where the engine offers it (the row its command names).
  private static act(rows: PlayerFrame | undefined, row: Choice): string | undefined {
    return rows?.row(row.command ?? row.id)?.action.name;
  }
  static framed(value: unknown): value is Frame {
    return !!value && typeof value === 'object' && 'leaf' in value && 'screen' in value;
  }
}
