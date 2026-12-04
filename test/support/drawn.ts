import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionMenu } from '../../src/frame/question-menu';
import type { Menu, View } from '../../src/frame/menu-model';
import type { Attention } from '../../src/presentation/attending';

// The menu a client draws of a frame as attention would have it (OR-2803: the page draws the question alone): a person
// is the question asked of a talk with them (its page and its trade the session's to ask), a thing is examined, the
// place is the frame's own question.
export class Drawn {
  static of(frame: Frame, attention: Attention, at: { view?: View; open?: string[]; page?: number; trading?: boolean }
    = {}): Menu {
    const asked = attention.kind === 'person' ? MenuTree.framed(frame, { kind: 'talk', with: attention.id,
      page: at.page ?? 0, trading: !!at.trading }) : frame;
    return QuestionMenu.drawn(asked, at.view ?? 'here', at.open ?? [],
      attention.kind === 'thing' ? { examined: attention.id } : {});
  }
}
