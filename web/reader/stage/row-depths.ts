import { RowDepth, type Depth } from '../../../src/frame/row-depth';

// A row of the engine's question drawn at its depths (OR-2223, RowDepth): on a phone, where one of the four has a line,
// its intent; where there is room, its title; and on a second look (the hand held over it, a reader of the page asking
// what it is), its title where its intent was drawn, and why it bears each colour it does, in the grounds' words. The
// page makes none of them: each is the engine's, read from the frame's question.
export class RowDepths {
  // The page's narrow measure, where a row's words take two lines (menu.css: max-width 600px).
  static readonly narrow = '(max-width: 600px)';
  static phone(): boolean { return typeof matchMedia === 'function' && matchMedia(RowDepths.narrow).matches; }
  // The words drawn of a row: its intent on a phone, its title elsewhere; without depths, the words it was given.
  static words(depth: Depth | undefined, given: () => string): string {
    return depth ? RowDepths.phone() ? depth.intent : depth.title : given();
  }
  // What a second look says beyond the words drawn, one line each, or nothing where there is nothing more.
  static look(depth: Depth | undefined, drawn: string, gilded = true): string | undefined {
    const lines = depth ? RowDepth.look(depth, drawn, gilded) : [];
    return lines.length ? lines.join('\n') : undefined;
  }
}
