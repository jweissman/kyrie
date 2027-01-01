import { SingleModule } from '../../src/campaign/single-module';
import type { BundleSource } from '../../src/campaign/bundle-source';
import { PlaySession } from '../../src/session/play-session';
import { Journey } from '../../src/session/journey';
import { ScreenModel } from '../../src/ui/screen-model';
import { Itineraries } from '../../src/presentation/itinerary';
import type { CreatureGenerationContext } from '../../src/content';
import { type LandChart, Earned } from 'kyr-lang';
import type { CalendarStart } from '../../src/time/calendar';
import { PlayerView } from '../../src/presentation/player-view';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { Narrator, type Leaf } from '../../src/presentation/narrator';
import type { Glance } from '../../src/presentation/glance-types';
import { Pursuit } from '../../src/session/pursuit';
import type { Tally } from '../../src/costs';
import { CostScope } from './cost-scope';
import type { Screen } from '../../src/presentation/screen-types';
import { Horizon } from './horizon';
import { KyrOracle } from './kyr-oracle';
import { Played } from './played';
import { Unfilled } from './unfilled';

// The smallest world a rule can be proved in (Mission 21, Phase 0): one Kyr module written in the spec (see
// SingleModule), on the shared rules, started in a tenth of a second in a process that has started one (0.22 s warm
// and 0.53 s cold in a fresh one: it still installs the canon and the shared rules) where a generated country takes
// seven to ten; on a horizon, the kernel of the shared rules and the packages named, it starts in a fraction of that,
// and a read beyond its horizon fails as one: see Horizon). Its ids
// are the module's own under `t__` (a place `yard` is `t__yard`); its company must be `party`. What it plays is the
// engine's and the page's own: a Journey by the labels a player sees, the glance the page leads with, the screen it is
// drawn from. A rule proved here needs no Westernesse; what only Westernesse proves (that its generators write what
// the rule then reads) stays in the confidence suite beside it.
//   const t = await Tiny.start(`Place yard "the yard" is room outdoors. Company party "You" of 1 at yard.`);
//   const t = await Tiny.start(kyr, { horizon: ['needs'] });   the kernel and food and sleep, and nothing else
export class Tiny {
  leaf!: Leaf;
  screen!: Screen;
  // What its start crossed (see Costs): a tiny world draws no country and composes no world.
  costs: Tally = {};
  private horizon?: Horizon;
  private oracle?: KyrOracle;
  private constructor(readonly journey: Journey, { follow, unread }: { follow?: string; unread?: boolean } = {}) {
    if (follow) { Pursuit.follow(this.campaign, `t__${follow}`); }
    if (!unread) { this.look(); }
  }
  // The module's body (or a whole `Module t "…" { … }`), the company's members, and any other rules it reads; and the
  // land of its place `region` where it has one drawn by hand, its open country as places t0, t1… (see LandModel).
  // horizon: the packages of the shared rules it is proved among, beyond the kernel (rules: the whole set, by default);
  // base: the source of the rules, where a spec lays its own over them. Given several texts, they are one module's
  // files, in the order its manifest names them.
  static async start(kyr: string | readonly string[], options: { party?: CreatureGenerationContext[]; rules?: string[];
    horizon?: string[]; seed?: string; chart?: LandChart; calendar?: CalendarStart; canon?: string[]; own?: boolean;
    night?: 'none'; currency?: string; earned?: boolean; base?: BundleSource; pages?: boolean; follow?: string;
    unread?: boolean } = {}):
    Promise<Tiny> {
    if (options.horizon && options.rules) { throw new Error('A tiny world takes a horizon or its rules, not both'); }
    const horizon = options.horizon && new Horizon(options.horizon);
    const started = () => Tiny.started(kyr, horizon
      ? { ...options, rules: horizon.manifest, own: options.own ?? horizon.canonless } : options);
    const tiny = horizon ? await horizon.within(started) : await started();
    tiny.horizon = horizon;
    horizon?.peaceful(tiny.world);
    return tiny;
  }
  private static async started(kyr: string | readonly string[],
    options: Parameters<typeof SingleModule.source>[1] & { seed?: string; earned?: boolean; pages?: boolean;
      follow?: string; unread?: boolean }):
    Promise<Tiny> {
    // What its start alone cost (CostScope), never what other work in the process did meanwhile.
    KyrOracle.ready();
    const { value: session, costs } = await CostScope.of(() => {
      const { source, campaign } = SingleModule.source(kyr, options);
      return PlaySession.start(campaign, options.seed ?? 'tiny', source);
    });
    // The earned stage (OR-1245): every surface earned at once, for a rule of the map or the lenses proved here.
    if (options.earned) { Earned.grant(session.campaign); }
    const tiny = new Tiny(Journey.of(session, true), options);
    tiny.journey.unpaged = !options.pages;
    tiny.costs = costs;
    // Beside the reference interpreter, where KYR_ORACLE asks (OR-2561).
    tiny.oracle = KyrOracle.begin(typeof kyr === 'string' ? kyr : kyr.join('\n'), tiny.world);
    return tiny;
  }
  // What it does, a read beyond its horizon said as one (see Horizon).
  private within<T>(work: () => Promise<T>): Promise<T> { return this.horizon ? this.horizon.within(work) : work(); }
  get session(): PlaySession { return this.journey.session; }
  // Whether the host's last act came off (its event's result), for the reference's check beside it.
  private get came(): boolean | undefined {
    const result = this.campaign.history.at(-1)?.result;
    return result === undefined ? undefined : result === 'success';
  }
  get campaign() { return this.journey.campaign; }
  get world() { return this.campaign.world; }
  get glance(): Glance { return this.leaf.glance!; }
  // What the page leads with in gold: the next step of the one aim followed (the owner, 12 November), and nothing else.
  get gold() { return this.glance.acts.filter(a => a.continues || a.aspects.includes('undertaking')); }
  // The page as what is led again is told by it (LedAgain.page).
  get page() { return { campaign: this.campaign, here: this.where()! }; }
  where(who = 'party'): string | undefined { return this.journey.at(who); }
  // The aim chosen in the notes (Follow this), by its id in the module, or none. An aim followed before any page is
  // drawn is the start's (its option follow), and the page without it is never drawn; nor is a start's page where the
  // spec acts at once and reads none before (unread: it has no leaf until then). Each page drawn was some 40 ms of the
  // quick specs' time (OR-14217).
  follow(aim?: string): this {
    Pursuit.follow(this.campaign, aim === undefined ? undefined : `t__${aim}`);
    return this.look();
  }
  // Steps by the labels a player sees (see Journey), then the page as it is drawn after them.
  async play(...steps: string[]): Promise<this> {
    const oracle = this.oracle;
    if (oracle) {
      return this.within(async () => {
        for (const step of steps) {
          oracle.before(this.world);
          await this.journey.play(step); oracle.step(step, this.world, this.came);
        }
        return this.look();
      });
    }
    return this.within(async () => { await this.journey.play(...steps); return this.look(true); });
  }
  // A command by its id, as the page sends it, told as the page tells it.
  async perform(command: string): Promise<this> {
    const c = this.campaign, before = PlayerView.observe(c), event = await this.act(command);
    const moved = before.location?.id !== c.world.one('at', c.playerActor ?? 'party');
    // Charted, as the page's frame is (Itineraries.charted): the page draws the map from it.
    this.screen = Itineraries.charted(c, ScreenModel.build(c));
    this.leaf = Narrator.shown(c, this.screen, { event, feedback: ActionFeedbackView.read(c, event, before),
      said: command, moved });
    Unfilled.none(this);
    return this;
  }
  // Commands one after another, as the legs of one journey are (LedPages): the page is the last one's, and none on the
  // way is drawn. For a spec that only has to come to where its rule is, and reads the last page alone. What a page
  // drawn does (what it led with remembered, some of the fights about the company played out) is then not done on the
  // way, and a spec that turns on it performs each (OR-14217).
  async through(...commands: string[]): Promise<this> {
    for (const command of commands.slice(0, -1)) { await this.act(command); }
    return this.perform(commands.at(-1)!);
  }
  private async act(command: string) {
    this.oracle?.before(this.world);
    const event = await this.within(() => Played.leg(this.session, command));
    this.oracle?.performed(command, this.world, this.came);
    return event;
  }
  // drawn: the screen the journey has just drawn for where the company stands, after its steps (Journey.screen,
  // charted as this is), not drawn again (OR-8706: a tiny world's step had drawn it twice); else drawn afresh, as after
  // an aim followed, which moves neither the world nor the record the journey keeps its screen by.
  look(drawn = false): this {
    this.screen = drawn ? this.journey.screen() : Itineraries.charted(this.campaign, ScreenModel.build(this.campaign));
    this.leaf = Narrator.shown(this.campaign, this.screen);
    Unfilled.none(this);
    return this;
  }
}
