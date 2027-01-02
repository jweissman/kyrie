import { Creation } from './creation';
import { CreationDefaults } from '../../src/creation/creation-defaults';
import { CreationRules } from '../../src/creation/creation-rules';
import { CreationFlow, type CreationChoice, type CreationStep, type CreationStepId } from '../../src/creation/creation-flow';
import type { Starting } from './engine-starts';
import type { Catalog, Member, Setting } from '../../src/creation/protocol';
import type { Memorial } from '../../src/memorial';
import type { PageHints } from '../../src/creation/opening-pages';
import { CreationReading } from '../../src/creation/creation-reading';
import { CreationReview, type Reviewed } from '../../src/creation/creation-review';
import type { Held } from '../../src/presentation/press';
import { CreationPortrait, type Portrait } from '../../src/creation/creation-portrait';
import { CreationPages, type CreationEdge } from '../../src/creation/creation-pages';
import type { Stage } from '../../src/presentation/stages';
import type { HeroShown } from '../../src/presentation/hero-shown';
import type { Screen } from '../../src/presentation/screen-types';
import { EngineHero } from './engine-hero';
import { WhoYouAre } from '../../src/presentation/who-you-are';
import { Prologue } from '../../src/presentation/prologue';

// Where making a life stands, as the engine holds it for any client: every step as it now is (its question, its
// cards, the four it leads with first, which is chosen), whom the choices have made so far, why they came, and the
// country it is made for. A client shows it and sends back what was chosen; what a choice settles, what follows
// from it and what the next step is are the engine's (see CreationFlow).
// life: the life as made so far, in a few sentences (CreationFlow.life), as setting out tells it.
// at: the step asked now, or setting out ('go'); on: the step a card chosen there goes on to; back: the one before it,
// where there is one (so that a client shows a press at once, before the engine's answer: see ReaderOpening.pressed).
// hints: what every page of the making is drawn over, setting out's too (CreationFlow.hints: the night sky).
// review: what each step took, for setting out to show before the life begins and go back to (OR-1975).
// made: how setting out is taken, the making's long hold, and how that is said (OR-2228: the owner, 28 November,
// evening, "one final celebratory 'ultralong' press for 3-5 seconds or so to finalize our character").
type At = CreationStepId | 'go';
export interface CreationState {
  steps: CreationStep[]; member: Member; origin?: string; country: string; at: At; on: At; back?: At; life: string[];
  hints: PageHints; review: Reviewed[]; made: { press: Held; how: string; taken: string };
  // The ways out of setting out's own page, the review (CreationPages.edges, OR-2411): each step carries its own.
  edges: CreationEdge[];
  // Who sets out should no name be come to, said (WhoYouAre): told on the opening's first page of whoever does.
  unmet?: string;
  // The life made so far, an instrument beside the making; its stages, a rail apart from the menu; and setting out's
  // second act, the steps to change among (CreationPortrait, OR-2256).
  // learn: a caster's row that opens the choice of its first spells, given until then (CreationSpells).
  learn?: { label: string };
  // another: a row that gives the life another of the faces it could have (CreationPortrait.next), where there is one.
  another?: { label: string };
  portrait: Portrait; stages: Stage[]; change: typeof CreationPortrait.change;
  // The life made, as its own page will show it once it has set out (EngineHero, DR-377): at setting out, and at a
  // step that goes on to it, so that the page is whole at the press and never waits on an engine making a start ready.
  // named: the name the making has for it, which the hero's own may be longer than (a family's: Origins.called).
  hero?: HeroShown; named?: string;
}
// The making of a life held by the engine (the owner, 14 November: Kyrie the source of truth for the structure and
// progression of player workflows; the terminal and the page consume the same decisions rather than each making
// them). Begun when a country is drawn for it; asked where it stands; given each choice; and, set out on, the start
// it asks for is the one the page's Begin asks (see EngineHost).
export class EngineCreation {
  private flow?: CreationFlow;
  // The choices a life is made from, read once (80 ms each time: Set out now's click had waited on it, OR-120); the
  // flow only reads it.
  private static catalog?: Catalog;
  private at?: { campaign: string; seed: string; terrain?: string };
  // The country a life is now made for: the flow begins again on it.
  begun(setting: Setting, at: { campaign: string; seed: string; terrain?: string }): Setting {
    this.flow = new CreationFlow(setting, EngineCreation.catalog ??= Creation.catalog());
    // The first reason for having come is chosen to begin with, as the page's own making had it: set out at once, a
    // life comes by its country's first origin, not by none (a drawn country had begun in its town square, unarrived).
    if (setting.origins?.[0]) { this.flow.origin = setting.origins[0].id; }
    this.at = at;
    return setting;
  }
  // The page of the step asked turned to (More…, a creation choice of its own: page), let go when the step changes.
  private turned = { at: '', n: 0 };
  state(): CreationState {
    const flow = this.made();
    return CreationReading.reading(flow, () => this.read(flow));
  }
  private read(flow: CreationFlow): CreationState {
    const turned = this.turned, origin = flow.circumstance();
    // Each step its page and its ways out, so that a client gone on to a step before the engine's answer draws that
    // step's own (ReaderOpening.pressed), never the step it left.
    const learn = flow.learn(), asked = [...flow.steps(), ...flow.spells()];
    const steps = asked.map((s, i) => ({ ...s, page: CreationPages.of(s, s.id === turned.at ? turned.n : 0),
      edges: CreationPages.edges(i > 0, true) }));
    return { steps, edges: CreationPages.edges(steps.length > 0, false),
      // Where the life begins as it stands now (CreationFlow.circumstance, drawn by who the life is), never what a
      // start made ready at an earlier choice left behind: the page and the terminal had told two origins for a life.
      member: structuredClone(flow.member), ...origin ? { origin } : {},
      ...this.nameless(flow) ? { unmet: this.unmet() } : {}, country: this.at!.seed,
      at: flow.current(), on: flow.next(), life: flow.life(), hints: CreationFlow.hints,
      review: flow.review(),
      made: { press: CreationReview.made, how: CreationReview.hows.made, taken: CreationReview.setting },
      portrait: CreationPortrait.of(flow), stages: CreationPortrait.stages(flow), change: CreationPortrait.change,
      ...[flow.current(), flow.next()].includes('go')
        ? { hero: this.hero(flow), named: CreationDefaults.named(flow.member, flow.setting) } : {},
      ...learn ? { learn } : {},
      ...CreationPortrait.faces(flow).length > 1 ? { another: CreationPortrait.another } : {},
      ...flow.beside(-1) ? { back: flow.beside(-1) } : {} };
  }
  details() {
    const flow = this.made(), member = flow.member, catalog = flow.catalog;
    const calling = catalog.callings.find(c => c.id === member.classId);
    const weapons = calling?.weapons ?? [];
    return { weapons: weapons.map(w => ({ ...w })),
      weapon: member.weapon ?? CreationRules.best(weapons, member, catalog)?.id,
      qualities: member.rolled ? { ...member.rolled } : undefined };
  }
  // Who stood across the title before this life (DR-610; the page says so once they have come): of its likenesses that
  // fit it as well, theirs come first a little oftener. From its first choice on, and never of a life drawn whole: Set
  // out now begins the start made ahead for it, which a likeness of another would have made again.
  seen?: readonly string[];
  choose(step: CreationChoice, value: string): CreationState {
    const flow = this.made(), at = flow.current();
    if (this.seen) { flow.seen = this.seen; }
    if (step === 'page') { this.turned = { at, n: this.turned.at === at ? this.turned.n + 1 : 1 }; return this.state(); }
    if (step === 'likeness') { CreationPortrait.next(flow); return this.state(); }
    const shown = CreationPortrait.face(flow)?.id;
    flow.choose(step, value);
    CreationPortrait.keep(flow, step, shown);
    if (flow.current() !== this.turned.at) { this.turned = { at: '', n: 0 }; }
    return this.state();
  }
  // What setting out begins: the country, and the life made, as it stands and as the name page shows it: named (a
  // name left empty is the first drawn), and with the weapon in hand, theirs or the one they strike best with. The
  // engine's set-out had carried no weapon, so a warrior shown "A battleaxe in hand" set out with the calling's
  // longsword, and no start made ready for the page's choices was ever the one set out on (OR-08).
  starting(): Starting {
    const flow = this.made(), at = this.at!, member = structuredClone(flow.member), catalog = flow.catalog;
    // Where the life begins, as the world gives it (see CreationFlow.circumstance).
    const origin = flow.circumstance();
    const calling = catalog.callings.find(c => c.id === member.classId);
    const weapon = !member.weapon && calling ? CreationRules.best(calling.weapons, member, catalog)?.id : undefined;
    // A life keeps the face the page showed, which is drawn by its name and the standing it was born to: the world says
    // neither of it afterwards as the making had it (Origins.called names it by its family).
    const likeness = member.likeness ?? CreationPortrait.faces(flow)[0];
    return { campaign: at.campaign, seed: at.seed,
      // The country it begins in is the life's (Creature.terrain), for a perk offered there.
      party: [{ ...member, name: CreationDefaults.named(member, flow.setting), ...weapon ? { weapon } : {},
        ...likeness ? { likeness } : {}, ...at.terrain ? { terrain: at.terrain } : {} }],
      ...at.terrain ? { terrain: at.terrain } : {}, ...origin ? { origin } : {} };
  }
  private hero(flow: CreationFlow): HeroShown {
    const start = this.starting(), face = CreationPortrait.face(flow);
    const origin = flow.setting.origins?.find(o => o.id === start.origin);
    return EngineHero.of(start, { ...face ? { face } : {}, ...origin ? { origin } : {} });
  }
  // What the country told over the dark while the world was drawn, where it told the stock opening's own first lines
  // (Origins.told, OR-8078): the first place goes on after them (Prologue.dark).
  // The chosen origin's, never the first's (OR-9891): its premise told over the dark first, as the page told it.
  // Its title with them: the opening's own pages are those lines, read until gone on from (Prologue.darkly, OR-10160).
  told(): { title: string; beats: string[] } | undefined {
    const origins = this.flow?.setting.origins ?? [], chosen = this.flow?.circumstance();
    return (origins.find(o => o.id === chosen && o.opening?.dark) ?? origins.find(o => o.opening?.dark))?.opening;
  }
  // Whether the making has not come to a name: set out with now, the life's own is one the player has not been told.
  private nameless(flow: CreationFlow): boolean {
    const ids: string[] = flow.steps().map(x => x.id), at = ids.indexOf(flow.current());
    return !flow.named && at >= 0 && at < ids.indexOf('name');
  }
  // Who sets out where no name was come to, as their opening says it (WhoYouAre).
  unmet(): string {
    const { member, setting, catalog } = this.made(), calling = catalog.callings.find(c => c.id === member.classId);
    return WhoYouAre.line(CreationDefaults.named(member, setting), calling?.name ?? member.classId ?? '');
  }
  // The opening of a life set out with at once, or from creation before its name was come to ("Set out now" on a step),
  // and of no other begun or taken up since (it is known by its name).
  private out: { name: string; line: string } | undefined;
  // Or the lines told over the dark while the world was drawn, held as its pages (Prologue.darkly, OR-10160).
  introduced(opening: ReturnType<typeof Prologue.of>, screen: Screen) {
    return Prologue.introduced(opening ?? Prologue.darkly(screen, this.told()),
      screen.party[0]?.name === this.out?.name ? this.out?.line : undefined);
  }
  // What a set-out begins: the life drawn whole (rolled) or as it stands, coming for the reason an address names
  // (a tester's, ?origin=) where the country holds it, as if chosen; and who died in it before (memorial).
  setting(origin: string | undefined, rolled?: boolean, memorial?: Memorial): Starting {
    const flow = this.made();
    if (origin && flow.setting.origins?.some(o => o.id === origin)) { flow.choose('origin', origin); }
    const unnamed = rolled || this.nameless(flow), starting = rolled ? this.rolled() : this.starting();
    this.out = unnamed ? { name: starting.party[0]!.name!, line: this.unmet() } : undefined;
    return { ...starting, ...memorial ? { memorial } : {} };
  }
  // The life drawn whole from the flow's own defaults, to set out with at once (see CreationFlow.rolled).
  rolled(): Starting { const flow = this.made(); flow.rolled(); delete flow.seen; return this.starting(); }
  private made(): CreationFlow {
    if (!this.flow) { throw new Error('No country has been drawn to make a life for: ask for a world first.'); }
    return this.flow;
  }
}
