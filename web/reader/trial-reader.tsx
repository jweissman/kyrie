import type { Frame, Message } from '../../src/creation/protocol';
import type { Choice } from '../../src/presentation/choice-list';
import { RehearsalRows } from '../../src/presentation/rehearsal-view';
import { TrialBook } from '../../src/ui/trial-book';
import { ReaderApp, type AppState } from './reader-app';
import { ReaderOptions } from './reader-options';

// A trial the books offer, as a page of its own (?trial=<entry>&level=<n>; the owner, 28 December: "the rehearsals
// possible from the phb should be playbacks in the full combat interface, not just a sim -- we should be able to pause,
// replay etc."; DR-507, OR-12920): the game's one page, with the fight's one page on it from its first frame to its
// last, and nothing of a game: none is read, kept or begun, and it has no aside. It is played by the engine's clock
// (EnginePlayback), or, asked for so (&fight), fought by the reader (EngineRehearsal). It is gone back from to the book,
// to the place in it that it was opened at.
export class TrialReader extends ReaderApp {
  static asked(query: URLSearchParams): boolean { return !!query.get('trial'); }
  override readonly apart = true;
  override state: AppState = { ...ReaderApp.initial(undefined, this.props.query), phase: 'loading',
    options: ReaderOptions.read(this.props.query), stage: TrialBook.gathering };
  private asking = false;
  private get entry(): string { return this.props.query.get('trial')!; }
  protected override async boot() {
    const { query } = this.props, level = Number(query.get('level')) || undefined;
    document.title = TrialBook.place;
    try {
      await this.engine.request({ kind: 'trial', entry: this.entry, ...level ? { level } : {} });
      await this.move(query.has('fight') ? `foe:${this.entry}` : 'watch');
    } catch (error) { this.failed(error); }
  }
  // Its own rows: the clock's, another showing, the heroes taken in hand, and the way back to the book.
  protected override taken(row: Choice): boolean {
    const move = RehearsalRows.move(row.command);
    if (move === undefined) { return false; }
    if (row.command === TrialBook.book.command) { this.leave(); } else { void this.move(move); }
    return true;
  }
  private async move(move: string) {
    if (this.asking) { return; }
    this.asking = true;
    try { this.stand(await this.engine.request<Frame>({ kind: 'rehearsal', move })); }
    catch (error) { this.failed(error); } finally { this.asking = false; }
  }
  protected override listen(message: Message) {
    if (message.kind === 'progress') { return; }
    if (message.kind === 'frame' && (!message.frame.combat || message.frame.combat.watched)) { this.stand(message.frame); return; }
    super.listen(message);
    if (message.kind === 'frame') { this.setState({ phase: 'play' }); }
  }
  // The fight as it now stands: what came since the frame before is played blow by blow (FightPlay), another showing
  // is a fight of its own, and one shown to its end is shown there at once. The keys rest where they were.
  protected stand(frame: Frame) {
    const { combat } = frame;
    if (!combat) { return; }
    this.setState(({ frame: before, fight, cursor }) => {
      const was = before?.combat, now = combat.watched, same = now && was?.watched?.showing === now.showing;
      const last = (c: typeof combat) => c.exchanges.at(-1)?.n;
      return { phase: 'play', frame, pending: undefined, view: 'here', open: [], cursor: same ? cursor : 0,
        fight: !same ? was && !was.outcome && !now ? fight! : ReaderApp.begun(frame, fight)
          : now.skipped ? ReaderApp.mark(frame, fight) : last(combat) === last(was!) ? fight! : ReaderApp.mark(before!, fight) };
    });
  }
  // Back to the book: the page it was opened from, as it stood there; put away, where it was opened over a page of the
  // game's; else (its address opened by itself, or from a file, which says nothing of where it came from) the entry's
  // own page.
  override leave() {
    if (document.referrer.includes('/encyclopedia/')) { history.back(); return; }
    if (parent !== window && document.referrer) { parent.postMessage({ kyrie: 'encyclopedia-away' }, '*'); return; }
    location.href = TrialBook.entry(this.entry);
  }
}
