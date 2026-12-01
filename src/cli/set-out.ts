import { EngineHost } from '../../web/engine/engine-host';
import type { PlaySession } from '../session/play-session';
import { Earned } from 'kyr-lang';

// A life begun with nothing named, in a client (the terminal's adventure through a pipe, the runner): the page's own
// "A new life, at once", through the engine's requests its worker answers (world, then set-out, rolled), so that who
// it is and the circumstance it begins in are creation's (CreationFlow.circumstance), as the page's are (OB-21: the
// terminal had begun as the wanderer where the page began as creation gives). A life named --as, or begun by --origin,
// --chain, --opening or --standing, keeps its fixed start (PlayTool), which the scripted walks and instruments read.
export class SetOut {
  static unnamed(o: { world?: string; as?: string; origin?: string; chain?: string; opening?: string;
    standing?: string; part?: unknown }): boolean {
    return !!o.world && !o.as && !o.origin && !o.chain && !o.opening && !o.standing && !o.part;
  }
  // earned: every surface earned as play begins, as PlayTool's --earned (Earned.every).
  static async begin(seed: string, earned = false, host = new EngineHost(() => undefined)): Promise<PlaySession> {
    await host.handle({ kind: 'world', seed });
    await host.handle({ kind: 'creation' });
    await host.handle({ kind: 'set-out', rolled: true });
    if (earned) { Earned.grant(host.played!.campaign); }
    return host.played!;
  }
}
