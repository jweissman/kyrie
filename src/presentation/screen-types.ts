import type { ConditionMark } from './condition-marks';
import type { Choice } from './choice-list';
import type { Held } from './press';
import type { BondRow } from './bonds-shown';
import type { QuarterRow } from './quarters';
import type { Surface } from 'kyr-lang';
import type { Counter } from './trade-model';
import type { Danger } from './danger-sense';
import type { Spared } from './spared-reading';
import type { FloorRow } from './floors';
import type { CharacterSheet, Development, Recruit } from './character-sheet';
import type { Face, FigureCell, Portrait } from '../ports/presentation-resources';
import type { CardPicture } from '../ports/card-picture';
import type { LikenessFrame } from './likeness-frame';
import type { Stands } from '../rules/pools';
import type { CastSaid } from './spell-words';
import type { Terms } from './company-terms';

// Renderer-independent game screen contract. Every executable leaf carries a PlayerView command id; the client
// never decides what is legal. Rows describe what the party can perceive at its current location.

export type Transition = 'walk' | 'enter' | 'leave' | 'ascend' | 'descend' | 'level' | 'travel' | 'cross_plane';
export type Passage = 'open' | 'guarded' | 'hazard' | 'climb' | 'hidden' | 'door';

export interface Act {
  // act: the grounded act its row carries, sent with the command (OR-8750).
  key: string; label: string; command?: string; act?: string; minutes?: number; risk?: boolean; children?: Act[];
  // That it is words whose failure is a fight, at odds below likely (ChoiceFight.toss).
  toss?: true;
  // That the company's light will give out before it is done, in words (see LightLeft): no trap, nor any danger.
  gutters?: string;
  // That those who go about where the company is may find it before it is done, in words (see Wandering).
  roused?: string;
  // What it is called standing alone, out of the group it is under ("Push and pull at the padlock", not "… at it").
  alone?: string;
  // What it is said as apart from what it is said with, where its words are joined to them by a dash: "Heave it" of
  // "Look at the iron grate — Heave it" (ChoiceWords.parts), never cut out of the words (OR-5201).
  apart?: string;
  // What it is done in place of, by id: the spell a preparing puts out of its slot (prepare_spell's outgoing), by
  // which the character page sets each swap beside its slot, never by "In place of X" in its group's words (OR-5201).
  instead?: string;
  // What a thing for sale is beside what its buyer has on in the same place ("better than your scale mail"): said in
  // its label, carried here so that nothing reads it back from the words (PurchaseCompare.of, OR-9547).
  versus?: string;
  // One question standing for many it folds (NewsFold: someone's news), drawn by its own words, never the act's it
  // does now (CL-67). news: it is for whatever they have heard lately, nothing the company has cause to ask, so that it
  // stands after what else there is to say to them (TalkFocus) and bears no colour.
  folds?: string[]; news?: true;
  // An answer to what one who goes with the company asked of it, which they wait for (GroupingContext.waits).
  awaited?: true;
  // What kind of act it is (its action's schema: talk_to, take_lodging, look_closely…), whether or not it can be done
  // now: what the page goes by, never the command's or the label's words (the architecture review's P0).
  does?: string;
  // What it is done to or with: the entities its action binds, besides who does it and where (an item, its kind, a
  // merchant), by id.
  targets?: string[];
  // Each of its action's parameters bound, by name (bind_wounds' fallen_one, put_in's box, field_spell's technique):
  // what any reader goes by for what the act is done to, never the command's spelling (OR-9547).
  binds?: Record<string, string>;
  // Where doing it takes the company, by its action's movement (a way's destination): never read from its command.
  to?: string;
  // Whether doing it takes the company somewhere (its action moves it), as against what is done at a way.
  offTrail?: true; moves?: boolean;
  // Whether doing it teaches the company something (its action's success is that it knows a fact): what is said to
  // someone that tells, drawn as knowledge where they are marked for it (the owner's player report, 12 November).
  teaches?: boolean;
  // Whether saying it would move whoever hears it to act on what the company has learned (Telling: CL-31).
  sways?: boolean;
  // What the action's author says it means, shown before it is chosen.
  about?: string;
  // What it costs, or a sale fetches, in coin, where its words say so ("— 2 coin"): read by every client from here,
  // never from the words (AR-05).
  price?: number;
  // What it is asked on, beside its price (CompanyTerms.asked: "for a week", "and a share").
  terms?: string;
  // What doing it takes from the purse, whatever its words say (ChoiceWording.costs): a talk opened never says such a
  // word as it opens (OR-9890).
  costs?: number;
  // The minutes a press spends, half an hour or more (ChoiceWording.spends).
  spends?: number;
  // What follows from it that its words leave out (ChoiceWording.follows).
  follows?: string;
  // How its try looks to whoever would make it (ChoiceWording.odds).
  looks?: string;
  // That failing at it brings a fight, and how hard a one (ChoiceFight.brings).
  fails?: string;
  // Who of the company would make it, by their id, where it is not the one who plays (ChoiceWording.hand).
  hand?: string;
  // Whether, failed, it cannot be tried again (ChoiceWording.closes).
  final?: true;
  // Whether it rules out others said to the same person (Alternatives.said): never said as the talk opens (OR-10432).
  decides?: true;
  // A question asked once more (the language's copy of a topic, its `again`: WorldConstructs.recall), which tells only
  // what was told: drawn spent, never led with (AR-05: it had been known by its command's spelling).
  again?: true;
  // What a lesson teaches, by name (train_member's lesson, learn_spell's spell): the act's binding, never its words.
  lesson?: string;
  // How the company knows enough to put it, a topic about something in particular (TopicGrounds, OR-1680): "from the
  // brothers' letter", "Veyas told you"; said on its row, beside its words.
  ground?: string;
  // Who in the company makes it possible (the one with the skill it needs), or why it cannot be done.
  by?: string[]; disabled?: string;
  // The spell cast for it, by whom, and what it spends (SpellWords.cast).
  cast?: CastSaid;
  // The names of what it is done to or with, to tell it from another choice that reads the same.
  bound?: string[];
  // What cannot be undone by it, said before it is done.
  grave?: string;
  // How it is taken, where its act says it is held (Press hold. Press long.: Presses).
  press?: Held;
  // An answer to a question the company has just been put (Topic … answering), told with it, not among the rest.
  answer?: boolean;
  // When a night's sleep it is would end, as the clock says it ("5:00 p.m."): a bed taken in the morning sleeps eight
  // hours, until the evening, and said only "8h" (the cold evaluation).
  until?: string;
  // Whether it gives the company light (a spell of light: see Illumination).
  light?: boolean;
  // Whether it raises a lasting ward on one of the company who bears none (see Wards).
  ward?: boolean;
  // One of the place's own, an adventure's or a country's (the swing-boat, a penny a stair), not one done anywhere.
  own?: boolean;
  // One of those own that is done, not said to anyone (no speaker): kept beside a person, not folded into talking to
  // them ("Keep still, as the Wainscot does" had become "Talk to the Lady": Behind the Wainscot's F3).
  deed?: boolean;
  // A deed someone speaks (Speaker), not a Topic: done at the place, and said to them in their talk too (OR-8659).
  spoken?: boolean;
  // A fight it begins (a challenge to single combat), weighed up before it is chosen, as an attack is; or, failed, one
  // it brings on (failed: words to a band that talks, OR-2091). band: whose it is. heard: one the company should win,
  // heard where a way goes: the way's mark is what is heard there (Marks), and the aim still leads by it (OR-12811).
  reckoned?: { danger: Danger; text: string; mortal?: boolean; failed?: true; bout?: true; cause?: string;
    band?: string; heard?: true; odds?: readonly [number, number]; apt?: true; never?: boolean; long?: true;
    fallen?: string };
}
// underground: below the ground (a cellar, a crypt, a mine), where the town's walks and the map are not to hand; and
// how many storeys down (see Depth). dungeon: that ground is a dungeon's, laid out in levels, and which it is, counted
// from the top (Depth.level).
// open: said to be under the sky though within a level or a building (a keep's bailey, a barrow's forecourt).
// indoors: said to be under a roof though it stands in the open of a town (the old corn-store).
// planned: a room of a building kept as a record (Structures), whose plan is its map, though it is above the ground.
export interface PlaceRef {
  id: string; name: string; kind: string; underground?: boolean; open?: boolean; indoors?: boolean; depth?: number;
  dungeon?: number; planned?: true;
  // A settlement no bigger than a village (townSize): it has a green and a few houses, and none of a town's lanes.
  village?: boolean;
}
export interface ExitRow {
  id: string; kind: 'exit'; name: string; destination: PlaceRef; transition: Transition; passage: Passage;
  scope?: string; via?: string; blocked?: string; visited: boolean; acts: Act[]; way?: string; hazard?: string;
  // What the hazard on it does to whoever goes first, on an average roll, and on the worst.
  harm?: number; worst?: number;
  // Something lies in wait where it leads, and the company can see the sign of it at the way's mouth (lurks, told only
  // in the light: DeepSounds' ambush sign; OR-12).
  lurks?: boolean;
  // The way into a site whose first fights are each beyond the company (Guarded.warded).
  warded?: boolean;
  // What stands here to say so of that way: a signpost's words (Guarded.signs).
  signs?: string[];
  // Nearer the way down than the others from here, by the makers' sign where the ways part (leadsDeeper; OR-11172).
  deeper?: boolean;
  // A way about the settlement or site the company is in (a lane to the hall, a shaft to the level below), however
  // long it takes: not a way out.
  local?: boolean;
  // A way into another hex of the country (the next stretch of the wild, the road's next hex, a town further off):
  // taken on the world map only (see Passages.crosses).
  crosses?: boolean;
  // The cell of the land it comes to, for the map to take it from.
  cell?: number;
  // A way into an enclosure that more than one way leads into: said by its own name.
  several?: boolean;
  // A way that goes one way only (the great pipe, feet first): said by its own name, and asked about again.
  oneWay?: boolean;
  // Locked, and the company holds what opens it (see Ways.way).
  keyed?: boolean;
  // A way that does not say where it goes, to a company that has not been there: said by its own name (LOR-11).
  unmarked?: boolean;
  // Which way a step across the open country goes (north-east), as the land lies (see Headings).
  bearing?: string;
  // A way of a walk out to a side of the hex (HexBounds): what going on to the side and coming back costs, in days and
  // in rations; begins: the walk is set out on from here; side: the side's name.
  walk?: { days: number; rations: number; begins: boolean; side: string };
}
// A place of the hex as its map draws it (HexView): a town whole; an open place by itself; a site, whole; one that goes
// down under the ground; an adventure's way in; a side of the hex walked out to. x, y: where, on a square of side one.
export interface HexPlace {
  id: string; name: string; kind: 'town' | 'open' | 'site' | 'deep' | 'way' | 'edge'; x: number; y: number;
  // Where the company is; been there; where the aim followed goes next.
  here?: true; been?: true; aim?: true;
  // What it is on the land, by the world's own word (a barrow, a grove, a tower: the chart's), where it has one: the
  // sign the world map would draw for it.
  sign?: string;
}
// A way between two of them, by its passage: its kind (a path, a road, a stair) and how long it takes; barred: known,
// and not open to the company now.
export interface HexWay { id: string; from: string; to: string; kind: string; minutes: number; barred?: true }
// The hex the company is in, as it knows it: only places it has been to or knows a way to, and the ways it knows.
// cell: which of the hexes of its country's land it is, for a map of that land framed on it.
export interface HexDrawn { id: string; name: string; cell: number; places: HexPlace[]; ways: HexWay[] }
export interface TargetRow {
  id: string; kind: 'person' | 'creature' | 'animal' | 'thing' | 'feature'; name: string; note?: string; activity?: string;
  // What a thing is known to be for, where it is seen (see ItemKnown): "a polearm, for fighting".
  use?: string;
  // What it lies in, by name, where that is open to be seen into (a chest picked: what was in it); and whether it lies
  // on it, a shelf's (OR-8203).
  within?: string; on?: true;
  // The emblem drawn for them where there is no likeness: their people's, or an animal's (see Emblems).
  emblem?: string;
  // What a group is, seen from outside: how many of what, how seasoned, how hurt.
  look?: string; state?: 'dead' | 'down'; acts: Act[];
  // A device that fights without being a creature (a ward, a turret): broken, not dead (register M19-238).
  device?: boolean;
  // Who the company is held from by a threat it must answer first (see Engaged): what it would do toward them waits.
  held?: true;
  // How one hurt past mending lies, who has not long: "under a stone of the broken wall" (bonds.kyr).
  dying?: string;
  // A treasure or a wonder lying where the company is, there to be taken (not for sale).
  valuable?: boolean;
  // More than one of them (the goblins), to be spoken of as they are.
  many?: boolean;
  // What can be seen of them now ("Wren stands with one hand shading her eyes"), told with them, not in the prose.
  says?: string[];
  // For those the company could fight: how the most seasoned member reckons a fight would go, and, for one it could
  // lose, the help that can be had (FightHelp, CL-52).
  // spared: how it would go by the order alone, where that is clearly graver (SparedReading).
  reckoning?: { danger: Danger; text: string; help?: string; mortal?: boolean; cause?: string; spared?: Spared };
  // Someone who has joined the company: not here so much as with you, and to be talked to wherever you are.
  companion?: boolean;
  // Lame (hobbled: a broken leg), which the party's aside says of one who follows the company (PartyAside).
  lame?: true;
  // Which member of the company they are (MemberRow.id), whose one face they are drawn by (see ScreenModel.joined).
  member?: string;
  // The painting shown beside them: for what they do, not of them (see Likeness), and how it is credited.
  // A painting of someone who could be them: the small copy, the large one for conversation, where the face sits (a
  // percentage of the height, for cropping, and across, of the width), and who painted it, as far as the painting
  // itself says.
  portrait?: Portrait;
  // One person of a people the paintings show, and none of them theirs (a child, where every child's is given: DR-487,
  // OR-12900): a talk with them is held over the place's own painting, with nobody in it.
  faceless?: true;
  // Someone who would join the company: what they would bring, seen before they are asked.
  recruit?: Recruit;
  // Someone the company has a stake in (its family; whoever an aim it holds turns on): met first (see Stakes).
  stake?: boolean;
  // Someone with something written to be asked of them (a Topic): talking to them can go somewhere.
  asked?: boolean;
  // Someone with an undertaking to give, as they show before they are spoken to (see Givers).
  gives?: boolean;
  // Someone met before with words of their own for what has changed since (see Anew).
  anew?: boolean;
  // Someone with something for the company now: a thing to be said to them, open now, that pays it (see Owed).
  owed?: boolean;
  // A creature's kind, for its entry in the encyclopedia: the base kind's id, and the kind's name to search by.
  // And what the kind looks like (the catalog's looks), said with it: "The snakes are here." had been all an ossuary
  // said of them (cold play 4, CL-42).
  entry?: { id: string; name: string; looks?: string };
}
export interface ItemRow {
  // kind: the catalog's id for what it is (torch, lamp_oil), not its name.
  id: string; name: string; kind: string; description: string; owner: string; ownerName: string;
  equipped: boolean; slot?: string; acts: Act[];
  // Where it is kept: worn or in hand, among the supplies a journey uses up, or carried (see ItemStow); and, for what
  // was packed at the start, where from (the calling's kit, the background's), so a bundle of firewood is accounted
  // for (the owner, 9 November: "firewood in my inventory without understanding how or why").
  stow: 'worn' | 'supplies' | 'carried'; packed?: string;
  // How it was come by, where that was done where the company stands now (Wearing.gained).
  gained?: 'bought' | 'found';
  // Using it brings light, and how bright beside the others, 0 the brightest; and what it burns, where it is a lamp
  // (the catalog's fuel).
  light?: boolean; bright?: number; fuel?: string;
  // The light it gives by being about its bearer, said by whose it is (a card that burns in the dark: Charm.gives,
  // "Edith's Bonfire"; OR-7987), where it is wanted.
  shines?: string;
  // Using it heals, or lifts something (a salve, an antidote): it is offered to one who is hurt (see Tending).
  mends?: boolean;
  // What it is kept for, when its use is not offered now (see ItemUses).
  kept?: string;
  // Which way it points, where it points to somewhere the canon names (the Dun Rìerdan waystone: see Seats).
  points?: string;
  // Its kind's plate, where one is cut (see ItemPlates): what the pack shows it by.
  plate?: { src: string; large: string; focus: number; credit?: string; card?: CardPicture };
}
export interface MemberRow {
  id: string; ref?: string; name: string; line: string; background?: string; level: number;
  // Their calling's id, for what a client decides by it (the line is words: AR-05).
  calling?: string;
  // The emblems of their people and calling, where each has one, drawn beside the line (see Emblems).
  emblems?: string[];
  hp: number; maxHp: number; mana: number; maxMana: number; slots?: number[]; maxSlots?: number[];
  // Spells by level: each prepared one, and whether it is still ready to cast.
  // Each with its school's or domain's emblem (see SpellSchools).
  spells?: { level: number; name: string; ready: boolean; emblem?: string }[];
  experience: number; gold: number;
  // What the next level brings in kind (a technique, a calling trait, a new level of spells), if anything.
  next?: string[];
  // How far they are from it, in a sentence; and as what it is (AR-05: the page had read the sentence back), the
  // level next, the experience had and needed for it, and whether it is enough (none at the highest level).
  progress?: string;
  toward?: { level: number; have: number; need: number; ready: boolean };
  // Conditions that harm by name, and those that help (a lit torch) apart.
  conditions: string[]; boons?: string[];
  // Down: what follows for them, which no cure changes (see Standing).
  fallen?: string;
  abilities: { id: string; name: string; text: string; cost: number; price: string; emblem?: string }[];
  attributes: Record<string, number>; acts: Act[];
  // The member as the rules have them (qualities as they stand, how they fight and are fought, saves, skills), and a
  // level's development still to spend, each way with what it would change (see CharacterSheets).
  sheet?: CharacterSheet; development?: Development;
  // What the last thing done, a development spent on them, made of it (Developments.made).
  made?: string;
  // On what terms one who joined goes with the company (CompanyTerms); none of the one who plays.
  terms?: Terms;
  // The painting chosen to be them, where one was (the protagonist's, at creation).
  portrait?: Portrait;
  // A portrait of someone of their calling, people and presentation, where one fits (see CompanyPortraits).
  face?: Face;
  // Either, as a round frame holds it by its face (see LikenessFrames): what every client draws a member's face by.
  likeness?: LikenessFrame;
  overlays?: { id: string; name: string; role: string; grants: string[] }[];
}
// One of the company left waiting (WaitingRows): as they were met, and where they are.
export interface Waiting extends Pick<Recruit, 'line' | 'level' | 'hp' | 'maxHp' | 'sheet'> {
  id: string; name: string; portrait?: Portrait; said: string; place?: string; here?: true;
}
// A card table's hand as it stands (data/generation/town/neighbours.kyrt's table): the tricks each side has taken,
// the dealer's leader (one of the major arcana), the company's (the card it wears), and every card of the arcana it
// carries.
export interface CardTable { mine: number; hers: number; theirs?: string; yours?: string; carried: string[] }
export interface LogEntry { at: string; title: string; lines: string[]; tone: 'act' | 'fight' | 'note' | 'fail' }
export interface Screen {
  title: string; clock: string; elapsed: number; running: boolean;
  // Who is warning the company off where it stands, and the minutes they will wait (see Patience).
  // also: any others warning it off there too.
  // toward: the acts put to them, which are no wait to them (Patience.toward).
  warned?: { by: string; left: number; id?: string; also?: string[]; toward?: string[] };
  // What the company has entered into that is not a threat, and who or what is in it with it (see Engagement).
  // table: where it is a card table (the arcana's Fog), the hand as it stands, for a client to draw (see Engagement).
  engaged?: { id: string; also?: string[]; table?: CardTable };
  // The day as the calendar has it ("20 Leaffall", and in full with the season), and the weather, when known.
  date?: { short: string; long: string }; weather?: string;
  path: PlaceRef[]; place: PlaceRef; prose: string[];
  // Every observation perceived here, as told, for the narrator to choose among; sure, one the company's watch is
  // sure of (OR-4913).
  observed: { id: string; text: string; sure?: true; about?: string }[];
  // The company stands in the dark without a light.
  dark?: boolean;
  exits: ExitRow[]; people: TargetRow[]; things: TargetRow[];
  party: MemberRow[]; items: ItemRow[]; camp: Act[];
  // currency: the word for its money where the campaign names its own (BX-01's L4), else coin.
  // A prince's purse is not counted (the wealth chart, OR-7451): no client says its coin.
  purse: { coin: number; rations: number; other: string[]; currency?: string; uncounted?: true };
  // The people whose standing with the company the world has raised, the book's fifth tier (see BondsShown).
  bonds?: BondRow[];
  // What the company knows, newest first, each with how it came to know it ("Agnes told you", "you saw it") and when.
  // What the company knows, and how sure it can be: seen or found for itself, heard and since borne out,
  // heard and since found wrong, or only heard.
  // about: whom and where it names, by reference (never by searching its words), as the company names them: what the
  // Notes file it under, a person's or a place's page of your own encyclopedia (Notebook, OR-5141).
  knowledge: { text: string; how: string; kind: 'seen' | 'confirmed' | 'mistaken' | 'reported' | 'known';
    about?: Named[] }[];
  // What the company has seen through, and when (see SeenThrough).
  done: string[];
  // The aims that have ended, met or past doing, the latest first (SeenThrough.aims).
  ended?: { id: string; text: string; how: 'met' | 'past' }[];
  // What the company has done that the game remembers, once each (see Deeds).
  deeds?: { id: string; title: string; text: string }[];
  // The game's own surfaces the company has earned (Earned: the lenses, the map, the encyclopedia, the journal), which
  // every client shows and no other; none said, every one (a screen made before earning, a world that keeps none).
  surfaces?: Surface[];
  deadlines: string[]; capabilities: string[];
  // The formations the company makes (Orsino's party traits), and what each perk does.
  formations: { name: string; perks: string[] }[];
  // Merchants here: what each sells, at what price and stock, and what each buys; laid only where a step draws it
  // (ScreenViews: a talk), never by every turn's screen.
  trade?: Counter[];
  // Lines of this scene the company has not seen before, at a place it has been before: what has changed.
  fresh: string[];
  map: { id: string; name: string; zone: string; visited: boolean; here: boolean }[];
  // chart: the rooms' plan, laid only where a client draws it (ScreenViews.drawn: the page's host), never by
  // ScreenModel.build; region: the country's chart, every turn's.
  chart?: Chart; region?: RegionChart; plan?: Plan;
  // hex: the hex the company is in, as it knows it, laid as chart is (ScreenViews, HexView); none on no drawn land.
  hex?: HexDrawn;
  // What the company means to do, in words, the aim followed first; and each by its id: the one followed (see
  // Undertakings), whether the player chose it, and the company's own errand.
  objectives: string[];
  // Each with the places it is about, by id, and who it names that might know where (by name).
  // about: what is known of the place an aim is about, from the place's own aim folded into it (see Undertakings);
  // folds: those aims, by id, by which a note of one is known to be of this one (AR-05: never by its words).
  // follow: the action that follows it, where it is not followed (the command the glance and the Notes offer).
  // story: the adventure it is part of (see Stories); none, one of the miscellaneous aims beside the stories.
  // near: a trouble's that somebody has just told of, here at their door or in the town the company is in (Troubles).
  // parts: what it is made of, each done or not (see ProcessView.parts).
  // tally: what is counted toward the number it ends at, and that number (ProcessView.tally).
  // linked, names: of the aim followed, its words with whom and where they name linked, and who and where those are, by
  // the names the company has for them (AimNamed, OR-11378).
  // unasked: of something of the country only told the company unasked, and not chosen since (Undertakings).
  aims?: { id: string; text: string; followed?: true; unasked?: true; follow?: string; chosen?: true; own?: true;
    near?: 'here' | 'told'; places?: string[];
    who?: string[]; story?: { id: string; title: string };
    about?: string[]; folds?: string[]; parts?: { text: string; done: boolean }[];
    tally?: { done: number; of: number };
    linked?: string; names?: Named[] }[];
  // What the company asked after and has not been to see (Undertakings), the last asked first: the aim it is once
  // chosen, by its id and words; who told it, and what they said; and the action that chooses it, where it can be yet.
  askedAfter?: { id: string; text: string; told: string; follow?: string; places?: string[] }[];
  // Whoever of the company waits for it somewhere (people.kyr's waitsHere), found again from their page.
  waiting?: Waiting[];
  // The floors of the dungeons come to, from the top, and what is known of each (Floors).
  floors?: FloorRow[];
  // The leads, apart from the aims (US-07): what the company knows of work to be had and who to ask of it (a notice, a
  // cold chimney), not held until the one named is asked (see Undertakings.leads).
  leads?: { id: string; text: string; ask: string[] }[];
  // What can be said now that pays the company (see Owed): the talk leads with it, marked as the likeness is.
  paying?: string[];
  // What can be said now that the company has come to say or settle (see TalkWeight): the talk leads with it.
  weighty?: string[];
  // The questions a lead sent the company to ask (the notice's "ask Holgar for the key"): whoever is to be asked is led
  // for it (see TalkWeight.sought, Affordances).
  sought?: string[];
  // The questions a talk leads with (OR-13406): what somebody kept to themselves till the company had been below, open
  // now, and then who would come along, while the company is short of hands (TalkWeight).
  leading?: string[];
  // Whom and what the company's aims and family name (people, places, ways): met and gone to first (see Stakes).
  aimed?: string[];
  // mealAt: the watch the next ration is eaten at (a day apart after it), for what a journey would cost of them.
  expedition: { time: string; daylight: string; rations: number; hungry: boolean; weary?: boolean; nextMeal?: string;
    mealAt?: number;
    // That meal come sooner for where the company is, gone below, and within the hour.
    hungryWork?: true;
    // The company's light, where it matters (somewhere unlit, or a light burning): who carries what is lit and how
    // long it has left, and what there is to spare. "Rharash's torch, 40 minutes left · 2 torches to spare".
    light?: string;
    // The flame it goes by there, if one burns: its kind, who carries it, and the minutes it has left (see the stage's
    // glow, which rises with it and draws in as it runs down).
    flame?: { kind: 'lantern' | 'torch' | 'candle' | 'conjured'; who: string; left?: number };
    // Each flame borne, by whose pack it is in (owner: the member's id), its minutes left, and whether it is out, as
    // the light of day has it, or fallen with its bearer: the pack shows it (see CarriedFlame.alight).
    alight?: { owner: string; kind: 'lantern' | 'torch' | 'candle' | 'conjured'; left?: number;
      out?: true | 'fallen' }[] };
  unplaced: Act[];
  // The places the company knows the way to and could set out for, more than a step away, with the legs of the way;
  // and those it could set out toward, as far as the wild country a place is said to lie in.
  // A site's scale, as its tellers would put it (see SiteScale).
  // stops: the places each leg comes to, by id, for the map to draw the way as it will be gone (see JourneyCourse).
  destinations?: { id: string; name: string; minutes: number; toward?: string; scale?: string;
    legs: { way: string; to: string; minutes: number }[]; stops?: string[];
    // Its way leaves the hex the company is in (Passages.leaves): a journey of the map's, never the scene's.
    crosses?: true;
    // Why it cannot be set out on now, though a way there is known (Departures): of a place the map draws alone.
    shut?: string }[];
  // In a country drawn in hexes, the map sets out from here (the company out of doors, or in a house of a town): its
  // journeys are worked out as it opens (Itineraries.charted), the scene having only the aim's, and its row is offered
  // whether or not any journey is yet laid (DoableJourneys.mapped).
  overland?: true;
  // The towns the known roads go to besides, which the map and the notes can set out for (not the place's own leads).
  roads?: NonNullable<Screen['destinations']>;
  // The other places of the town the company is in, further than a step (by its square), to walk to directly; and the
  // places below it that the company has made sure, gone down to in one act (descent: see Descents). Within a site, its
  // rooms still open, and the way out of it whole (site, out: see SiteWalks). round: in a village, by way of a place
  // that has it itself (see TownRooms.walks).
  around?: (NonNullable<Screen['destinations']>[number] & { descent?: true; site?: true; out?: true; round?: true })[];
  // The quarters of the town the company is in, its own first (see Quarters): what Go… sets the town out by.
  quarters?: QuarterRow[];
  // Every other place the map draws that the company knows a way to (see Itineraries.mapped), to set out for from it.
  mapped?: NonNullable<Screen['destinations']>;
  // Where in the settlement the company is in what anyone needs is found (see Services): each need, who meets it,
  // where, whether that is here, and what of it they have; a view no step draws now (ScreenViews).
  services?: { need: string; who: string; place: PlaceRef; here: boolean; has: string[] }[];
}
// The plan of the town or the building the company is in (see TownPlan): each place a cell on its grid, by its id
// (a building's, the room its door opens into; a door out, the place outside), and the ways between.
export interface Plan {
  name: string; kind: 'settlement' | 'building' | 'site' | 'level' | 'under';
  cells: { id: string; name: string; x: number; y: number; indoors: boolean; here: boolean; been: boolean;
    building?: boolean; door?: boolean;
    // Whom the company last spoke with there, by name (see CompanyRecall): what it knows, not where they are now.
    met?: string[] }[];
  lanes: { from: string; to: string }[];
}
export interface Chart {
  // A way out of the plan is drawn as a place beyond it (external); one to another level of the site goes up or down.
  places: { id: string; name: string; x: number; y: number; visited: boolean; here: boolean; area: string;
    external?: boolean; rise?: 'up' | 'down' }[];
  edges: { id: string; name: string; from: string; to: string; status: string; oneWay: boolean; explored: boolean }[];
  // The level of a site it is a plan of (the adit level), drawn even where the site stands in wild country; and the
  // site's levels the company has been on, top to bottom, this one among them.
  level?: string;
  levels?: { name: string; here: boolean }[];
}
// How much the company knows of a place on its map (the owner's corrections of 2026-10-29, OWN-23, OWN-24, OWN-26):
// only heard of (told, rumoured, read in a notice), its name as heard and where it is said to be, not the land about
// it nor the way to it; something near the country known that it has not made out, no name and no kind; seen (from
// afar, or come upon), its look and the name it was given; been to, all of it.
export type Knowing = 'heard' | 'unknown' | 'seen' | 'visited';
export interface RegionChart {
  // An area's form is the land it is, when its region says (river, wood, lake, pass, peak); the terrain is the
  // region's own (forest, marsh, mountain, frost), which the chart is textured with.
  areas: { id: string; name: string; kind: string; x: number; y: number; visited: boolean; here: boolean;
    form?: string }[];
  terrain?: string;
  // Each known way between areas; on a region with land, the cells it runs over (along a road, or its own path) and
  // what shuts it, if anything does.
  edges: { from: string; to: string; label: string; status: string; course?: number[]; road?: boolean;
    reason?: string }[];
  // The area each known place lies in, so a journey to a place can be drawn between areas.
  within: Record<string, string>;
  // The region's land, as far as the company knows it: every cell's cover, the rivers and the known roads' cells,
  // and which cells it knows; the cell the company is at; each place known of that is not a settlement or wild
  // country (a landmark, a site, a march-stone), with how much of it is known (see Knowing), and how much of each
  // town; the known cells of each stretch of wild country; and what names mean. The board and the flat map draw
  // both by these, and work out nothing of their own about what is known.
  land?: { width: number; height: number; cover: string; rivers: number[][]; roads: Record<string, number[]>;
    // ground: the place on it that the site the company is in stands on (LandChart.grounds).
    known: number[]; here?: number; ground?: string;
    // sign: what the world says it is on the land, where its kind does not (a way into wild country, a grove, a ford:
    // LandChart.signs); form: how a site of shapes stands (a square tower: LandChart.forms).
    marks: { id: string; name: string; cell: number; kind: string; visited: boolean; here: boolean; state: Knowing;
      sign?: string; form?: string }[];
    towns: Record<string, Knowing>;
    zones: { id: string; name: string; form?: string; cells: number[] }[];
    glosses: Record<string, string>;
    // Where an authored region's places stand on its land, a stretch each (see AuthoredLand): the rooms of the one
    // the company is in are drawn on it.
    blocks?: Record<string, number[]>;
    // The id of a generated country's stretches of open country, but for each one's cell (region__t), to go to one.
    tracts?: string;
    // Where a journey to each cell goes (a stretch of open country; an authored place), by cell: the engine's own.
    goes?: Record<number, string>;
    // How the map may set out across the country for a place it shows (see LandCrossing), by its id: never one in
    // the company's own hex.
    across?: Record<string, string> };
}
export interface CombatScreen {
  time?: { beat: number; full: number; move: string; mark?: string; threat?: string; running?: true };
  company?: { direct: boolean; order: import('../model').CompanyOrder };
  // A fight that plays itself, nobody's hand in it (a trial of the books', DR-507): the rows it is watched by, how long
  // each blow of it is shown (ms), and which showing of it this is, counted from the first, so that one begun again is
  // drawn from its start. skipped: shown to here at once, none of the blows before it played.
  watched?: { rows: Choice[]; beat: number; showing: number; skipped?: true };
  turn: number; actor: string; actorName: string; ours: boolean; outcome: string | null;
  // The one who plays, by the fighter they are; and whose turn it is, in words ("Your turn", "The rat acts"), none
  // once it is over.
  you?: string; whose?: string;
  // How the fight is arranged, the engine's hint (the owner, 26 November, the combat experiment's layout): portraits,
  // every foe has a likeness, and they take most of the stage's left side, large, what is faced seen before it is read;
  // none, the cards as they stand.
  stage?: 'portraits';
  // How the fight is laid out, the engine's hint, which every client draws (the owner, 30 November: "Combat is more
  // satisfying on the zx; we should think about why that is and how to add the same simplifications … to mono"): field,
  // the Spectrum's composition. The company said in the head's line (each by name and numbers, the one acting marked),
  // not as cards; each foe one row, its name, its hurt and its bar; the telling one log of the rounds, the newest
  // bright (RoundsTold), the reckoning whole in it; no queue of who acts next; a heavy blow taken shakes the field
  // once.
  layout?: 'field';
  // The round the fight is in: each begins with everyone's order drawn again.
  round: number;
  // The fight's head as every client names it: its emblem (a sword) and the round in words (RoundsTold.head).
  head?: { emblem: string; title: string };
  // That the company's blows barely bite its foes, by the third round, in words (see FightTurn): the way out offered
  // beside the blow.
  grind?: string;
  // Why a fight pressed on was handed back to the player before this turn (see PressOn): "Wenna could fall to the
  // hobgoblin's next blow."
  halted?: string;
  // The fight stands at its threshold (FightThreshold, OR-10899): none of the company has acted in it, and who stands
  // against them is said in a sentence; weight: what they have and what they do, before anyone engages them, and the
  // same where they stand in the dark, their health unseen.
  threshold?: { against: string; weight?: { said: string; unseen: string } };
  // What the other side means to do before the company's turn comes round again, in words (see FoeIntents).
  coming?: string[];
  foes: CombatantRow[]; allies: CombatantRow[];
  // What the one acting knows and cannot use now, and why (see Unusable): drawn in its place, not done.
  unavailable?: { id: string; name: string; why: string; spell?: true; carried?: true }[];
  abilities: { id: string; name: string; text: string; cost: number; price: string; cooldown: number; scope: string;
    // What it does besides a blow, for its card (see MechanicsText.gist): nothing for a plain blow or a spell.
    gist?: string;
    // What a guard does to the heavy blow gathered against the one acting, in words (FightAnswers): its row rises to
    // the hand's first four for that turn.
    turns?: string;
    // What it would do to the figure of one who fights by figures (Figures.would), in words, whole and in few.
    step?: { does: 'begins' | 'goes' | 'finishes' | 'breaks'; toward: string[]; said: string; brief: string;
      leads: string; kind?: string };
    spell?: { level: number; ready: number };
    // How much good it would do now, as the game's own tactics weigh it: the best of its uses.
    rank?: number;
    // That it would do nothing in the fight, now (FightIdle).
    idle?: true;
    // Each target, with how it takes the ability's damage, and for a blow, the chance it lands; and of one gathering a
    // heavy blow, which it is and the chance this breaks it. harm: what it will likely cost them where it lands, the
    // least and the most of its dice through their own defenses (HarmAhead), before what stands in front of their hit
    // points (CombatantRow.barrier) is taken off; nothing for an act that deals none, nor for a friend. meets: who
    // stands in front of them, whom it finds instead; then the rest is reckoned on that one. stops: of one put before
    // another there is more to fear from, how likely this stops its blow (Defence).
    targets: { id: string; name: string; meets?: string; against?: string; odds?: number;
      harm?: [least: number, most: number];
      breaks?: { blow: string; odds: number }; stops?: number }[];
    // For running, the chance of getting away now; for a thing carried to use up, how many of it the one acting has.
    odds?: number; carried?: number }[];
  // The moment before a fight that came at the company closes: it acts first, and can get back the way it came; and
  // how the company reckons the fight from there ("It is more than you can take.").
  moment?: 'seen' | 'sprung'; reckoned?: string;
  // How dangerous the fight is reckoned now, whichever way it is said (standing, or reckoned at its moment): what the
  // hand offers beside the blow reads it (OR-1391).
  danger?: Danger;
  // In the fight's first round, what the company's skills tell of the kinds it faces: each a line (FoeLore, OR-1432).
  known?: string[];
  // How the fight stands as the company reckons it now, every round it is not over (the owner, 6 November: a plain
  // danger line, not a ledger to read the odds from).
  standing?: { danger: Danger; text: string };
  // How it would go from here by the order alone, where that is clearly graver, said on the order's own rows.
  spared?: Spared;
  // Who is still to act this round, in order, the one acting first.
  order: string[];
  // The laws of the place the fight is fought in, held by everyone in it.
  laws?: { name: string; text: string }[];
  // Each exchange (someone acts, and what follows) told as the company saw it, with the dice behind it, numbered from
  // the start of the fight, with its round and who acted.
  // struck: each fighter its blows hurt, by how much; heavy where it took a quarter of their health or more, or felled
  // them (the engine's: a client's juice reads it, never the words: OR-3052), felled where it put them down; missed:
  // whom its attacks missed (a client's sound of a miss: SoundCues). stands: what stood before anyone's hit points
  // once it had fallen, by fighter (PoolsSeen).
  log: string[]; exchanges: { n: number; text: string; detail: string; round: number; actor?: string; cause?: string;
    effect?: string; bark?: string; struck?: { id: string; amount: number; heavy?: boolean; felled?: boolean }[];
    missed?: string[]; stands?: Record<string, Stands> }[];
  // A fight that has ended: how it ended, and what was gained by it, held on its page until the player goes on.
  after?: string[];
  // And what it cost each of the company, from the fight's own record (FightChange): how they stand, the harm taken
  // and the mending had, every client drawing these words (OR-10181). rehearsed: it was fought by copies of them (a
  // rehearsal, a glass's doubles), so that nobody bears it afterwards, and it is told as what it would have cost.
  cost?: string[]; rehearsed?: true;
  // The ways on from it, where they are more than going on at the place it was fought in (a rehearsal's).
  onward?: Choice[];
}
export interface CombatantRow extends Stands {
  readiness?: { points: number; full: number; role: string };
  id: string; name: string; line: string; hp: number; maxHp: number; mana: number; maxMana: number;
  // line: what they are, where it is known and their name has not said it: "level 2 human thief" of the company,
  // "human warrior" of a foe.
  // told: how it is told apart from others called alike ("Beetle 2"), what its card is headed by (CombatModel.told);
  // name is what the telling calls it.
  told?: string; slots?: number[]; maxSlots?: number[];
  // What stands before its hit points, each its own number and none of it counted in hp (Pools): the barrier a guard
  // puts up, gone as its next turn comes round and spent before anything else; and temporary hit points, spent last
  // (Stands' barrier and temporary).
  // What it is under, those that hurt before those that help, each with its glyph, its turns left and its words.
  statuses: ConditionMark[]; acting: boolean; down: boolean;
  // Beaten in a bout and yielded: a little life left, beaten all the same (Morale.yielded).
  yielded?: true;
  // A foe that could end the company by itself, or that any country tells of (GreatFoe, DR-547): the engine's hint that
  // it is drawn as large as the page allows, where every other is a card, however few they are.
  great?: true;
  // For a foe: what it means to do this round, and what that will cost whom it is meant for where it lands, in words
  // ("1 to 6": FightStakes.harm); and the damage it shrugs off or fears.
  intent?: string; harm?: string; defenses?: string;
  // For a member of the company: their portrait, as on their page (see MemberRow).
  face?: Face;
  // Of whoever has a calling, on either side, but of a double: that calling's small figure, what a small page draws of
  // a person, whose portrait is nobody at that size.
  trade?: FigureCell;
}
// Someone or somewhere the company's knowledge names, as it names them.
export interface Named { id: string; name: string; kind: 'person' | 'place' }
