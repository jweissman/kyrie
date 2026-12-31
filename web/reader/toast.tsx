import { Pressable } from './pressable';
import type { ReaderApp } from './reader-app';

// Something went wrong, said plainly where it can be seen and dismissed. Or the engine has stopped answering
// (EngineWatchdog, OR-9661): said in the page's words, never a stage held for ever, with the one thing the player can
// do but wait, begin again from the game last kept (the page loaded afresh, its title's Continue); the notice goes of
// itself if the engine answers after all. One control either way, the notice put away (the stall's by beginning again):
// the page invents no more of its own.
export class Toast {
  // The engine answering no more, in every dress's words, and what is done of it.
  static readonly stalled = { said: 'The game has stopped answering.', act: 'Begin again' } as const;
  static View({ app }: { app: ReaderApp }) {
    const stalled = !!app.state.stalled;
    if (!stalled && !app.state.error) { return null; }
    const [said, label, glyph] = stalled ? [Toast.stalled.said, Toast.stalled.act, Toast.stalled.act]
      : [app.state.error, 'Dismiss', '×'];
    return (
      <div className="toast" role="alert" data-id={stalled ? 'stalled' : 'error'}>
        <p>{said}</p>
        <Pressable.Own data-action="dismiss" onClick={stalled ? app.beginAgain : app.dismiss}
          aria-label={label}>{glyph}</Pressable.Own>
      </div>
    );
  }
}
