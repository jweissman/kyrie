import { BookOpposition, type BookFoe } from '../../src/canon/book-opposition';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';
import { Counted } from '../../src/counted';
import type { Frame, Message, Request } from '../../src/creation/protocol';
import { PlaySession } from '../../src/session/play-session';
import { Scenarios } from '../scenarios';
import { EngineGuard } from './engine-guard';
import { EnginePlayback } from './engine-playback';
import { EngineRehearsal } from './engine-rehearsal';
import { TrialBill } from './trial-bill';

// The engine's side of a trial the books offer (DR-507, OR-12920; the owner, 27 December: "generate a party of heroes
// that could challenge it and then engage in a combat"): a page of its own, opened from the book, with no game in it.
// Four heroes of a level to meet the entry stand in a world of one bare place, and what they face is fought as a
// rehearsal is, on the fight's own page: watched (EnginePlayback), or with the heroes in the player's hands
// (EngineRehearsal). It keeps nothing, and no game under way anywhere hears of it.
export class BookHost extends EngineGuard {
  private static readonly dir = 'book/trial';
  private readonly playback: EnginePlayback;
  protected override readonly rehearsal: EngineRehearsal;
  constructor(tell: (message: Message) => void, private readonly foe: BookFoe) {
    super(m => { tell(m.kind === 'frame' ? { ...m, frame: BookHost.bare(m.frame) } : m); });
    const bill = new TrialBill(foe);
    this.playback = new EnginePlayback(this, bill, frame => { tell({ kind: 'frame', frame }); });
    this.rehearsal = new EngineRehearsal(this, this.aside, bill);
  }
  // The host of the trial a page asks for.
  static of({ entry, level }: Extract<Request, { kind: 'trial' }>, tell: (message: Message) => void): BookHost {
    return new BookHost(tell, BookOpposition.foe(entry, (n, noun) => Counted.many(n, noun), level));
  }
  override saving(): void { /* A trial is no game, and none is kept of it. */ }
  override async handle(request: Request): Promise<unknown> {
    if (request.kind === 'trial') { return this.gathered(); }
    if (request.kind === 'rehearsal' && EnginePlayback.moves.has(request.move)) {
      return this.playback.take(request.move);
    }
    if (request.kind === 'rehearsal') { this.playback.stop(); }
    const answer = await super.handle(request);
    return request.kind === 'rehearsal' ? BookHost.bare(answer as Frame) : answer;
  }
  // The four, where they stand.
  private async gathered(): Promise<Frame> {
    const { dir } = BookHost, { level } = this.foe;
    const party = BookOpposition.heroes(this.foe.id).map(h => ({ ...h, level, prepared: true }));
    const source = new OverlayBundleSource(Scenarios.source(), {
      [`${dir}/site.kyr`]: `Module trial "A trial" { Place ground "the ground" is room outdoors.
        Company party "You" of ${party.length} at ground. Goal false. }`,
      [`${dir}/module.json`]: JSON.stringify({ version: 1, source: 'site.kyr', rules: ['world'], globals: ['party'],
        exports: { party: 'party' } }),
      [`${dir}/trial.campaign.json`]: JSON.stringify({ version: 1, name: 'A trial', party,
        modules: [{ id: 'trial', bundle: 'module.json' }] }) });
    return this.back(this.adopt(await PlaySession.start(source.resolve(`${dir}/trial.campaign.json`), 'book', source)));
  }
  // Where they stand, told bare: a trial's page reads nothing but its fight, of no hour or day, and a game's books, its
  // rows at rest and what can be done with everything carried were 2.4 of the 2.6 MB each blow sent to the page.
  override back(frame: Frame = super.back()): Frame { return BookHost.bare(frame); }
  private static bare(frame: Frame): Frame {
    const { focus, hand } = frame.question ?? {}, { screen } = frame;
    return { ...frame, entries: [], leaf: { story: [], journey: [] } as unknown as Frame['leaf'],
      screen: { ...screen, clock: '', items: [], party: screen.party.map(m => ({ ...m, acts: [] })) },
      ...focus ? { question: { focus, ...hand ? { hand } : {} } } : {} };
  }
}
