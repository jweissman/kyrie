import type { PlaySession } from '../../src/session/play-session';
import type { Frame } from '../../src/creation/protocol';
import { CommandCoordinator } from '../../src/session/command-coordinator';
import { Focusing } from '../../src/session/focus';
import { ScreenViews } from '../../src/presentation/screen-views';
import { TalkPages } from '../../src/frame/talk-pages';
import { TalkFocus } from '../../src/presentation/talk-focus';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Question } from '../../src/frame/talk-question';
import { PlaceQuestion } from '../../src/frame/place-question';
import { TimeRow } from '../../src/frame/time-row';
import type { Choice } from '../../src/presentation/choice-list';
import { AskedRows } from './asked-rows';
import { HonestPlayer } from './honest-player';

// What a press of the page is for: a row taken that does something in the world; a page or a fold turned, or a trade
// opened; somebody turned to, or spoken to; a talk left; a way or a journey gone.
export type Use = 'does' | 'turns' | 'talks' | 'leaves' | 'goes';

// The page's lit row taken, each press of it counted as the page asks it: a talk left, a page turned back.
export class Presser extends HonestPlayer {
  readonly uses: Record<Use, number> = { does: 0, turns: 0, talks: 0, leaves: 0, goes: 0 };
  onAct?: (command: string) => void;
  private journeying = false;
  constructor(s: PlaySession) {
    super(s);
    const g = this.glanced, perform = g.perform.bind(g);
    g.perform = async (command: string) => {
      if (this.journeying) { return perform(command); }
      const was = this.op(command), use = this.use(command);
      await this.shown(command);
      this.onAct?.(command);
      // Said already, at the press that turned to whoever it is said to (OR-2324).
      const said = !!was && !this.op(command);
      this.uses[said ? 'talks' : use]++;
      return said ? g.look() : perform(command);
    };
  }
  get presses(): number { return Object.values(this.uses).reduce((n, x) => n + x, 0); }
  // A journey is one press, however many its legs, and the pause told of its end none.
  override async journey(command: string): Promise<void> {
    await this.shown(command);
    this.uses.goes++; this.journeying = true;
    try { await super.journey(command); } finally { this.journeying = false; }
  }
  // With what the page of a talk lays on it, the counters of whoever is talked with: without them a trader's wares
  // stood among what is said to them, two to a page.
  private framed() {
    const { screen, leaf } = this.glanced;
    const drawn = ScreenViews.drawn(this.s.campaign, screen, ScreenViews.drawing(this.s.focus));
    return MenuTree.framed({ entries: [], screen: drawn, leaf } as unknown as Frame);
  }
  question(): Question {
    return MenuTree.question(this.framed(), this.s.focus, this.s.conversation, this.s.campaign);
  }
  private use(command: string): Use {
    const op = this.op(command);
    return command.startsWith('go(') ? 'goes' : op?.speaker || op?.topic || /^(talk_to|recruit)\(/.test(command)
      ? 'talks' : 'does';
  }
  // The act a command is of (it says less than an act's id), as the page's own row for it carries; none, of the page's
  // own turns, or of what is offered no more.
  private op(command: string) {
    const id = CommandCoordinator.given(this.s.campaign, command)?.act ?? command;
    return this.s.campaign.offered().find(o => o.id === id);
  }
  // The rows of the page as it stands, turned to where a command is among them, a press for each page.
  async shown(command: string): Promise<boolean> {
    for (let i = 0; i < 20; i++) {
      const q = this.question(), rows = q.talk?.rows ?? q.place?.rows ?? [];
      if (rows.some(r => r.command === command)) { return true; }
      if (!q.talk && await this.turnedTo(command)) { continue; }
      const next = q.talk ? this.within(q.talk, command) : this.along(q, command);
      if (!next) { return false; }
      await this.turn(next);
    }
    return false;
  }
  // Whoever a word or a sale is with, turned to first: a word led with is said at the press that turns to them (the
  // four's own rows, OR-2324), a sale at one after it.
  private async turnedTo(command: string): Promise<boolean> {
    const offered = this.s.campaign.offered(), op = this.op(command);
    const who = op && op.schema !== 'talk_to' ? offered.filter(o => o.schema === 'talk_to').map(o => Focusing.whom(o))
      .find(p => p && Focusing.theirs(op, p)) : undefined;
    if (!who) { return false; }
    if (/^(buy|sell)/.test(command)) { this.uses.talks++; }
    await this.s.command({ key: `talk_to(${who})` });
    this.glanced.look();
    return true;
  }
  // In a talk: the trade opened for what is had of them for coin or work (a thing bought or sold, a haggle, a bed not
  // drawn among what is said), else its next page; or the talk left, where it is none of theirs. Looked for among what
  // is said, a haggle had been seventeen pages of an innkeeper's talk, turned to the last and not found.
  private within(talk: NonNullable<Question['talk']>, command: string): string | undefined {
    const op = this.op(command), trade = /^(buy|sell)/.test(command) || TalkFocus.services.has(op?.schema ?? '');
    if (!Focusing.theirs(op, talk.talk.subject.id)) {
      return talk.trading ? 'focus:trade:off' : talk.dismiss.command;
    }
    if (talk.trading !== trade) { return trade ? talk.opens : 'focus:trade:off'; }
    // A word of the company's own, under one row of the talk (TalkPages.folded): that row, on whichever page it stands.
    const under = talk.own?.some(c => c.command === command) && talk.rows.find(r => r.id === TalkPages.own.id);
    if (under) { return under.command; }
    return talk.page.at + 1 < talk.page.of ? `focus:page:${talk.page.at + 1}` : undefined;
  }
  // At the place: the page that holds the row turned to a press at a time, by the pages' own turns: on through its run,
  // back to the first from one before it, or out of the company's own.
  private along({ place }: Question, command: string): string | undefined {
    if (!place) { return undefined; }
    // One of several that a row asks for (how long to wait, which way): asked, then its own More… (AskedRows).
    const { at, of, own = of } = place.page, frame = this.framed(), { focus } = this.s;
    // One further in too: what is taken out of a box that is itself behind More to do here….
    const leads = (r: Pick<Choice, 'id' | 'label' | 'command'>) => AskedRows.all(frame, [r as Choice])
      .some(x => x.command === command);
    if (focus.kind === 'place' && focus.asking) {
      const { asking } = focus, on = place.rows.find(leads)
        ?? (leads({ id: asking, label: '', command: `focus:ask:${asking}` })
          ? place.rows.find(r => r.id === PlaceQuestion.more) : undefined);
      return on ? on.command : 'focus:place';
    }
    const holds = (n: number) => MenuTree.question(frame, { kind: 'place', page: n }).place!.rows.find(leads);
    const to = Array.from({ length: of }, (_, n) => n).find(holds);
    // The wait on no page of the place: the time lens's (PlaceRest.pages), which asks for how long.
    const wait = { id: TimeRow.id, label: '', command: `focus:ask:${TimeRow.id}` };
    if (to === undefined && leads(wait)) { return wait.command; }
    if (to === undefined) { return at ? 'focus:page:0' : undefined; }
    if (to === at) { return holds(at)!.command; }
    const next = to < at ? at >= own ? 0 : at - 1 : to >= own && at < own ? own : at + 1;
    return `focus:page:${next}`;
  }
  async turn(command: string): Promise<void> {
    this.uses[/^take_leave\(|^focus:place$/.test(command) ? 'leaves' : 'turns']++;
    await this.s.command({ key: command });
    this.glanced.look();
  }
}
