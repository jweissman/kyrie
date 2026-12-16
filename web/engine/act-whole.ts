import type { PlaySession } from '../../src/session/play-session';

// An act and its frame are one (BRIEF §5C, "a command commits exactly once or fails explicitly without partial mutation
// of world, creature state, time, inventory, history or view"). The session ends a command as its step is kept; the
// page's engine then builds what the player is told of it (its feedback, its story's entry, the screen, the telling,
// the question asked). Where any of that throws, the act was done and kept and never told: the world moved, its step
// and its history written, and the boundary (EngineGuard) said it could not be done. So the act and its frame are
// marked before (PlaySession.mark) and taken back whole where the frame cannot be built: the session's (its campaign,
// steps, receipts, focus: PlaySession.retract) and the host's own telling of it (its story, what it last told and
// showed, where it is bound), and the throw goes on to the boundary, which tells the world as it was
// (test/small/fault-boundary).
export class ActWhole {
  // The host's telling of the game that an act and its frame change, by name (EngineHost's own fields): what it last
  // told and showed, the country and the recap, the journey held, the fight's opening and the fight held, and the
  // command's own result (Commanded).
  static readonly shown = ['told', 'last', 'screen', 'country', 'crossed', 'resumed', 'bound', 'boundFor', 'opening',
    'fought', 'commanded'] as const;
  // Taken back only into the game the act began in (a game begun or opened meanwhile is the host's session no longer);
  // with no game under way, or a command already under way, the act is run as it is (the host refuses it).
  static async of<T>(host: object, session: PlaySession | undefined, command: string, run: () => Promise<T>):
    Promise<T> {
    if (!session || session.acting) { return run(); }
    const mark = session.mark(), h = host as Record<string, unknown>, story = h.log as unknown[];
    const shown = ActWhole.shown.map(k => [k, h[k]] as const), told = story.length;
    try { return await run(); } catch (error) {
      if (h.session === session && !session.acting) {
        session.retract(mark, command);
        story.length = told;
        for (const [k, v] of shown) { h[k] = v; }
      }
      throw error;
    }
  }
}
