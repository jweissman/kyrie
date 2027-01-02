import { createRef, type ReactNode } from 'react';
import { ReaderApp, type AppState } from './reader-app';
import { ZxFloor } from './spectrum/zx-floor';
import { Walked, type Shows } from './walked';
import { WalkedCompany } from './walked-company';
import { Explored } from '../../src/frame/explored';

// A life that is walked (?walked, DR-731, OR-14352): the game's one page, with the arenas' page laid under it, on which
// whoever plays goes about wherever the place has an arena. Whoever is spoken with there is spoken with on the page's
// own talk, over the floor; and what no arena is drawn for is told by the page as it always was.
export class WalkedReader extends ReaderApp {
  // Who of the company is walked, by where they stand in it: whoever plays themselves, or another.
  private plays = 0;
  private readonly floor = createRef<HTMLIFrameElement>();
  // The last still of the floor, by its address, which the Spectrum has behind the words (ZxFloor).
  private still?: string | undefined;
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
    this.stilled();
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
    to?.postMessage({ kyrie: 'life', told: Walked.told(frame, this.played) }, '*');
    // The keys go to whichever of the two is before whoever plays.
    if (shows === 'floor') { to?.focus(); } else { window.focus(); }
  }
  private get played(): string | undefined {
    const { frame } = this.state;
    return this.plays && frame ? Explored.along(frame)[this.plays - 1]?.id : undefined;
  }
  private readonly turns = (who: number) => {
    if (this.shows !== 'floor' || !this.state.frame?.screen.party[who]) { return; }
    this.plays = who;
    this.forceUpdate();
    this.tells();
  };
  private stilled(still?: Blob) {
    if (this.still) { URL.revokeObjectURL(this.still); }
    this.still = still && URL.createObjectURL(still);
  }
  private readonly said = ({ source, data }: MessageEvent<unknown>) => {
    if (source !== this.floor.current?.contentWindow) { return; }
    const { frame } = this.state, id = Walked.pressed(data);
    const still = Walked.still(data), who = Walked.plays(data);
    if (still) {
      this.stilled(still);
      if (this.shows === 'talk') { this.forceUpdate(); }
    } else if (who !== undefined) { this.turns(who);
    } else if (Walked.ready(data)) { this.tells(); }
    else if (Walked.away(data)) { location.href = 'mono.html'; }
    else if (id !== undefined && frame) {
      const row = Walked.rows(frame).find(r => r.id === id);
      this.stilled();
      if (row) { this.choose(row); } else { this.tells(); }
    }
  };
  override render(): ReactNode {
    const { frame } = this.state;
    return <><iframe ref={this.floor} className="walked-floor" src={Walked.floor} title="Where you are" />
      <ZxFloor.Under.Provider value={this.shows === 'talk' ? this.still ?? '' : undefined}>{super.render()}
      </ZxFloor.Under.Provider>
      {this.shows === 'floor' && frame && <WalkedCompany party={frame.screen.party} plays={this.plays} turns={this.turns} />}</>;
  }
}
