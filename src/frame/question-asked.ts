import type { Frame } from '../creation/protocol';
import type { PlaySession } from '../session/play-session';
import type { Choice } from '../presentation/choice-list';
import { AskedAloud } from './asked-aloud';
import { PlayerRevision } from '../presentation/player-revision';
import { SceneModel } from '../presentation/scene';
import { MenuTree, type Told } from './menu-tree';
import { ScreenViews } from '../presentation/screen-views';
import { TalkLines, type TalkLine } from './talk-lines';
import { RowsTold } from './rows-told';
import type { Question } from './talk-question';

// The question asked of a frame a client tells (its screen and its leaf), from the session's focus (OR-1451): the
// conversation's lines told from it first, once for each step (what they were doing as the company came over, what was
// said and what came of it), then the question (MenuTree.question), which the session keeps as what was there to say.
// Every client tells its frames by this one way: the page's host, the terminal and the runner. The views of the
// screen the step draws (ScreenViews.drawing: a talk, the counters where it is held) are laid on the frame's screen
// first, for every client alike, and the question asked of it (OR-8587: worked out only where a step draws them).
// A talk with one who waits for an answer opens on what they asked (AskedAloud).
export class QuestionAsked {
  static settle(session: PlaySession, frame: Told): Question { return this.drawn(session, frame).question; }
  // The frame with the views its step draws laid on its screen, the question asked of it, and the revision of the game
  // its rows are offered at, which a client sends back with the one chosen (Given.at).
  static drawn<F extends Told>(session: PlaySession, told: F): F & { question: Question; revision: number } {
    const screen = ScreenViews.drawn(session.campaign, told.screen, ScreenViews.drawing(session.focus));
    const frame: F = screen === told.screen ? told : { ...told, screen }, asked: Told = frame;
    const c = session.conversation, untold = c?.untold;
    if (c && untold) {
      const says = untold.opening ? this.asks(session, c.with) ?? this.seen(session, frame, c.with) : undefined;
      // The turning itself is answered by the greeting, not said; a word said as the talk opened (OR-2324) is, after
      // the greeting (TalkLines.lines).
      const turning = untold.opening && !c.asked.length;
      const choice = { id: turning ? `${c.with}#talk` : '', label: untold.said ?? '', tone: 'person' } as Choice;
      const lines = untold.exchange
        ? TalkLines.lines(asked as Frame, choice, untold.said ?? '', c.lines).filter(l => this.said(l)) : [];
      session.tell([...says && !untold.came ? [{ kind: 'telling' as const, text: says }] : [],
        ...untold.came ? TalkLines.coming(lines) : lines]);
    }
    // What the act's telling owes of what was said, before the question that offers asking for it (SpeechOwed).
    session.owe(frame.leaf.exchange);
    const place = frame.screen.place?.id, before = session.told?.things;
    const page = RowsTold.of(MenuTree.question(frame, session.focus, session.conversation, session.campaign),
      { revision: session.revision, ...place ? { place } : {}, ...before ? { before } : {} });
    const question: Question = { ...page.question, ...session.lens ? { lens: session.lens } : {} };
    session.questioned({ screen: frame.screen, glance: frame.leaf.glance, question,
      ...page.things ? { things: page.things } : {} });
    return { ...frame, question, revision: session.revision };
  }
  // What they wait for an answer to, said again.
  private static asks({ campaign }: PlaySession, who: string): string | undefined {
    return AskedAloud.again(campaign, who, PlayerRevision.of(campaign).offered);
  }
  // What they look like, or say, as they are come to.
  private static seen(session: PlaySession, frame: Told, who: string): string | undefined {
    return SceneModel.build(session.told?.screen ?? frame.screen).subjects.find(s => s.id === who)?.says?.[0];
  }
  // A line with words (the company's own, where nothing was said by it, is none).
  private static said(l: TalkLine): boolean { return l.kind !== 'you' || !!l.text; }
}
