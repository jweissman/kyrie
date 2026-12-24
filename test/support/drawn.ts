import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionMenu } from '../../src/frame/question-menu';
import type { Choice } from '../../src/presentation/choice-list';
import type { Menu, View } from '../../src/frame/menu-model';
import type { Attention } from '../../src/presentation/attending';

// The menu a client draws of a frame as attention would have it (OR-2803: the page draws the question alone): a person
// is the question asked of a talk with them (its page and its trade the session's to ask), the place the frame's own
// question.
export class Drawn {
  static of(frame: Frame, attention: Exclude<Attention, { kind: 'thing' }>, at: { view?: View; open?: string[]; page?: number; trading?: boolean }
    = {}): Menu {
    const asked = attention.kind === 'person' ? MenuTree.framed(frame, { kind: 'talk', with: attention.id,
      page: at.page ?? 0, trading: !!at.trading }) : frame;
    return QuestionMenu.drawn(asked, at.view ?? 'here', at.open ?? []);
  }
  // A thing looked at: what the place's question asks of it in place of the four (OR-8669), every page of it.
  static thing(frame: Frame, id: string): Choice[] {
    const asked = (page: number) => MenuTree.question(frame, { kind: 'place', asking: `${id}#look`, page }).place;
    const first = asked(0);
    return Array.from({ length: Math.max(0, (first?.page.of ?? 1) - 1) }, (_, n) => asked(n)!.rows).flat();
  }
}
