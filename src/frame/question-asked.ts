import type { Frame } from '../creation/protocol';
import type { PlaySession } from '../session/play-session';
import type { Choice } from '../ui/choice-list';
import { SceneModel } from '../ui/scene';
import { MenuTree } from './menu-tree';
import { TalkLines, type TalkLine } from './talk-lines';
import type { Question } from './talk-question';

// The question asked of a frame a client tells (its screen and its leaf), from the session's focus (OR-1451): the
// conversation's lines told from it first, once for each step (what they were doing as the company came over, what was
// said and what came of it), then the question (MenuTree.question), which the session keeps as what was there to say.
// Every client tells its frames by this one way: the page's host, the terminal and the runner.
export class QuestionAsked {
  static settle(session: PlaySession, frame: Pick<Frame, 'screen' | 'leaf'> & Partial<Pick<Frame, 'menu'>>): Question {
    const c = session.conversation, untold = c?.untold;
    if (c && untold) {
      const says = untold.opening ? SceneModel.build(session.told?.screen ?? frame.screen).subjects
        .find(s => s.id === c.with)?.says?.[0] : undefined;
      const choice = { id: untold.opening ? `${c.with}#talk` : '', label: untold.said ?? '', tone: 'person' } as Choice;
      session.tell([...says ? [{ kind: 'telling' as const, text: says }] : [], ...untold.exchange
        ? TalkLines.lines(frame as Frame, choice, untold.said ?? '', c.lines).filter(l => this.said(l)) : []]);
    }
    // What the act's telling owes of what was said, before the question that offers asking for it (SpeechOwed).
    session.owe(frame.leaf.exchange?.owed);
    // And what its glance leaves unread of the place, for a look about (PlaceLook).
    session.glanced(frame.screen.place.id, frame.screen.elapsed, frame.leaf.glanced);
    const focus = session.focus.kind === 'place' && session.unlooked ? { ...session.focus, unlooked: true as const }
      : session.focus;
    const asked = MenuTree.question(frame, focus, session.conversation, session.campaign);
    // (The question's focus the session's own again: what was left unread is the question's rows', never its focus.)
    const question = asked.focus === focus ? { ...asked, focus: session.focus } : asked;
    session.questioned({ screen: frame.screen, glance: frame.leaf.glance, question });
    return question;
  }
  // A line with words (the company's own, where nothing was said by it, is none).
  private static said(l: TalkLine): boolean { return l.kind !== 'you' || !!l.text; }
}
