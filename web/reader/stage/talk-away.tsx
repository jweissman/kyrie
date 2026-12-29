import { TalkQuestion, type TalkAsked } from '../../../src/frame/talk-question';
import { PressGuard } from '../press-guard';
import { Pressable } from '../pressable';
import type { ReaderApp } from '../reader-app';

// The way out of a talk, always in view (DR-332; the owner, 17 December: "it makes sense for there to be an 'x' in the
// upper-right corner during conversation … it should always be available in the play environment ('back', 'take your
// leave') without needing a menu item"): a × in the window's corner, beside the game's own mark, the engine's own
// dismiss (TalkAsked.dismiss) on every page of the talk and of its trade. Escape does the same. Not drawn where that is
// one of the page's rows already.
export class TalkAway {
  static View({ app, q }: { app: ReaderApp; q: TalkAsked }) {
    const away = TalkQuestion.apart(q);
    return away && <Pressable.View form="corner" className="talk-away" data-control="talk-away" data-action={away.id}
      aria-label={away.label} {...PressGuard.once(() => app.choose(away))}>
      <svg className="game-mark-lines" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
        <path d="M4 4l10 10M14 4L4 14" /></svg></Pressable.View>;
  }
}
