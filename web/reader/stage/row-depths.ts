import { RowDepth, type Depth } from '../../../src/frame/row-depth';
import { AsideStands } from '../aside-stands';

// A row of the engine's question drawn at its depths (OR-2223, RowDepth): on a phone, where one of the four has a line,
// its intent; where there is room, its title; and on a second look (the hand held over it, a reader of the page asking
// what it is, a finger's tap beside it: SecondLook), its title where its intent was drawn, and why it bears each colour
// it does, in the grounds' words. The page makes none of them: each is the engine's, read from the frame's question.
export class RowDepths {
  // The page's narrow measure, where a row's words take two lines (menu.css: max-width 600px).
  static readonly narrow = '(max-width: 600px)';
  static phone(): boolean {
    return typeof matchMedia === 'function' && (matchMedia(RowDepths.narrow).matches || AsideStands.narrows());
  }
  // The words drawn of a row, on one line (OR-8558): its intent on a phone, its title elsewhere where it holds a line,
  // as the engine says (RowDepth.line); without depths, the words it was given.
  static words(depth: Depth | undefined, given: () => string): string {
    return depth ? RowDepth.line(depth, RowDepths.phone()) : given();
  }
  // What the words drawn leave out of what the row stakes (Depth.stake: its coin, its hours, its one try, its odds),
  // said beside them before whatever else is; and the first of it alone (brief), where the row has no room for more.
  static beside(depth: Depth | undefined, drawn: string, note?: string): string | undefined {
    const stake = RowDepth.staked(depth?.stake, drawn);
    return [stake, RowDepth.unstaked(note, stake, depth?.intent)].filter(Boolean).join(' · ') || undefined;
  }
  static brief(depth: Depth | undefined, drawn: string): { brief?: string } {
    const [first] = RowDepth.staked(depth?.stake, drawn).split(' · ');
    return first ? { brief: first } : {};
  }
}
