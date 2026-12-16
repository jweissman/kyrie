import type { Expander, PlaySession } from '../../src/session/play-session';
import type { Frontier } from '../../src/world/frontier';
import type { Campaign } from '../../src/campaign/campaign';
import type { Screen } from '../../src/presentation/screen-types';
import { AttentionReads } from '../../src/presentation/attention-reads';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenModel } from '../../src/ui/screen-model';
import type { DangerAhead } from './danger-ahead';

// What the world held back that the company has come within reach of, taken up between frames (OR-6680), while the
// player reads: once the game is kept after a frame, and the player has been reading for a moment (grace: a hand
// pressing on at once is answered as it was, the world not grown under it), the session's own step (PlaySession.takeUp:
// take-up:<ids>) is taken, charged to the last command's receipt as the country beyond prepared is, and the game kept
// again (again). A command pressed meanwhile gives it up at its next module, the world put back (yieldTo), and takes up
// what it comes near itself, as before.
export class EngineTakeUp {
  private taking?: Promise<boolean>; private yielding = false;
  // reach: the way bound for or asked after, and the frame (where its walks and journeys go: a journey is one command).
  // again: the game kept again, once something is taken up.
  constructor(private readonly reach: () => { toward: (string | undefined)[]; screen?: Screen },
    private readonly again: () => void) {}
  // A frontier's expansion, with what it holds back within reach and its taking up (PlaySession's Expander).
  static of(f: Frontier, expand: (campaign: Campaign) => Promise<unknown>): Expander {
    return { expand, due: f.due.bind(f), takeUp: f.takeUp.bind(f) };
  }
  static grace = 400;
  private asked = 0; private timer?: ReturnType<typeof setTimeout>;
  at(session: PlaySession): void {
    const asked = ++this.asked;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (asked !== this.asked || this.taking) { return; }
      this.ready(session);
      void this.run(session).then(took => { if (took) { this.again(); } });
    }, EngineTakeUp.grace);
  }
  // And what the attention reads of every act of the module, worked out in the same slot (AttentionReads.ready: the
  // first telling leg's cold scans), carried to what the taking up joins.
  ready(session: PlaySession): void {
    const charged = session.charging('background');
    try { AttentionReads.ready(session.campaign); } catch { /* left for the leg that needs it to say */ } finally {
      charged();
    }
  }
  run(session: PlaySession): Promise<boolean> {
    if (this.taking) { return this.taking; }
    const charged = session.charging('background'), { toward, screen } = this.reach();
    const ids = [...toward,
      ...[...screen?.around ?? [], ...screen?.destinations ?? [], ...screen?.roads ?? []].map(d => d.id)];
    this.yielding = false;
    const taking = this.taking = session.takeUp(ids.filter((x): x is string => !!x), () => this.yielding)
      .then(took => { if (took && !this.yielding) { EngineTakeUp.read(session); } return took; })
      .catch(() => false).finally(() => { if (this.taking === taking) { this.taking = undefined; } charged(); });
    return taking;
  }
  // What the next frame reads of what was taken up, worked out while the player still reads (where the company is,
  // and its glance): the turn after a take-up had paid it cold (OR-7850: a still turn's glance 350 to 530 ms in the
  // quality walk, the leg's whole expansion when it was taken up within a journey's leg).
  static read(session: PlaySession): void {
    const c = session.campaign;
    try { AttentionReads.ready(c); Narrator.leaf(c, ScreenModel.build(c)); } catch { /* the next frame says it */ }
  }
  // The country beyond a march-stone a step away, drawn and parsed while the player reads (see Frontier.prepare); one
  // at a time, and what goes wrong is left for the crossing itself to say. And the one beyond where a journey is bound,
  // or the map was last asked the way to, however far (OR-5060: toward).
  preparing?: Promise<void>;
  // A world with no frontier of its own (a campaign named: a1) takes up what it held through the first frame at once
  // after it all the same, never 400 ms on (at), where the first press had come first and paid for it (OR-8825).
  prepare(frontier: Frontier | undefined, session: PlaySession | undefined, toward: (string | undefined)[]): void {
    if (!session || this.preparing) { return; }
    if (!frontier) { if (session.holding()) { void this.soon(session); } return; }
    // What the world held through the first frame taken up first (soon): the country beyond is drawn from the world
    // as it will stand (its names, its paintings, what it holds back), not as it stood at the start.
    const charged = session.charging('background');
    this.preparing = this.soon(session).then(() => frontier.prepare(session.campaign, toward)).catch(() => undefined)
      .finally(() => { this.preparing = undefined; charged(); });
  }
  // What the world held through the first frame (PlaySession.soon), taken up at once after it, as what is being taken
  // up: a command pressed, a keep or a grant waits for it (settled), and it is never given up for one.
  soon(session: PlaySession): Promise<boolean> {
    if (this.taking) { return this.taking; }
    const charged = session.charging('background');
    const taking: Promise<boolean> = this.taking = session.soon()
      .then(() => { EngineTakeUp.read(session); return true; }, () => false)
      .finally(() => { if (this.taking === taking) { this.taking = undefined; } charged(); });
    return taking;
  }
  // What the world held through the first frame, taken up now where nothing holds it off (EngineHost.saving).
  first(session: PlaySession | undefined): Promise<unknown> {
    return !this.still && session?.holding() ? this.soon(session) : Promise.resolve();
  }
  // Settled: whatever is being taken up, taken up.
  settled(): Promise<unknown> { return this.taking ?? Promise.resolve(); }
  // A command pressed: what is being taken up is given up at its next module and put back (the command that then
  // comes near takes it up as before), so that no press waits on more than one module's install.
  yieldTo(): Promise<unknown> { this.asked++; this.yielding = !!this.taking; return this.settled(); }
  // Let go (EngineHost.letGo): nothing more armed while the player reads (taken up, prepared, its danger reckoned)
  // until the host is asked again (still), and what is under way finished.
  still = false;
  async letGo(danger: DangerAhead): Promise<void> {
    this.still = true; clearTimeout(this.timer); this.asked++; danger.stop();
    await this.settled(); await danger.done; await this.preparing;
  }
}
