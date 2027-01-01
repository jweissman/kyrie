import { createRef, type ReactNode } from 'react';
import { ReaderApp, type AppState } from './reader-app';
import { ReaderStore } from './reader-store';
import { Walked, type Shows } from './walked';

// A life that is walked (?walked, DR-731, OR-14352): the game's one page, with the arenas' page laid under it, on which
// whoever plays goes about wherever the place has an arena. Whoever is spoken with there is spoken with on the page's
// own talk, over the floor; and what no arena is drawn for is told by the page as it always was.
export class WalkedReader extends ReaderApp {
  // Painted: in no other dress is there a floor to be seen behind the words.
  override state: AppState = { ...this.initially() };
  private readonly floor = createRef<HTMLIFrameElement>();
  private initially(): AppState {
    const was = ReaderApp.initial(ReaderStore.read(), this.props.query);
    return { ...was, options: { ...was.options, render: 'painted' } };
  }
  // Every frame as it comes, before it is drawn.
  static getDerivedStateFromProps(_: unknown, { frame }: AppState): Partial<AppState> | null {
    const over = frame && Walked.over(frame);
    return over === frame ? null : { frame: over };
  }
  private get shows(): Shows { return this.state.phase === 'play' ? Walked.shows(this.state.frame) : 'page'; }
  override componentDidMount() {
    window.addEventListener('message', this.said);
    super.componentDidMount();
  }
  override componentWillUnmount() {
    window.removeEventListener('message', this.said);
    super.componentWillUnmount();
  }
  override componentDidUpdate(props: unknown, was: AppState) {
    super.componentDidUpdate(props, was);
    const { frame, phase, pending } = this.state;
    if (was.frame !== frame || was.phase !== phase || was.pending && !pending) { this.tells(); }
  }
  private tells() {
    const { frame, pending } = this.state, { shows } = this, to = this.floor.current?.contentWindow;
    document.documentElement.setAttribute('data-walked', shows);
    if (!frame || shows === 'page' || pending) { return; }
    to?.postMessage({ kyrie: 'life', told: Walked.told(frame) }, '*');
    // The keys go to whichever of the two is before whoever plays.
    if (shows === 'floor') { to?.focus(); } else { window.focus(); }
  }
  private readonly said = ({ source, data }: MessageEvent<unknown>) => {
    if (source !== this.floor.current?.contentWindow) { return; }
    const { frame } = this.state, id = Walked.pressed(data);
    if (Walked.ready(data)) { this.tells(); }
    else if (Walked.away(data)) { location.href = 'mono.html'; }
    else if (id !== undefined && frame) {
      const row = Walked.rows(frame).find(r => r.id === id);
      if (row) { this.choose(row); } else { this.tells(); }
    }
  };
  override render(): ReactNode {
    return <><iframe ref={this.floor} className="walked-floor" src={Walked.floor} title="Where you are" />
      {super.render()}</>;
  }
}
