import type { Choice } from '../../../src/presentation/choice-list';
import { WayOut } from '../../../src/frame/way-out';
import { PressGuard } from '../press-guard';
import { Pressable } from '../pressable';
import type { ReaderApp } from '../reader-app';

// What the page is gone back from by, always in view (DR-332, DR-540; the owner, 17 December: "it makes sense for there
// to be an 'x' in the upper-right corner during conversation … it should always be available in the play environment
// ('back', 'take your leave') without needing a menu item"): a × in the window's corner, beside the game's own mark,
// the engine's own way out (WayOut) of a talk, of its trade, of a page of a place turned to, of what is asked in place
// of the four, and of a page of a fight's hand. Escape does the same. It stands where that is a row of the page too: a
// brother's talk had its "Leave it there…", in the gold, below the fold of the page, and no × (OR-13457).
export class PageAway {
  static View({ app }: { app: ReaderApp }) {
    const away = WayOut.back(app.state.frame?.question);
    return away && <PageAway.Mark away={away} go={() => app.choose(away)} />;
  }
  static Mark({ away, go }: { away: Choice; go: () => void }) {
    return <Pressable.View form="corner" className="page-away" data-control="page-away" data-action={away.id}
      aria-label={away.label} {...PressGuard.once(go)}>
      <svg className="game-mark-lines" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
        <path d="M4 4l10 10M14 4L4 14" /></svg></Pressable.View>;
  }
}
