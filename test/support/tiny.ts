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
  // The page, drawn the first time anything reads it (OR-14217). One that another takes the place of, with no command
  // between them (a start, then an aim followed), is never drawn, and nothing is lost by it: what the pages shown are
  // remembered by (LedPages) is kept by the commands done, so the later page's stands for both.
  get leaf(): Leaf { return this.drawn().leaf; }
  get screen(): Screen { return this.drawn().screen; }
  private shown?: { screen: Screen; leaf: Leaf };
  private draw?: () => { screen: Screen; leaf: Leaf };
  // What its start crossed (see Costs): a tiny world draws no country and composes no world.
  costs: Tally = {};
  private horizon?: Horizon;
  private oracle?: KyrOracle;
  private constructor(private readonly played: Journey) { this.look(); }
  // The module's body (or a whole `Module t "…" { … }`), the company's members, and any other rules it reads; and the
  // land of its place `region` where it has one drawn by hand, its open country as places t0, t1… (see LandModel).
  // horizon: the packages of the shared rules it is proved among, beyond the kernel (rules: the whole set, by default);
  // base: the source of the rules, where a spec lays its own over them. Given several texts, they are one module's
  // files, in the order its manifest names them.
  static async start(kyr: string | readonly string[], options: { party?: CreatureGenerationContext[]; rules?: string[];
    horizon?: string[]; seed?: string; chart?: LandChart; calendar?: CalendarStart; canon?: string[]; own?: boolean;
    night?: 'none'; currency?: string; earned?: boolean; base?: BundleSource; pages?: boolean } = {}):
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
    options: Parameters<typeof SingleModule.source>[1] & { seed?: string; earned?: boolean; pages?: boolean }):
    Promise<Tiny> {
    // What its start alone cost (CostScope), never what other work in the process did meanwhile.
    KyrOracle.ready();
    const { value: session, costs } = await CostScope.of(() => {
      const { source, campaign } = SingleModule.source(kyr, options);
      return PlaySession.start(campaign, options.seed ?? 'tiny', source);
    });
    // The earned stage (OR-1245): every surface earned at once, for a rule of the map or the lenses proved here.
    if (options.earned) { Earned.grant(session.campaign); }
    const tiny = new Tiny(Journey.of(session, true));
    tiny.played.unpaged = !options.pages;
    tiny.costs = costs;
    // Beside the reference interpreter, where KYR_ORACLE asks (OR-2561).
    tiny.oracle = KyrOracle.begin(typeof kyr === 'string' ? kyr : kyr.join('\n'), tiny.world);
    return tiny;
  }
  // What it does, a read beyond its horizon said as one (see Horizon).
  private drawn(): { screen: Screen; leaf: Leaf } {
    const { draw } = this;
    if (draw) {
      this.draw = undefined;
      try { this.shown = draw(); } catch (error) { throw this.horizon?.explain(error) ?? error; }
      Unfilled.none(this.shown);
    }
    return this.shown!;
  }
  private within<T>(work: () => Promise<T>): Promise<T> { return this.horizon ? this.horizon.within(work) : work(); }
  // Whoever takes the game itself in hand may change it: the page is drawn first, as it stands.
  get journey(): Journey { this.drawn(); return this.played; }
  get session(): PlaySession { return this.journey.session; }
  // Whether the host's last act came off (its event's result), for the reference's check beside it.
  private get came(): boolean | undefined {
    const result = this.played.campaign.history.at(-1)?.result;
    return result === undefined ? undefined : result === 'success';
  }
  get campaign() { return this.journey.campaign; }
  get world() { return this.played.campaign.world; }
  get glance(): Glance { return this.leaf.glance!; }
  // What the page leads with in gold: the next step of the one aim followed (the owner, 12 November), and nothing else.
  get gold() { return this.glance.acts.filter(a => a.continues || a.aspects.includes('undertaking')); }
  // The page as what is led again is told by it (LedAgain.page).
  get page() { return { campaign: this.campaign, here: this.where()! }; }
  where(who = 'party'): string | undefined { return this.played.at(who); }
  // The aim chosen in the notes (Follow this), by its id in the module, or none.
  follow(aim?: string): this {
    Pursuit.follow(this.played.campaign, aim === undefined ? undefined : `t__${aim}`);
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
    const feedback = ActionFeedbackView.read(c, event, before);
    this.draw = () => {
      const screen = Itineraries.charted(c, ScreenModel.build(c));
      return { screen, leaf: Narrator.shown(c, screen, { event, feedback, said: command, moved }) };
    };
    return this;
  }
  // Commands one after another, as the legs of one journey are (LedPages): the page is the last one's, and nobody was
  // shown those on the way. For a spec that only has to come to where its rule is; one that is about a page on the way
  // performs each.
  async through(...commands: string[]): Promise<this> {
    this.drawn();
    for (const command of commands.slice(0, -1)) { await this.act(command); }
    return this.perform(commands.at(-1)!);
  }
  private async act(command: string) {
    this.oracle?.before(this.world);
    const event = await this.within(() => Played.leg(this.played.session, command));
    this.oracle?.performed(command, this.world, this.came);
    return event;
  }
  // drawn: the screen the journey has just drawn for where the company stands, after its steps (Journey.screen,
  // charted as this is), not drawn again (OR-8706: a tiny world's step had drawn it twice); else drawn afresh, as after
  // an aim followed, which moves neither the world nor the record the journey keeps its screen by.
  look(drawn = false): this {
    const campaign = this.played.campaign;
    this.draw = () => {
      const screen = drawn ? this.played.screen() : Itineraries.charted(campaign, ScreenModel.build(campaign));
      return { screen, leaf: Narrator.shown(campaign, screen) };
    };
    return this;
  }
}
