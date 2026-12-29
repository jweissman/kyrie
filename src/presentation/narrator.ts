import { ContestedOpening } from '../process';
import { Delta } from 'kyr-lang';
import { Undertakings } from './undertakings';
import { NarratorWords } from './narrator-words';
import { FightSeen } from './fight-seen';
import { Costs } from '../costs'; import { RuleWords } from '../narrative/rule-words';
import type { CampaignView } from '../campaign-view'; import { ConsequencesRead, type CampaignEvent } from '../record';
import type { Observation, Shelter, WorldDelta } from 'kyr-lang';
import { PlaceShelter } from '../place-shelter';
import { WarningWait } from './warning-wait';
import type { Screen, TargetRow } from './screen-types';
import { ActionFeedbackView, type ActionFeedback, type Tally } from './action-feedback';
import { FictionalTime } from '../time';
import { Typography } from './typography';
import { QuietPeople } from './quiet-people'; import { Spent } from './spent';
import { Narration } from './narration';
import { ScreenEconomy } from './screen-economy';
import type { Typed } from './line-moments'; import { ToldConsequences } from './told-consequences'; import { AimMet } from './aim-met';
import { Spoken } from './spoken'; import { Hand } from './hand'; import { Acting } from '../narrative/acting'; import { PlayerView } from './player-view'; import { CampaignReading } from './campaign-reading'; import { SpeechOwed } from './speech-owed'; import type { Owed } from './speech-turns';
import { Prologue, type Opening, type Told as Opened } from './prologue';
import { Strangers } from './strangers'; import { Succession } from './succession'; import { Readings } from './readings'; import { WentBy } from './went-by'; import { RowsNamed } from './rows-named';
import { Compass } from './compass'; import { Noted, type Note } from './noted';
import { Likenesses } from './likenesses'; import { LensSubjects } from './lens-subjects';
import { ToldOnce } from './told-once'; import { FightFates } from './fight-fates'; import { Toasts, type Toast } from './toasts'; import { CompanyRecall } from './company-recall';
import { Glance } from './glance'; import { LedPages } from './led-pages'; import { PlayerRevision } from './player-revision'; import { Grounds } from './grounds'; import { CompanySenses } from './company-senses'; import { Instruments } from './instruments'; import { Introduced } from './introduced'; import { LitPlace } from './lit-place';
import { SceneBudget } from './scene-budget'; import { Voice } from '../narrative/voice';
import { GlanceLines } from './glance-lines';
import { AskedAbout } from './asked-about'; import { HeardAlike } from './heard-alike';
import { PlaceParagraphs } from './place-paragraphs'; import { MadeOut } from './made-out'; import { FeedbackSights } from './feedback-sights';
import { TaughtSigns } from './taught-signs'; import { Words } from './words'; import { Charge } from './charge'; import { ShutWays } from './shut-ways';
import type { Glance as GlanceView } from './glance-types'; import type { Asked } from './travel-question';

// One line of what came of a command: someone's words, the telling of what happened, an event that broke in, a
// change to the place, or a fight's turning point.
// A revelation is a discovery an author marked as deserving the page to itself (`as revelation`: NAR-14); by, who said
// a topic's speech (OR-149).
// What it is besides, where it is a moment, a roll or a part of a view (see LineMoments).
export interface ExchangeLine extends Typed {
  text: string; kind: 'speech' | 'telling' | 'event' | 'change' | 'fight' | 'roll' | 'opening' | 'revelation'; by?: string;
  // An engine update (experience gained, a level, a count got, a note said as noted: ScreenEconomy.updated, by what the
  // line was made as): the log's and the Book's, never said in the flow (the owner, 29 November), kept here for what
  // reads the moment (a level's news).
  // The consequences of the act it tells (ToldConsequences, OR-8131), for the census to hold none untold.
  update?: true; consequences?: import('../record').ActConsequence[];
  // What the line was made from, as the relevance policy names a witness (ConsequencePolicy): the act's own words
  // (act:<id>), a rule's (rule:<id>) or an observation's (observation:<id>), so that a change covered by them is known
  // told by the lines drawn (ToldContract, OR-10066), never by their words.
  source?: string;
  // The thing a line was made from a gain of (FeedbackLine's item).
  item?: string;
  passageOfTime?: true;
  // Harm done, the line made from a damage event (Narration.made), so that hurt on the way in is told first.
  harm?: true;
  // Of a word said as its talk opened: told before the company's word (their greeting; Spoken.greeted). And a question
  // the one spoken with puts, its answers offered under it (RuleWords.askers). And the words of what stops the company
  // where it stands, to be answered first (a warning's: RuleWords.taught).
  before?: true; asks?: true; halts?: true;
}
// notes: in the narration's words, for the terminal; noted: the same by kind, for the page (AR-05).
// aims: the aims it took up, by id with their words (the notes say them too, in the narration's words).
// act: the action told, by its name; struck: someone was hurt by it (a trap's blade on the way in).
// held: a fight that had a page of its own, whose blows and end were told there (the page's host says so); down: who
// of the company a fight left down, for the page after one that is held (FightFates.held).
// owed: what a speaker has yet to say, past their turn's three sentences (SpeechOwed).
export interface Exchange { said?: string; lines: ExchangeLine[]; notes: string[]; noted?: Note[]; owed?: Owed;
  tone: 'act' | 'fight' | 'fail'; aims?: { id: string; text: string; now?: true; begins?: string }[]; act?: string;
  struck?: true; held?: true; down?: string }
// What the page tells, kept apart by what it is for: the present situation (what this place is, and who and what
// is here), what has changed since the company was last here, and what came of the last thing it did.
export interface Leaf {
  heading?: { kind: 'opening' | 'country' | 'chapter'; title: string };
  // gone: of the situation, what was seen on coming here and shows no more, now that seeing it taught what it says (a
  // waymark, once the track is known): told this once by every client, the terminal's arrival included (OR-10560).
  situation: string[]; gone?: string[]; presence: string[]; changed: string[]; exchange?: Exchange; shelter?: Shelter;
  // What the company is sure of, as told (a line its watch beats by a wide margin: OR-4913), for every client to mark
  // wherever it tells it (see Sure).
  sure?: string[];
  // The place at a glance (SceneBudget: three sentences, typed by what each observation is; Mission 21): what the
  // page and the terminal tell of situation and presence, and what they hold for a deliberate look, whole sentences in
  // the place's order. situation and presence above stay whole, for what reads the place entire.
  // stayed: what was told is of something done where the company stands, so nothing of the place is told again over
  // it (its life, its first goal), only held (the owner, 17 November).
  glanced?: { situation: string[]; presence: string[]; held: string[]; unsaid?: string[]; stayed?: true };
  // What the last act came to that no line of the telling said, reported apart from it (see Toasts).
  toasts?: Toast[];
  // The company's instruments of observation, as it may read them now (see Instruments).
  instruments?: import('./instruments').Instrument[];
  // Whether the last command brought the company here from somewhere else, and the way, told as it went.
  moved?: boolean; journey?: string[]; roll?: string;
  // Taken up again from a save: what the company is about, and the last thing it did, and when (see EngineHost).
  recap?: { aim?: string; last?: { said: string; told: string; at: string } };
  // A new game's opening, told apart before the first place where the page asks it to be (see Prologue).
  prologue?: Opened;
  // The place at a glance: what the page leads with, decided here (see Glance).
  // Where the company may set out for from here (TravelQuestion, TB-09): the map's question, asked by a client that
  // draws the map (the page's frame, the terminal), never of an ordinary turn's leaf.
  glance?: GlanceView; travel?: Asked;
}
// One command, as the host keeps it until the next: what happened, what the company saw of it, the words it was
// chosen in, and whether it brought the company somewhere else.
export interface Told { event: CampaignEvent; feedback: ActionFeedback; said?: string; moved: boolean }

// Chooses what to tell. The world says everything that is true at a place; the narrator says what this place is, what
// stands out, what has changed, and what came of the last thing done, and leaves out what would only repeat: the
// passing life of a place is told the first time, the sky when the company comes under it or it changes, and the
// sky not at all beneath a roof or underground.
export class Narrator {
  // The composer's naming of a place for a kit's word (see KitWord.requests): it teaches, and says nothing.
  static readonly naming = /Name__named(@|$)/;
  // opening: what an opening told before the first place (see Prologue), which the place leaves out.
  // A reading of the player's revision (OR-2060): told once for each screen of it and each command told from (Told),
  // under the grounds' mode it is told in (a diagnostic's: Grounds.mode),
  // and read by every client that tells that screen from that command as the one leaf, never changed by a reader (the
  // page's host heads a copy). An opening is told once, as it is asked.
  static leaf(...a: Parameters<typeof Narrator.leafed>): Leaf {
    const [campaign, screen, told, opening] = a;
    return opening ? this.told(...a) : PlayerRevision.of(campaign).keyed('leaf', [Grounds.of(campaign), screen, told],
      () => this.told(...a));
  }
  // The page the player is shown, by the client that draws it: its leaf, and what it leads with remembered against the
  // next command. Whatever else asks a leaf only reads it (a card, the map, the page read ahead; LedPages). So does a
  // fight's page, drawn while the act that began it is still under way: it leads with none of the place's rows, and had
  // stood in place of the page the act was chosen from. A thing knocked down in a choir, and a fight come of it,
  // "Nothing at the choir bears on your aim now" was said from the next room on, with more of the halls to see
  // (OR-13441).
  static shown(...a: Parameters<typeof Narrator.leafed>): Leaf {
    const leaf = this.leaf(...a);
    return a[0].fighting ? leaf : LedPages.shown(leaf);
  }
  private static told(...a: Parameters<typeof Narrator.leafed>): Leaf {
    return Costs.time('leaf', () => a[0].within(() => Narrator.leafed(...a)));
  }
  private static leafed(campaign: CampaignView, screen: Screen, told?: Told, opening?: Opening): Leaf {
    const { defs, shelter, known, kept, exchange } = this.came(campaign, screen, told, opening);
    // What has changed since the company was last here is told under that, not twice.
    const changed = known && told?.moved ? screen.fresh : [];
    const quiet = this.quiet(campaign, screen, told),
      who = told?.feedback.lit ? this.presence(screen, undefined, quiet).roll : undefined;
    const echoed = new Set(LitPlace.told(GlanceLines.lighting(campaign, screen, told, who), exchange).map(l => l.text));
    // Nor is what it told again by another name, now that what it taught names it (a doorway seen from a tower, known
    // then for the ruin it is).
    const toldAs = new Set((told?.event.perceptions ?? [])
      .filter(p => echoed.has(Narration.sentence(FictionalTime.prose(p.text)))).map(p => p.id));
    const all = this.order(GlanceLines.heard(kept, defs, !!screen.dark)
      .filter(l => !changed.includes(FictionalTime.prose(l.text))
      && !echoed.has(Narration.sentence(l.text)) && !toldAs.has(l.id)), defs);
    const lines = HeardAlike.joined(known && told?.moved ? this.recalled(campaign, all, defs) ?? all : all, defs);
    const credited = lines.map(l => ({ ...l, text: this.noticed(campaign, Narrator.def(defs, l.id), l.text) }));
    // What the company is sure of (OR-4913) stands alone, and the leaf names it for every client to mark.
    const certain = new Set(screen.observed.filter(o => o.sure).map(o => o.id)), sure = credited
      .filter(l => certain.has(l.id)).map(l => FictionalTime.prose(l.text));
    const paragraphs = PlaceParagraphs.of(credited, defs, certain,
      MadeOut.traps(CompanySenses.traps(campaign), defs, told && campaign.changed(told.event)));
    const situation = paragraphs.map(p => p.text);
    // What a thing looks like is not told again with it when the place has just said it (a wonder, told as the place).
    const placed = situation.join(' ');
    // What was seen on coming here and is gone by the time the page is drawn (a word chalked on a gate, whose seeing
    // taught what it says) is told with the place, this once (the Banns at Hessel's friction 4, HSL-04).
    // Not one still here and only named anew by what it taught (the bell gone from its frame, the hobs' hold first "a
    // toll-house by the water", then Seolforfyrd: the landing had told it twice, under each name: Mission 20).
    // Nor what only carries a place's name along with the word just told of it (KitWord's naming, whose own words were
    // "Hereabouts the place has a name, and whoever speaks of it uses it", on every page it taught: both cold players).
    const renamed = new Set((told?.event.perceptions ?? []).filter(p => screen.observed.some(o => o.id === p.id)
      || Narrator.naming.test(p.id)).map(p => FictionalTime.prose(p.text)));
    const gone = told?.moved ? FeedbackSights.gone(told.feedback, t => !placed.includes(t)
      && !screen.observed.some(o => FictionalTime.prose(o.text) === t) && !renamed.has(t)) : [];
    const familiar = this.familiar(campaign, screen, known && !!told?.moved);
    const seen = this.presence(screen, this.fought(campaign, told), quiet), presence = seen.lines
      .filter(p => !echoed.has(Narration.sentence(p)) && !placed.includes(p) && !familiar.has(p));
    // How long a warning will wait follows what was told, the warning first (play 9 read the wait before the warning).
    const wait = screen.warned && exchange ? WarningWait.said(screen.warned, screen) : undefined;
    if (wait) { exchange!.lines = WarningWait.told(screen, exchange!.lines); }
    if (wait && presence.includes(wait)) { presence.splice(presence.indexOf(wait), 1); }
    // What has changed is told once: not again when the exchange told it, nor when it is who is here and doing what,
    // nor when it is told with the place as seen on coming and gone since (a sign whose seeing taught what it says).
    const fresh = changed.filter(c => !echoed.has(Narration.sentence(c)) && !presence.includes(c)
      && !gone.some(g => g.includes(c)));
    const journey = (told?.event.voiced ?? []).filter(v => v.kind.startsWith('journey')).map(v => Typography.curl(v.text));
    const chapter = told && Undertakings.chapter(campaign, told.event.perceptions);
    // At a glance, three sentences (Mission 21): typed by what each observation is; what came of coming here counts;
    // at the opening only the company's charge, the rest of the place held (see Charge).
    const arrival = told?.moved ? SceneBudget.arriving(told.event, exchange?.lines ?? [], exchange?.noted) : [];
    const first = Charge.first({ campaign, told, screen }, credited, presence, l => PlaceParagraphs.of(l, defs)),
      budget = first?.budget ?? SceneBudget.typed(AskedAbout.marked(campaign, paragraphs), presence, gone, arrival);
    // Something done where the company stands is told alone: the place, said when the company came, is not said again
    // over it, only held for a deliberate look (the owner, 17 November: "we shouldn't redescribe something we've
    // already said"; the telling had grown by the place's three sentences at every act and scrolled). The terminal
    // has told an act so since TB-05.
    const glanced = Charge.held(SceneBudget.glanced(budget, !!told && !told.moved && !!exchange
      && (exchange.lines.length > 0 || exchange.notes.length > 0)), first);
    const leaf = this.set({ ...chapter ? { heading: { kind: 'chapter' as const, title: chapter.title } } : {},
      situation: [...situation, ...gone], ...gone.length ? { gone } : {}, presence, glanced,
      changed: HeardAlike.texts(fresh, screen.observed, defs),
      ...sure.length ? { sure } : {}, ...exchange ? { exchange } : {}, ...shelter ? { shelter } : {},
      ...told?.moved ? { moved: true } : {}, ...journey.length ? { journey } : {},
      ...seen.roll && presence.includes(seen.roll) ? { roll: seen.roll } : {},
    });
    // And, as an aim followed is seen through, what pulls next (see Succession, PL-06).
    const spent = told?.moved ? SceneBudget.came(arrival, gone, glanced.unsaid) : undefined;
    const glance = Costs.time('glance', () => Glance.of(campaign, screen, told, { kept,
      known, changed: fresh, gone, ...spent === undefined ? {} : { spent }, opened: !!opening,
      ...opening ? { apart: this.apart(screen, opening) } : {} }));
    const whole = { ...ToldOnce.changed(Introduced.warned(RowsNamed.with(glance, screen), leaf, screen), leaf),
      ...Succession.next(campaign, screen, told), ...Compass.of(campaign, screen, glance) };
    return LedPages.with({ ...Introduced.said(leaf, whole, screen), ...Toasts.on(campaign, told?.event, leaf),
      instruments: Instruments.of(campaign, screen),
      glance: Likenesses.with(LensSubjects.with(campaign, screen, whole), screen) }, LedPages.of(glance));
  }
  // What came of a command and what the place come to says, as the leaf's telling begins: read by the leaf, and by a
  // journey's leg passed, told by what came of it alone (see passed).
  private static came(campaign: CampaignView, screen: Pick<Screen, 'place' | 'observed'>, told?: Told, opening?: Opening) {
    const defs = this.defs(campaign), shelter = PlaceShelter.of(campaign, screen.place.id);
    const delta = told && campaign.changed(told.event), turned = this.skyTurned(delta);
    const past = CompanyRecall.past(campaign, !!told?.moved), seenBefore = new Set(past.map(p => p.id));
    const known = [...seenBefore].some(id => Narrator.def(defs, id)?.place === screen.place.id);
    // The sky is told when the company comes out under it (from indoors, or at the start), or when it turns; walking on
    // from one place to the next under the same sky, it is not told again.
    const under = !told || (told.moved && this.cameOut(campaign, told.event));
    // Why a way is shut is told the first time it is seen shut; after, the way says it (A Winter in Carth's friction
    // 12: the gaol's hours were told each time the company came into the Close).
    // A thing come to as a rule there changes it is told after the rule's words, as what came of them, not with the
    // place or with what is here before them: the Lull's chair was told ravelled before the Watching that ravelled it
    // (its friction 11, LUL-08).
    const altered = told?.moved ? screen.observed.filter(o => this.altered(this.def(defs, o.id), delta)) : [];
    const dealt = told?.moved ? GlanceLines.dealt(campaign) : undefined;
    const kept = this.unsaid(screen.observed.filter(o => this.tells(this.def(defs, o.id), { shelter, known,
      arrived: under, turned, here: screen.place.id, seen: seenBefore.has(o.id) })
      && !(seenBefore.has(o.id) && ShutWays.once(o.id, this.def(defs, o.id))) && !altered.includes(o)
      && !dealt?.has(this.def(defs, o.id)?.about ?? '')), opening);
    const exchange = told && this.exchange(campaign, told, screen.place.id);
    // What the last command did to the place (a trap sprung, a wonder gone quiet) is told as what happened, not again
    // in the place's telling under it. What looking closely, prodding or listening found is the answer to it, and told
    // as that; anything else newly seen in a place come to is told with the place.
    const probing = told && ActionFeedbackView.probes.includes(campaign.operator(told.event.action)?.schema ?? '');
    // Staying, the place is only recalled (its first sentence), so what the command made seen in it (the Mower come up
    // onto the crest, a room a torch shows) is told as what happened.
    if (exchange && !probing && told.moved) { exchange.lines = exchange.lines.filter(l => l.kind !== 'change'
      || !kept.some(k => Narration.sentence(k.text) === l.text)); }
    exchange?.lines.push(...altered.map(o => ({ text: Narration.sentence(FictionalTime.prose(o.text)), kind: 'change' as const })));
    if (exchange) { TaughtSigns.tell(exchange.lines, TaughtSigns.of(campaign, screen, told, defs)); }
    return { defs, shelter, known, kept, exchange };
  }
  // A journey's leg passed, as the page tells it under the leg (Frame.travel's legs' lines): what came of it there, as
  // the leaf's exchange says it, read without the place's screen (see LegTold, which says when a screen is wanted).
  static passed(campaign: CampaignView, screen: Pick<Screen, 'place' | 'observed'>, told: Told): string[] {
    return (this.came(campaign, screen, told).exchange?.lines ?? []).map(l => Typography.curl(l.text));
  }
  // Whether what is seen is a thing's state that the command itself set.
  private static altered(def: Observation | undefined, delta?: WorldDelta): boolean {
    const when = def?.when;
    return when?.kind === 'call' && when.name === 'state' && !!delta && Delta.has(delta, '+', 'state', when.args);
  }
  // What an opening told, in the words the place would say it in, and whether it met someone on the road.
  private static apart(screen: Pick<Screen, 'observed'>, opening: Opening): { texts: Set<string>; met: boolean } {
    const told = screen.observed.filter(o => opening.apart.has(o.id));
    return { texts: new Set(told.map(o => Typography.curl(FictionalTime.prose(o.text)))),
      met: opening.apart.has(Prologue.meetingId) };
  }
  // What an opening told just before is left out of the place (see Prologue).
  private static unsaid<T extends { id: string }>(lines: T[], opening?: Opening): T[] {
    return opening ? lines.filter(l => !opening.apart.has(l.id)) : lines;
  }
  // A place come back to, where everything it says that lasts was told before, is recalled by its first sentence,
  // with its sky and passing life as they are now, and what has changed since told under it (What Tessary Owes' W2
  // and Low Water's 10: every return told as if for the first time). Anything else in it not told before, and it is
  // told in full.
  private static recalled<T extends { id: string; text: string }>(campaign: CampaignView, lines: T[],
    defs: Map<string, Observation>): T[] | undefined {
    const before = new Set(CompanyRecall.past(campaign, true).map(p => p.text));
    const lasting = lines.filter(l => !this.passing(Narrator.def(defs, l.id)));
    if (!lasting.length || lasting.some(l => !before.has(l.text))) { return undefined; }
    const times = CompanyRecall.of(campaign).seenOnArrival(lasting[0]!.id);
    return [{ ...lasting[0]!, text: GlanceLines.recalled(FictionalTime.prose(lasting[0]!.text), times) },
      ...lines.filter(l => this.passing(Narrator.def(defs, l.id)))];
  }
  private static passing(def?: Observation): boolean { return ['weather', 'ambience'].includes(def?.aspect ?? 'fixture'); }
  // A place is told first, then what stands out in it, then what is to be read in it, and last the sky over it and
  // the passing life of it; lines of one kind keep the order they were written in.
  static readonly ranks: Record<string, number> = { fixture: 0, feature: 1, sign: 2, revelation: 2, weather: 3,
    ambience: 4 };
  private static order<T extends { id: string }>(lines: T[], defs: Map<string, Observation>): T[] {
    return lines.map((l, i) => ({ l, i, r: this.ranks[Narrator.def(defs, l.id)?.aspect ?? 'fixture'] ?? 1 }))
      .sort((a, b) => a.r - b.r || a.i - b.i).map(x => x.l);
  }
  // Every line as a book would set it.
  private static set(leaf: Leaf): Leaf {
    const e = leaf.exchange;
    return { ...leaf, situation: this.curled(leaf.situation), ...leaf.gone ? { gone: this.curled(leaf.gone) } : {},
      ...leaf.glanced ? { glanced: { situation: this.curled(leaf.glanced.situation),
        presence: this.curled(leaf.glanced.presence), held: this.curled(leaf.glanced.held),
        ...leaf.glanced.unsaid ? { unsaid: this.curled(leaf.glanced.unsaid) } : {},
        ...leaf.glanced.stayed ? { stayed: true as const } : {} } } : {},
      presence: this.curled(leaf.presence), changed: this.curled(leaf.changed),
      ...leaf.sure ? { sure: this.curled(leaf.sure) } : {},
      ...e ? { exchange: { ...e, lines: e.lines.map(l => ({ ...l, text: Typography.linked(l.text) })),
        ...e.said ? { said: Typography.curl(e.said) } : {} } } : {} };
  }
  private static curled(lines: readonly string[]): string[] { return lines.map(t => Typography.curl(t)); }
  // An observation's definition, by its id; one near a variable is told by its own (id@entity).
  private static def(defs: Map<string, Observation>, id: string): Observation | undefined { return defs.get(id.split('@')[0]!); }
  private static defs(campaign: CampaignView): Map<string, Observation> { return CompanySenses.observations(campaign); }
  // What the place's description holds now. Lines about someone or something here are told with them; an event is
  // told as part of what happened; ambience (the place's passing life) the first time each line of it is seen: in a
  // place not known yet, or a line come to hold in a place known (GR-26: the second stage of what is afoot in a town,
  // holding on its green on day 3, had gone untold because the green was known, where the same line as a sign was
  // told); the sky only in the open, and only on arriving or when it turns.
  private static tells(def: Observation | undefined,
    at: { shelter?: Shelter; known: boolean; seen: boolean; arrived: boolean; turned: boolean; here: string }):
    boolean {
    if (!def) { return true; }
    if (def.anchor === 'near' || def.aspect === 'event') { return false; }
    if (def.aspect === 'ambience') { return !at.known || !at.seen; }
    if (def.aspect === 'weather') {
      return at.shelter !== 'underground' && at.shelter !== 'elsewhere' && (at.arrived || at.turned);
    }
    return true;
  }
  // What only someone who brings a capability would notice (tracks, a word in the old script) is credited to the
  // companion who noticed it (a fellow traveller, a recruit of an adventure's, a hireling: see companion in
  // data/rules/care.kyr); what the one who plays notices is simply told. Only one in the company: a traveller of the
  // country before joining is not (the follow-up review was told "Immeral sees it first" of someone it had never met).
  private static noticed(campaign: CampaignView, def: Observation | undefined, text: string): string {
    const by = def?.by && CompanySenses.noticer(campaign, def.by);
    const name = by && campaign.module.entities.find(e => e.id === by)?.name;
    return name ? `${name} sees it first. ${text}` : text;
  }
  // What grows along the way is told where it is first met, not at every riverbank after: the follow-up review read
  // the same willows and meadowsweet again and again. It is still there to be gathered.
  // Nor, come back to a place, what a thing in it says of itself that was told before, unchanged (OR-5444: the king's
  // door "stands open" at every return to the antechamber): a thing changed says so anew, and a look tells it whole.
  // Said on a return once, as what changed, it is not said on the next (CompanyRecall.cameTo, as GlanceLines.left).
  private static familiar(campaign: CampaignView, screen: Screen, back = false): Set<string> {
    const grows = CompanySenses.growing(campaign, screen.things.map(t => t.id)), r = CompanyRecall.of(campaign);
    return new Set(screen.things.flatMap(t => (t.says ?? []).filter(text => grows.has(t.id) ? r.told(text)
      : back && !['person', 'creature'].includes(t.kind) && r.cameTo(screen.place.id, text))));
  }
  // Whether the company has just come out from under a roof (or the ground): where it was before the command.
  private static cameOut(campaign: CampaignView, event: CampaignEvent): boolean {
    const player = campaign.playerActor, left = Delta.facts(campaign.changed(event), 'at', '-')
      .find(a => a.length >= 2 && a[0] === player)?.slice(1).join(', ');
    return !left || PlaceShelter.of(campaign, left) !== 'outdoors';
  }
  private static skyTurned(delta?: WorldDelta): boolean {
    return !!delta && Delta.named(delta, 'state').some(s => s.args.length >= 2
      && s.args[0]!.endsWith('sky'));
  }
  // Who and what is here: as they can be seen now, or simply who they are.
  // Whoever fell in the fight just told: told dead by it, not again as lying dead above its telling ("The rats lie
  // dead." before "Wynn hits the first rat": M21's PL-04; the owner, 11 November, the rats' end said three ways).
  private static fought(campaign: CampaignView, told?: Told): Set<string> {
    const fell = new Set((told?.event.combat ?? []).filter(e => e.type === 'death').map(e => 'actor' in e ? e.actor : ''));
    if (!fell.size) { return new Set(); }
    return new Set(campaign.live.filter(a => a.members.some(m => fell.has(m))).map(a => a.id));
  }
  // Whom no row of the place reaches, and what has passed between them and the company.
  private static quiet(campaign: CampaignView, screen: Screen, told?: Told): QuietPeople {
    const mute = QuietPeople.of(screen, Spent.here(campaign, screen.elapsed));
    return new QuietPeople(mute, CompanySenses.spokenWith(campaign, mute),
      new Set([...CompanySenses.speakers(campaign, told?.event), ...QuietPeople.shown(screen, told?.event)]));
  }
  // The roll of who is here is said apart (roll), for a page that shows them by their likenesses instead: the page
  // had known it by its words ("… is here.", "Here are …": AR-05). quiet: whom no row of the place reaches, told of
  // after the rest in words that promise no talk (QuietPeople).
  private static presence(screen: Screen, fought = new Set<string>(), quiet = QuietPeople.none):
    { lines: string[]; roll?: string } {
    const lines: string[] = [], named: { id: string; who: string; short: string; many: boolean; held: boolean }[] = [];
    for (const t of [...screen.people.filter(p => !p.companion && !(p.state && fought.has(p.id))), ...screen.things]) {
      // Their own line said, someone is still said to be here unless it names them (the Grand Tour's X02: a line near
      // them, of what they keep, had left them unsaid).
      const own = t.says?.length ? t.says : undefined, name = this.short(t.name).toLowerCase();
      if (own) { lines.push(...own); }
      if (own && (!['person', 'creature'].includes(t.kind) || own.some(l => l.toLowerCase().includes(name)))) { continue; }
      if (t.state) {
        // A device is broken, not dead ("A dark vessel lies dead" of a warding thing: register M19-238).
        const dead = 'device' in t && t.device ? 'broken' : 'dead';
        const lie = t.many ? (t.state === 'dead' ? `lie ${dead}` : 'are down') : t.state === 'dead' ? `lies ${dead}` : 'is down';
        lines.push(`${this.upper(this.short(t.name))} ${lie}.`); continue;
      }
      // Whoever and whatever is here is said to be (the goblins, the bats), unless it has its own telling.
      if (t.kind === 'person' || t.kind === 'creature') {
        named.push({ id: t.id, who: this.who(t), short: this.short(t.name), many: !!t.many, held: !!t.held });
      }
    }
    // What lies in something open here is told with it ("In the chest on the ledge: a stolen chalice."): a chest
    // picked had said only that it stood open, and what was in it was under Every way (M21's PL-22). On a shelf, not
    // in it (OR-8203: "In the shelf over the bed: a battleaxe").
    const held = new Map<string, string[]>(), on = new Set<string>();
    for (const t of screen.things.filter(x => x.within && !x.says?.length)) {
      held.set(t.within!, [...held.get(t.within!) ?? [], t.name]); if (t.on) { on.add(t.within!); }
    }
    for (const [box, names] of held) {
      const what = names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
      lines.push(`${on.has(box) ? 'On' : 'In'} ${box.replace(/^an? /, 'the ')}: ${what}.`);
    }
    // In the dark they are heard, not seen: by what they are, close by.
    if (screen.dark) { return { lines: Strangers.heard(screen.people).map(who => `In the dark you can hear ${who} close by.`) }; }
    const roll = [this.roll(named.filter(n => !quiet.has(n.id))), quiet.said(named, screen)].filter(Boolean).join(' ');
    if (roll) { lines.push(roll); }
    // How long whoever warns the company off will wait (the Banns at Hessel's friction 23: the rest of a watch, and
    // nothing on the page said so).
    if (screen.warned) { lines.push(WarningWait.said(screen.warned, screen)); }
    // Two of a kind doing the same (two goats at one hedge) are told once.
    return { lines: lines.filter((l, i) => lines.indexOf(l) === i), ...roll ? { roll } : {} };
  }
  static readonly bare = new RegExp(`^(${['the', 'a', 'an', 'his', 'her', 'their', 'your', 'my', 'our', 'who', 'whose',
    'of', 'in', 'at', 'on', 'from', 'with', 'by', 'under', 'out', 'off', 'back', 'home', 'newly', 'lately', 'come', 'gone',
    'sent', 'born', 'what', 'hired for', 'late of', 'last of', 'eldest of', 'one of'].join('|')}) `, 'i');
  // Nor how old they are ("Rowan, nine years old, to be bumped", never "a nine years old": OR-12293).
  private static readonly aged = /^[\w-]+ years old\b/i;
  // "Eamon, innkeeper" is "Eamon, the innkeeper"; "Cyril, pilgrim" is "Cyril, a pilgrim".
  // Who is here, each in a short sentence of their own: three said with what they are, any more by name alone (DN-06,
  // the owner: "Here are A, the reeve …; B, an apprentice …; and C …" was one sentence of five semicolons).
  static readonly rolled = 3;
  private static roll(named: { who: string; short: string; many: boolean }[]): string | undefined {
    const said = named.slice(0, this.rolled).map(n => this.here(n.who, n.many));
    const rest = named.slice(this.rolled);
    // Whoever is called by what they are is said apart from those called by name, for one after a name is read as what
    // that one is: "So are Hesper Lowe, the surveyor's son, Ffion Wyn …" were three, on a life's first page (OR-12918).
    const what = rest.length > 2 ? rest.filter(n => Words.bare(n.short) !== n.short) : [];
    const apart = what.length < rest.length ? what : [], who = rest.filter(n => !apart.includes(n));
    if (who.length) { said.push(`So ${this.are(who)} ${Words.listed(who.map(n => n.short))}.`); }
    if (apart.length) { said.push(`${this.upper(Words.listed(apart.map(n => n.short)))} ${this.are(apart)} here too.`); }
    return said.length ? said.join(' ') : undefined;
  }
  private static are(of: { many: boolean }[]): string { return of.length > 1 || of[0]!.many ? 'are' : 'is'; }
  private static here(who: string, many: boolean): string {
    return `${this.upper(who)}${who.includes(', ') ? ',' : ''} ${many ? 'are' : 'is'} here.`;
  }
  static who(t: Pick<TargetRow, 'name' | 'many'>): string {
    const [name, ...rest] = t.name.split(', '), role = rest.join(', ');
    if (!role) { return name!; }
    // A role that names them again is said as it is ("Lady Wenlock, a Lady Wenlock": Hessel friction 10).
    if (role.toLowerCase().includes(name!.toLowerCase())) { return role; }
    // One known by what they are says it once ("the wagoner, a wagoner hauling meal into Oakhythe": the lead's play).
    const what = name!.match(/^(?:the|a|an) (.+)$/i)?.[1]?.toLowerCase();
    if (what && role.toLowerCase().includes(what)) { return name!; }
    // A role that already says who they are ("the smith", "who speaks for Harrehes", "Master Harker's clerk") takes no
    // article ("a Master Harker's clerk": Liberty of the Ice friction 11). Nor does one of many ("hounds of knitted
    // bone"), nor one that begins where they are from or what they are in ("an of the Old Shift": the Lull's 6).
    if (this.bare.test(role) || this.aged.test(role) || this.owned.test(role) || t.many) {
      return `${name}, ${role}`;
    }
    return `${name}, ${this.offices.test(role) ? 'the' : /^[aeiou]/i.test(role) ? 'an' : 'a'} ${role}`;
  }
  private static readonly owned = /^(?:[A-Z][\w-]*\s)*[A-Z][\w-]*['’]s\b/;
  private static readonly offices =
    /^(innkeeper|priest|priestess|merchant|reeve|toll-reeve|smith|miller|headman|abbot|prior)\b/i;
  private static short(name: string): string { return name.split(', ')[0]!; }
  private static upper(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
  // What came of the command. Something learned by asking is said in the words of whoever told it, where they told
  // it: the journal keeps it, but the page does not send the player there to find out what was said.
  private static exchange(campaign: CampaignView, told: Told, here: string): Exchange {
    const { event } = told, action = campaign.operator(event.action), feedback = Spoken.kept(campaign, action, told);
    const informant = action?.schema === 'ask' ? action.bindings?.informant : undefined;
    const speaker = informant ? this.nameOf(campaign, informant) : undefined;
    const spoken = speaker ? feedback.discoveries.map(d => Spoken.speech(d, speaker)) : [];
    const fight = event.combat.some(e => e.type === 'end'), consequent = ToldConsequences.lines(campaign, event);
    // What the voice tables told of it (someone joining, a dog patted) stands for the bare result of the command.
    // How a skilled act went (feat) is told before what it came to: the lock picked, then the padlock open (BP-06).
    const [feat = [], voiced = []] = [true, false].map(f => (event.voiced ?? []).filter(v => !Voice.apart(v.kind)
      && (v.kind === 'feat') === f).map(v => Spoken.voiced(campaign, v)));
    // So does what was learned, when the scene shows it: the dog's muddy coat, not the note of it.
    const { fromFacts: facts } = feedback, bare = voiced.length && facts && !facts.warning
      && facts.ids.length === feedback.discoveries.length;
    // The act's own words, with the things they name as its author wrote them (names: a thing got said already).
    const own = this.unstopped(event, feedback), names = action ? ConsequencesRead.named(action, event) : [];
    const telling = spoken.length || bare || !own ? [] : [{ text: own, ...Spoken.reply(campaign, action, event, own),
      ...feedback.fallback === 'wait' ? { passageOfTime: true as const } : {},
      ...names.length ? { names } : {}, source: `act:${event.action.split('(')[0]!}` }];
    // How a fight ended is told after the blows that ended it: What Tessary Owes' cold playtest read "Your company is
    // defeated" before "Bettany Slake hits Ivo" (W23).
    // Its lines are the fight's, as the fight's end event says, for the page to know them by (the owner, 11 November:
    // a fight's completion from the game's state, not its sentence).
    const result = feedback.ended || (told.moved && feedback.fallback === 'arrival') ? [] : telling;
    const outcome = FightFates.concluded(telling, feedback);
    // A chapter opened is told first of all, in its own paragraph, under its title (see Chapters and leaf).
    const chapter = Undertakings.chapter(campaign, event.perceptions);
    // A question someone puts as they are greeted is told after the greeting, as they would say it (RuleWords.askers),
    // and what came to the purse with the world's words is a change, said whatever the room (OR-696).
    // And what the talk's opening told, where this was said as it opened (Spoken.greeted).
    const [put, events] = RuleWords.parted(campaign.module, feedback.events, { besides: chapter?.text,
      paid: feedback.paid, by: telling.length ? '' : event.speaker }), { before = [], asks = [] } = feedback.greeted ?? {};
    // A thing changed is told by what came of it (the water going down) before how it is now (the well dry); a wait,
    // by how the place has become (night on the crest) before what broke it off (the Mower come up onto it).
    const changing = /^change_thing/.test(action?.schema ?? ''), waiting = /^wait/.test(action?.schema ?? '');
    const { seen, news, result: done } = Readings.last(campaign, told, { changing, here }, result);
    // A chapter opens the telling, of a walk or a wait; one come to by an act that passed the time follows the act (the
    // Grand Tour's "Sennet wakes to the winch-gang's horn" was told before the night's bed and supper: GTR-X05).
    const opened = chapter ? [{ text: chapter.text, kind: 'opening' as const }] : [], first = told.moved || waiting;
    // Whoever is asked to come along answers before the world goes on (Hamo had told his fortune between the asking and
    // Averne's answer: OR-12916), but for a warning, which the answer is given in the face of.
    const answer = action?.schema === 'recruit' && !events.some(e => e.halts) ? voiced : [], rolled = Spoken.rolled(event.speaker, fight, feedback);
    const lines: ExchangeLine[] = [...before,
      ...first ? opened : [], ...(feedback.way ?? []).map(({ kept, ...l }) => ({ ...l, kind: kept ? 'change' as const : 'event' as const })),
      ...waiting ? seen.filter(l => l.text !== feedback.result) : [], ...feat, ...changing ? events : [],
      ...rolled, ...done, ...first ? [] : opened, ...spoken.map(text => ({ text, kind: 'speech' as const, by: speaker! })),
      ...answer, ...changing || fight ? [] : events, ...answer.length ? [] : voiced, ...put, ...asks,
      ...feedback.immediate.filter(l => !rolled.some(r => r.text === l.text) && !consequent.some(c => c.folds.includes(l.item ?? ''))).map(l => ({ ...l, text: l.witnessed ?? l.text, kind: feedback.lapsed?.includes(l.text)
        ? 'event' as const : fight ? 'fight' as const : l.rolled ? 'roll' as const : 'event' as const })),
      ...outcome, ...consequent,
      // What a fight set off is told after the blows that set it off: the Banns at Hessel read a man on his knees
      // saying "You'll live" before the blow that felled the footpad (its friction 3).
      ...fight && !changing ? events : [], ...waiting ? [] : seen, ...news,
      // Weariness come on is told after the rest, not in the middle of a scene; and the map earned (LastingTold).
      ...ToldConsequences.lasting(campaign, event), ...AimMet.lines(feedback),
    ];
    const unique = Narration.once(ToldConsequences.witnessed(event, WentBy.told({ campaign }, told, lines)));
    // What was learned is noted, unless it has just been said.
    const said = new Set(unique.map(l => l.text));
    // Nor what a new aim says again ("You know now: Clear the rats out of the cellar" over the aim to).
    const aimed = [...feedback.aims ?? [], ...feedback.offered ?? [], ...feedback.amended ?? []];
    // Each note by its kind, for the page that sets each apart (AR-05: it had known them by their words).
    const noted = Noted.of({ ...feedback, resources: feedback.resources.map(r => this.resource(r)),
      learned: (spoken.length ? [] : feedback.discoveries.filter(d => !NarratorWords.heard(d, said, aimed)))
        .map(d => NarratorWords.gist(d)),
      borne: (feedback.borne ?? []).map(b => `${NarratorWords.gist(b.text)}${b.from ? ` (${b.from})` : ''}`) });
    // A fight that fell on the company is not an activity it began (its action is the attack it was drawn into: "You
    // begin to attack the wheel-keeper" was told of a company that walked into the wheel-room and fled).
    const operator = campaign.operator(event.action), act = operator?.schema;
    const begun = event.cut && !event.prelude && operator?.name;
    const revealed = this.revealed(campaign, event);
    // Condensed only where the one who plays had a turn in it, and so saw it blow by blow: paralysed by the first blow
    // of the keeper of the vault, Wenna never moved, and was told only the last of four rounds (cold play 6, CL-51).
    const tidied = Narration.tidied(unique, fight && FightSeen.acted(campaign, event));
    const turned = Readings.revealing(tidied.map(l => Narration.said(l)), revealed, NarratorWords.plain,
      ContestedOpening.holds(campaign));
    // Each speech its own paragraph, a speaker's turn three sentences, the rest owed (OR-2103: SpeechOwed).
    const { lines: out, owed } = this.spoken(campaign, turned, { ...event, informant, fight });
    return { ...told.said ? { said: begun ? Narrator.begun(begun) : this.saying(campaign, event, told.said) } : {},
      lines: out, ...owed ? { owed } : {}, notes: noted.map(n => Noted.said(n)), ...noted.length ? { noted } : {},
      ...act ? { act } : {},
      tone: fight ? 'fight' : event.result === 'failure' ? 'fail' : 'act', ...feedback.taken?.length
        ? { aims: feedback.taken } : {}, ...feedback.fates?.after ? { down: feedback.fates.after } : {},
      ...Narration.placeFirst(true, out) ? {} : { struck: true } };
  }
  // The act as the page says it was done, by the words of the row it was chosen by: whoever did it for one who lies
  // senseless is named (OR-12803); done to the one who plays, to them ("Aelric binds your wounds.").
  private static saying(campaign: CampaignView, event: CampaignEvent, words: string): string {
    const action = campaign.operator(event.action), by = Acting.did(campaign, event);
    const who = by && action ? CampaignReading.player(campaign) : undefined;
    return Hand.told(action, (who && PlayerView.yours(campaign, action!, who)) ?? Spoken.said(action, words), by);
  }
  // What stopped an activity is told among what happened, in its place, not first as the result as well: the wait's
  // last rule had been told before the rules written before it (A Winter in Carth's 3: the morning before the night
  // it ended, the company's tally before Carth's account). Nor as the last words of the result, after what was done:
  // the bone hall's wall levered out had told "The corpse-lights stand their ground and watch you. They will not wait
  // long." under it, and again among what happened.
  private static unstopped(event: CampaignEvent, feedback: ActionFeedback): string | undefined {
    const result = feedback.result, stop = event.cut && result
      ? feedback.events.map(e => FictionalTime.prose(e.text)).find(e => result === e || result.endsWith(` ${e}`)) : undefined;
    return stop ? result.slice(0, -stop.length).trim() || undefined : result || undefined;
  }
  // What the act brought to light that its author marked as a revelation (a body found, who drowned the miller): told
  // as one, set apart from what else happened, not in the run of it (NAR-14).
  // So with an event that teaches (a wonder met, OR-440 and OR-463): what it teaches is a clue, never held back behind
  // the arrival's three sentences, in the terminal as on the page.
  private static revealed(campaign: CampaignView, event: CampaignEvent): Set<string> {
    const defs = this.defs(campaign), teaching = RuleWords.teaching(campaign);
    return new Set((event.perceptions ?? []).filter(p => this.def(defs, p.id)?.aspect === 'revelation'
      || (p.kind === 'event' && teaching.has(p.id.split('@')[0]!))).map(p => NarratorWords.plain(FictionalTime.prose(p.text))));
  }
  // An activity broken off is told as begun, not done, in its own words (a heading's choice may have no verb: "Until
  // first light"), and what broke it off follows. "You wait until first light" was told at night, the wait cut short
  // by the storm.
  static begun(name: string): string { return `Begin to ${name.charAt(0).toLowerCase()}${name.slice(1)}`; }
  private static spoken(campaign: CampaignView, lines: ExchangeLine[],
    at: { informant?: string; fight: boolean; speaker?: string }):
    ReturnType<typeof SpeechOwed.told> {
    // (Given the event whole, for its speaker.)
    const id = at.speaker ?? at.informant;
    const told = SpeechOwed.told(lines,
      id ? { id, name: this.nameOf(campaign, id) } : undefined, at.fight);
    // Each engine update marked as one (ExchangeLine.update), for the flow to leave to the log, a sentence at a time.
    return { ...told, lines: told.lines.flatMap(l => ScreenEconomy.parted(l)) };
  }
  private static nameOf(campaign: CampaignView, id: string): string {
    return this.short(campaign.module.entities.find(e => e.id === id)?.name ?? id);
  }
  // "A drover went out and did not come home. His dog did." told by Eamon is
  // "‘A drover went out and did not come home,’ says Eamon. ‘His dog did.’"
  // "Coin: 22 → 21" reads "You give up 1 coin (21 left)" (NarratorWords).
  static resource(t: Tally): string { return NarratorWords.resource(t); }
  // What was learned, as much of it as can be acted on (NarratorWords.gist).
  static gist(fact: string): string { return NarratorWords.gist(fact); }
}
