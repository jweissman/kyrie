import type { Recourse } from '../process';
import type { AttentionReason } from './arrival-attention';
import type { AfterAct } from './decision-frame';
import type { Continuance } from './aim-answer';
import type { AimLead } from './aim-lead'; import type { Want } from './daily-needs';
import type { KeptFrom } from './led-fight';

// A place at a glance (OWN-18, OWN-19): what the page leads with where the company stands, decided by the engine so
// that the page draws and does not guess. The full telling, every person and every way stay behind "Look about",
// "Every way" and "More": nothing written is lost, and nothing legal is left out.

// How the company came to be where the glance is of: the game's first page; a place come to for the first time, or
// again; the same place after something done in it; or a game taken up again (set by the host).
export type Arrival = 'opening' | 'first' | 'return' | 'stay' | 'resume';
// What makes a choice worth leading with (the cold review's affordance facets): it can be done here and now; it serves
// what the company is about; something is pressing or has just changed; it is new to the company. One only known (done
// before, nothing new about it) is never led with.
export type Facet = 'here' | 'aimed' | 'urgent' | 'new' | 'known';
// What an opportunity is to the company that sees it (see Aspects): the aim it follows, somewhere worth exploring,
// something to gain, something to learn, a danger, a wonder. Meaning, not colour. The id of an Aspect the setting's
// Atlas declares (data/rules/atlas.mercy, read by Emphasis), not a type of its own here (OR-2461).
export type Aspect = string;
// Why a choice was led with, best first by tier (Promotion.tiers).
export type Why =
  // Must: the company held where it is (asleep, stunned) with nothing to do but lie as it is, an answer to a question
  // just put, a danger here, a way back from it, someone warning the company off, the dark with no light.
  | 'helpless' | 'answer' | 'danger' | 'retreat' | 'warned' | 'dark'
  // The aim: what it waits on, done here; the journey set out on, kin, what the aim names, a way the aim names, a way
  // toward it, another aim held.
  | 'advance' | 'bound' | 'kin' | 'about' | 'named' | 'toward' | 'held'
  // Someone who would go along, or the way to them, where the aim followed leads into a fight the company reckons
  // beyond it going alone (see Outmatched).
  | 'help'
  // What one who goes with the company has asked of it, and waits to hear: each answer is an end of their story too.
  | 'favour'
  // In a site, a way further into it not yet taken: whatever aim is followed, a site is gone into, not out of.
  | 'deeper' | 'onward'
  // Out of a site gone through, toward the nearest place outside it: somewhere true to go, marked (OR-411).
  | 'out'
  // Where every way about the place goes somewhere been, the one that leads on to the nearest place of the hex not yet
  // been to (the shrine with the woods' edge walked, a dead-end recess): somewhere true to go, marked (OR-1502).
  | 'leads'
  // An hour off the tracks, while the wild here has a place not yet known or someone not yet met (exploring.kyr).
  | 'explore'
  // What the company needs: food, mending, a bed for the night, a camp; a lasting ward raised before a way on into a
  // danger it reckons or a level it has not seen (see Wards).
  | 'hungry' | 'hurt' | 'night' | 'exposed' | 'ward'
  // Whom the place is about: its seller, its host, its keeper (see Keeper; OR-7260), among the four by obligation.
  | 'keeper'
  // The company's own place, kept by it: an act on its things, a night in it, the talk of a companion left waiting
  // there (see Home; OR-7794).
  | 'home'
  // The place: whoever is the life of it, one of its own acts, a sign not seen before, someone with something to ask,
  // something not looked at closely.
  | 'life' | 'own' | 'sign' | 'asked' | 'unlooked' | 'wonder'
  // Whoever the company is talking with: what is next to ask them (the reeve's own topics had stood in the rest while
  // she was spoken to: cold play 4, CL-49).
  | 'talking'
  // Someone spoken with before who has something new: words of their own for what has changed since, or a question that
  // could not have been put to them then (Anew, OR-12411). It promises no more than that: what teaches is 'asked' too.
  | 'anew'
  // What was won, put to use: someone here who buys a treasure the company carries; someone who adds to what it can do
  // (a lesson, a spell) for what it can pay.
  | 'spoils' | 'means'
  // Someone with something for the company now: thanks that pay, a payment owed (see Owed). The talk with them is a
  // payoff, as the act inside it is (the owner, 18 November: the wagoner's thanks green, and nothing outside said so).
  | 'owed'
  // Someone who would act on what the company tells them, a thing it can say only because it learned it (the reeve,
  // told how Mardle counts the droves: CL-31; see Telling).
  | 'sways'
  // What would bring a story here to one of the ends it may come to, where it has others: the player's to choose, so
  // led beside the others and marked by no more than what each is (OR-11112).
  | 'ends'
  // Someone who could join the company: willing now, or with something to be asked that would make them so.
  | 'companion'
  // A way about a settlement or site not yet taken.
  | 'unvisited'
  // A way into a settlement from its own country, the company outside it (the owner, 11 November late: in the hex of
  // Elmham the page had led toward a far aim and to look out over the country, and the town was only under Go…).
  | 'entry'
  // A way or an act the company's last act opened (a padlock picked: the corn-store it held shut).
  | 'opened'
  // Nothing else to do here: a way on, so that a place is never left with nothing in front of the company.
  | 'way'
  // In a lens, one of its own acts with no reason beyond being there (talking to whoever is here): promoted after
  // those with a reason, so that a lens with acts of its kind is never empty (see Promotion.lenses).
  | 'present';
// What a choice risks, or needs said before it is chosen.
export type MarkKind = 'one-way' | 'grave' | 'fight' | 'trap' | 'unlooked' | 'heard' | 'lurks' | 'exposed' | 'warned'
  | 'night' | 'gutters' | 'roused';
// ask: the page asks again before it is done.
// danger: a fight's, as reckoned, so that an easy one is not drawn as a deadly one is.
// brief: the same in the fewest words that are still true (a fight's odds), for a row with no room for the whole.
// kept: a fight the page keeps from leading into, never led or last of all (LedFight), asked again or not.
// signs: what the company reads it from, each whole (a signpost's words, how many they are).
export interface Mark { kind: MarkKind; said: string; brief?: string; ask?: boolean; signs?: readonly string[];
  danger?: 'slight' | 'fair' | 'hard' | 'grave' | 'deadly'; kept?: KeptFrom }
export type Tier = 0 | 1 | 2 | 3 | 4;
export interface Promoted {
  // The exact id of the choice the page draws (QuestionMenu.drawn(frame, 'here', [])): the page resolves nothing.
  choice: string;
  // The command it does (a PlayerView choice, or travel:<place>), for headless use; an opener (a talk) has its own.
  command?: string;
  // Within an opener (a talk), what it is led for: the first new thing to ask someone an aim names, or what the
  // company needs of them (a bed at night, a light, a hand); headless players take it there, as a player would.
  for?: string;
  subject?: string; exit?: string;
  // A talk with someone not yet met: led as talking to them, for what it is led for (see Doable.called).
  unmet?: true;
  // What it is or may be led for (for, inside), each by the world's whole words (LedWords): what a talk led for it is
  // called by.
  words?: Record<string, string>;
  // That whoever it is a talk with, spoken with before, has a question yet to put: called their talk (LedWords).
  puts?: true;
  // Within an opener, the act each of its aspects is for, best first (see Promotion.inside): the page draws each where
  // the player finds it, the topic that teaches in blue, the asking to come along in rose.
  // borne: an act that bears what the opener is drawn as, and nothing it is led for (Promotion.inside).
  // weighs: as weighs, below, of the act within. marks: its own, where the opener does nothing of itself.
  inside?: { command: string; aspects: Aspect[]; whys?: Why[]; borne?: true; weighs?: true; marks?: Mark[] }[];
  label: string;
  why: Why; facets: Facet[]; tier: Tier;
  // Drawn for an aim held and not followed (why held): which aim, by id (see Undertakings.heldFor).
  aim?: string;
  // What it is to the company, chiefly first (see Aspects); none for a need or the way back.
  aspects: Aspect[];
  // Led for a reason that promises nothing (a look, a sign, the way out: Aspects.weighs): it ranks among the marked,
  // and bears no mark for it.
  weighs?: true;
  // Where doing it takes the company, by its action's movement (Choice.to).
  to?: string;
  // What need of the company's a way or a talk is led for, said in its label (DailyNeeds).
  want?: Want;
  // A way out of here said by what the aim bids that it takes up as it is gone by (HeldWay).
  takes?: true;
  // Every reason it is worth doing, best first (why among them): what each aspect stands on (see Grounds).
  whys?: Why[];
  // The one led act that is the followed aim's known next step, where one is known (see Promotion.continued): the
  // foreground's recommended continuation, whether or not the page shows it as such.
  continues?: true;
  // Led for something more pressing (a danger), but what the aim followed waits on all the same: the rats the
  // corn-store job is to clear, fought (see Promotion.continued). The aim's next step before any way to its place.
  advances?: true;
  // A way into a town from its own country (see Affordances, entry): the map's card for the hex offers it.
  enters?: true;
  // What it is lies where it goes, perceived from here, not present: drawn faint (the owner, 11 November night: a road
  // into a place inherits a fainter version of the place's known identity).
  afar?: true;
  // What the reason is, in words beside it: "your brother", "your aim", "the way you came", how a fight would go.
  note?: string;
  // That its note says which aim taking this one up puts off (HeldActs.puttingOff), which every client draws beside it.
  off?: true;
  // That its note says only that it is the aim's ("your aim", "toward your aim"): said only on the one that carries the
  // aim on, where the way is shown (Promotion.aimWords; AR-05: the page had matched the note's words).
  aimSaid?: true;
  marks: Mark[];
}
// An attention lens over the one resting scene (CN-01, CN-05; the owner, 14 November): the things at hand, the people
// here, the places to go, and time (the waiting acts that exist). Choosing one is not a world act and takes no time:
// each lens is read off the same glance, from the same candidates the resting scene's four come from.
export type Lens = 'things' | 'people' | 'places' | 'time';
// One act in a lens's rest: what the page draws it as and does it by, and why it is not now (disabled).
// takes, note: a way that takes an aim up as it is gone by (HeldWay), and the way itself, said beside the aim's words.
export interface LensAct { choice: string; label: string; command?: string; subject?: string; disabled?: string;
  takes?: boolean; note?: string }
// A lens's promoted acts (at most four, ranked as the resting scene's are; gold only on the glance's own next step) and
// the rest of its acts, in the scene's order.
// leaves: of each opener among them (a talk, a look, with no command of its own), the acts within it.
// subjects: of the subjects among them that the scene draws no one for (a thing on a way, the way itself), the name
// and what is seen of it (its state's words: the riddle cut across the speaking door).
// aspects: what its four are, together, in the order every client ranks them: all its mark may show, so a mark never
// says what none of the rows under it is (the owner, 17 November).
// kept: what the resting scene led with that will not wait or carries the aim on, and that this lens does not draw (the
// badger's Attack under Look, the windlass's fresh try under Talk): kept above it, as the four drew it, so that opening
// a lens never puts it a lens away (OR-240). Its rows take places of the four; it is no part of the lens's mark.
export interface Lensed { promoted: Promoted[]; rest: LensAct[]; leaves?: Record<string, LensAct[]>;
  subjects?: Record<string, { name: string; seen?: string[] }>; aspects: Aspect[]; kept?: Promoted[] }
// A route the compass gives (see Compass): where it comes to, the ways in order, the time, the command that walks it
// (travel:<place>, leg by leg; or the one way's own), and what bars it, if anything.
// secured: a way out that sets out from a place below the company made sure, by rooms it has been in (Descents.up):
// the climb back earned by what was done on the way in (OR-1862).
export interface Route { to: string; name: string; ways: string[]; minutes: number; command?: string; barred?: string;
  secured?: true;
  // The row that goes by it, where it is no way out of doors (the way home, from the country about the town).
  said?: string }
// Inside an enclosed place, the way out, the next known place worth going, and whether nothing known is left inside.
export interface Compass { out?: Route; next?: Route; exhausted: boolean }
// What a likeness here is to the company (see Likenesses): its aspects, or the undertaking alone where it is the
// followed aim's next step.
export interface Likeness { aspects: Aspect[]; continues?: true }
export interface Glance {
  arrival: Arrival;
  // What here asks of the player, if anything (the engine's one account of attention: ArrivalAttention.asks), as a
  // journey's leg reads it to stop there.
  asks?: AttentionReason[];
  // Coming here after a journey: one line of it, told (OR-246: the line had been a disclosure, and read as a line of
  // the log). Its legs are the journey's own part of the telling, drawn as it went, and in Look about: no control of
  // their own (OR-2081: "The way here…" had been a fold the page drew).
  came?: string;
  // The place's own distinctive line, at most two sentences; none while staying.
  sight?: { id: string; text: string };
  // A sign of life now: a danger, whoever warns, a person's words or doings, the place's passing life. bare: that they
  // are here, and nothing else of them; besides: whatever else here could be fought, each as the text says it
  // after that.
  life?: { id?: string; text: string; subject?: string; danger?: boolean; sounds?: true; bare?: true;
    besides?: { subject: string; text: string }[] };
  // What lies here to be taken, read or opened, said once on coming here (see GlanceLines.contents).
  contents?: { text: string; subjects: string[] };
  // On a return, what has changed since the company was last here: at most two lines.
  changed: string[];
  // At most three, the best first.
  acts: Promoted[];
  // At most three choice ids for the quiet row of ways, none of them among the acts.
  ways: string[];
  // Inside a site or underground, the way the company came, open to it (an exit id): kept in sight on the scene.
  back?: string;
  // In a site, or at its door, each open way on not yet taken (exit ids: LeadsOn.onward, OR-10864).
  onward?: string[];
  // The acts here that go on with one the company has begun (Acts.begun, OR-13284), by their commands.
  begun?: string[];
  // The acts of the place that would open a way from here that is barred (WayBars.frees), by their commands.
  works?: string[];
  // The answers to whoever is dying here and waits on one, by their commands (TargetRow.dying).
  owed?: string[];
  // Places left twice having done nothing there, with nothing new since (see CompanyRecall.idle): a way to one has
  // nothing new to give for now, and is drawn dim, though it can be taken (and is lit again when anything changes).
  idle?: string[];
  // What the company has done here with nothing new to give, for now (Spent, OR-6700): each such row's choice id and
  // command, drawn grey by every client and never in the four; a way to an idle place among them.
  spent?: string[];
  // What the company perceives beyond here, by the way it lies along (see Perception): never a thing to do from here.
  sensed?: Sensed[];
  // Every choice id (an exit, a travel:) the company's aims name: the page's "your aim", decided here.
  aimed: string[];
  // Of those, the ones that go where the aim followed names, first among them (the rest are other aims held).
  following?: string[];
  // The ways from here to a place the act just done told of by name (TellingPoints, OR-8006): led with among the ways
  // past the four.
  pointed?: string[];
  // The aim, said when no act serves it, on a first arrival, or when it has changed.
  aim?: string;
  // The aim followed and its next step, and where that step was learned (US-07): at Mistlake, the speaking door.
  lead?: AimLead;
  // How the aim followed goes on from here: its step gold, led with, or what stands said (see AimContinuity).
  continuance?: Continuance;
  // Each lens's acts (see Lens).
  lenses: Record<Lens, Lensed>;
  // Each subject led with, by its id: the one indicator its likeness is drawn with (see Likenesses).
  likenesses?: Record<string, Likeness>;
  // Inside a building, a site, under the ground or aboard (see Compass): no overland act is offered from here.
  enclosed?: true;
  compass?: Compass;
  // On the game's first page, the first goal the company's own errand gives it, said once in so many words.
  goal?: string;
  // As the aim followed is seen through, the one thing that pulls next (see Succession): offered, never followed.
  next?: Successor;
  // The company's state, said only when something is wrong (hungry, hurt, weary, in the dark).
  need?: string[];
  // Of those, what the pages before this one have told already and nothing has changed since (NeedStood): no client
  // says it again (SceneTold.wanted), but for a look.
  stood?: string[];
  // Why no row is gold, told already and so still: said on in short, on every page while none is (NeedStood.still).
  still?: string;
  // Each barred way on in a site, what it needs and who has it, typed (see Threshold.leads, Means).
  leads?: import('./means').Lead[];
  // After an act: what was attempted, what came of it, what it changed, and the act it made relevant (REV-05).
  after?: AfterAct;
  // The scene's four, and every other choice of it, for every client (see Offers).
  offer?: import('./offer').Offer;
  // Why the four are the four, every row of the scene led or not, and every duty they could not meet (see FourWhys):
  // what cold play and an author's diagnostics read; no client draws it.
  why?: FourWhy;
  // What stands in the way of the aim followed, who or what would get the company past it, and by what act on offer
  // (the runtime's records, Recourses, OR-8751): what the gold, the need, what stands beside the aim and the reasons
  // above are each made from, given as they are to every client.
  recourses?: readonly Recourse[];
  // Why the company should turn back, whose hurt it is, as the page says it, and the row that is next for it (Outing,
  // OR-13282): one record, as recourses are.
  turn?: Turn;
  // How the scene's rail of lenses is drawn at rest (OR-1084, the owner, 26 November: "fade the lenses rail in the
  // resting scene, or at least let it be folded into a single icon"): folded to one emblem, the diamond, always
  // there (OR-1880), which unfolds to the lenses had when the engine says so or when taken up, by a pointer or the
  // keys; the compass and the book stay beside it. A render hint every client takes alike (see Rail).
  rail?: Rail;
  // Why the company is justified in seeing each aspect it is shown (see Grounds), by the witness's id: the knowledge
  // and how it came by it. An id named here with an aspect it does not ground is drawn without that aspect.
  grounds?: Record<string, Ground[]>;
  // How many legs off the place a way been along leads on to is, by the way's choice (LeadsOn): its witness's (Attest).
  legs?: Record<string, number>;
  // What the engine knows of an opportunity and the company does not (Grounds, its census and strict modes): each
  // claim left undrawn, and why.
  unjustified?: Unjustified[];
}
// How the company came to know what an indicator claims (the Atlas epistemology census, 28 November): seen or heard
// for itself (perception), told by someone (testimony), read (reading), remembered of its own doings and goings
// (memory), worked out from what it knows (inference), or brought with it into the world (background).
export type Source = 'perception' | 'testimony' | 'reading' | 'memory' | 'inference' | 'background';
// How the signal stands to the company: before it now (immediate), held and waiting on a step (latent), perceived off
// along a way (distant), worked out (inferred), or possible and no more (uncertain).
export type Signal = 'immediate' | 'latent' | 'distant' | 'inferred' | 'uncertain';
// One aspect's justification: its source and signal, the words the interface is entitled to say of it, and the known
// fact or the one it came from, where there is one. courtesy: said of whoever or whatever is there, whatever the
// company knows (GroundRules.courtesy).
export interface Ground { aspect: Aspect; source: Source; signal: Signal; said: string; fact?: string; from?: string;
  // What a danger is read from, or the room an aim's step goes to look into, each whole: said when the player asks why
  // (MarkAsked).
  signs?: readonly string[]; courtesy?: true;
  // Of an aim held that is not the one followed: said as one held, never as the company's own (RowDepth.why).
  held?: true }
// A claim the engine could make and the company has no grounds for: by the witness's id, the aspect, the words it is
// drawn by, and why it is unjustified.
export interface Unjustified { id: string; aspect: Aspect; label: string; why: string }
export type RailLens = 'talk' | 'go' | 'look' | 'wait' | 'search';
// The rail as the owner set it (27 November, late, OR-1880), every client drawing it alike:
// tools: what the character has from the start, beside the diamond and never folded: the compass (the ways out of a
// structure and between the places within the hex: the places lens, Go's, is the compass's).
// lenses: the lenses had (Surfaces), folded behind the diamond; the compass's Go is never among them.
// diamond: always drawn; what the folded lenses hold, by their rows (Lensed.aspects), a coloured opportunity or someone
// who might join, in the one precedence; none, and it is dim.
// unfolded: whether the lenses stand open beside it: never of the engine's own accord since OR-8423 (the diamond
// absorbs them, lit by what they hold); the player unfolds them at the diamond.
export type RailTool = 'compass';
// why: what each colour of the diamond signifies here, and how the company knows it, each from the grounds of the
// folded lenses' rows (Grounds.rail): the near-diamond explanation's one source.
// drawn: whether the diamond stands at all: a lens had that adds a row to the menu (Surfaces.rail, OR-2108).
export interface Rail { fold: 'folded'; lenses: RailLens[]; tools: RailTool[]; diamond: Aspect[];
  unfolded: boolean; drawn: boolean; why?: { aspect: Aspect; said: string; source: Source; signal: Signal }[] }
// What pulls once an aim is seen through (PL-06): the deed's own consequence (the yoke, to be hung over the drover's
// hearth: at, where) or a lead not followed (an aim held, to follow; or a place something known leads to). Its words
// are the act's, the aim's or the fact's, one sentence at most; the choice is the command or the aim's following.
export interface Successor { kind: 'consequence' | 'lead'; text: string; at?: string; command?: string; label?: string;
  aim?: string }
// A kind of opportunity perceived along a way from here, the nearest so many places off (1: where the way comes to).
// who: the one perceived nearest along it (the first of them), for the way's row to name where the company knows them.
export interface Sensed { to: string; aspect: Aspect; far: number; who?: string }
// What a row is owed among the four, before any score (see Obligations): whom the place is about, what will not wait,
// the aim's step, whoever has something new for the company, the best of what is marked, anything else.
export type Duty = 'keeper' | 'urgent' | 'purpose' | 'need' | 'word' | 'opportunity' | 'relevance';
// A duty the four could not meet, and the rows that held them (see Obligations).
// said: why, where it is not the four held full (a keeper's place kept while a marked act is held: OR-7362).
export interface Conflict { duty: Duty; choice: string; label: string; held: { choice: string; duty: Duty }[];
  said?: string }
// Why one row of the scene is led or not (see FourWhys): its duty, its best reason, in words, the led rows above it.
export interface RowWhy { choice: string; label: string; led: boolean; duty: Duty; why?: Why; said: string;
  over?: string[] }
// recourses: what stands in the way of the aim, which rows are led to get past (Glance.recourses); turn: Glance.turn.
export interface FourWhy { rows: RowWhy[]; conflict?: Conflict[]; recourses?: readonly Recourse[]; turn?: Turn }
// Why the company should turn back: whose hurt it is, or that it can carry no more; and the row's choice, if any.
export interface Turn { why: 'hurt' | 'full'; who?: string; said: string; choice?: string }
