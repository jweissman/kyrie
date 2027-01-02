import type { SpellUse } from './first-hand';
import type { CreatureGenerationContext } from '../content';
import type { Transcript } from '../session/play-session';
import type { Repeat } from '../presentation/press';
import type { Atmosphere } from '../presentation/atmosphere';
import type { CombatScreen, Screen } from '../presentation/screen-types';
import type { DreamPage } from '../presentation/rehearsal-view';
import type { Exchange, Leaf } from '../presentation/narrator';
import type { Memorial } from '../memorial';
import type { Question } from '../frame/talk-question';
import type { CreationStepId } from './creation-flow';
export type { Exchange, Leaf };

// What passes between the page and the engine. The engine (Kyrie, in a worker) is the only authority on what
// happens; the page draws frames and sends back what the player chose.

export type Member = CreatureGenerationContext;

// One thing that happened, as the page tells it: what the company did, in the player's words (an arrival has none),
// what came of it, and the margin notes (coin spent, something noted in the journal).
export interface Entry {
  id: number; at: string; elapsed: number; place: string; placeName: string;
  said?: string; arrival?: boolean;
  lines: string[]; notes: string[];
  tone: 'act' | 'fight' | 'note' | 'fail';
  // The same entry as a log line, for tests and the saved history.
  title: string;
}

export interface CampaignChoice {
  id: string; title: string; note: string; detail: string; seed: string; recommended?: boolean;
  // A world of its own, offered on New Game (FirstChoice's Where).
  standalone?: { name: string; line: string };
}
export interface Setting {
  title: string; pitch: { heading: string; text: string }; party: Member[]; generated: boolean;
  // A generated country's terrain (forest, marsh, mountain…), which its title page is painted by.
  terrain?: string;
  // In a generated country, the reasons one person might have come into it, as this country holds them.
  // Each with its opening as its own module tells it, before the world is made (OR-23: shown while it is); where the
  // life begins in a stock opening, that opening's own first lines over the dark (dark: OR-8078).
  // fits: the lives it is drawn for where the past is not asked (CreationFlow.circumstance), by calling and standing.
  // gear, otherwise: what it puts in their pack, and what besides where they follow another trade than its own; family:
  // the one it comes home to (Origins.called).
  origins?: { id: string; title: string; choice: string; background?: string; gear?: string[]; otherwise?: string[];
    kinds?: string[]; family?: string;
    fits?: { callings?: string[]; standings?: string[] }; opening?: { title: string; beats: string[]; dark?: true } }[];
  // The same, as a life that takes a perk with an opening of its own is told them, by the perk (Origins.told).
  begun?: Record<string, Setting['origins']>;
  // In a generated country, the given names a protagonist of each people may have as they present (she, he, they), in
  // the order they are offered: of the people's own names, none a name someone of the country already has (see
  // ProtagonistNames).
  names?: Record<string, Partial<Record<'she' | 'he' | 'they', string[]>>>;
  // The names someone of a generated country has already (StoryPeople.country), which a name written is refused for
  // and a name drawn is drawn apart from: no one in the country's stories shares the protagonist's (OR-4544).
  held?: string[];
  // What a life made here may be, where the setting narrows it (see CreationOffers): the reference game's core, a
  // human of four callings and no perk (the owner, 28 November); unsaid, the whole catalog.
  offers?: Offers;
}
// The ancestries, callings and perks a setting offers by id, each list unsaid where all are offered, and empty where
// none is (no perk).
// unasked: the steps a setting does not ask, their answers drawn as a life set out at once draws them (the life before
// and its trade: the owner, 28 November, evening, OR-2227).
// cards: the black cards a life may begin with (the arcana:
// doc/design/arcana-2026-11-29.md (archived: docs-prune-2026-12-28)), offered only where the
// setting names them; unsaid, none.
// standings: the standings a life may begin in
// (doc/design/direction-2026-11-29-standing.md (archived: docs-prune-2026-12-28)), offered only where the
// setting names them; unsaid, none, and the life is a hero's.
export interface Offers {
  ancestries?: string[]; callings?: string[]; perks?: string[]; unasked?: CreationStepId[]; cards?: string[];
  standings?: string[];
}
// A small figure drawn beside a name (the callings': the owner, 28 November, evening), as a cell of a sheet of square
// figures one above another, light on dark: the sheet by its name, the cell by its place from the top, and how many
// the sheet holds. Every client may draw it or leave it; the page draws it in the ink of the name beside it.
// w, h: a cell's size where it is not 64 square (a card's, 128 by 200).
export interface Figure { sheet: string; at: number; of: number; w?: number; h?: number }
// A card of the Major Arcana as the draw shows it (CardDraw): its numeral (0 to XXI), its painting and the card's crop
// of it (fractions of the painting's width and height), its drawback in plain words, and whether both halves hold
// (dealt: only such a card is dealt).
export interface CardFace {
  numeral: string; painting: string; crop: { x: number; y: number; w: number; h: number }; bound: string;
  dealt: boolean; placeholder?: true;
}
// A spell a protagonist sets out knowing, as creation shows it: its name, what it does in a short line and in whole
// (see SpellLines), what the conditions it lays do and the save that resists it, its level (0 a cantrip), its emblem
// (what it is for: see SpellKinds), what it serves (FirstHand), and whether the calling teaches it.
export interface FirstSpell {
  id: string; name: string; line: string; does: string; rules: string[]; level: number; kind: string;
  serves: SpellUse[]; own?: boolean;
}

// A reference entry as creation is given it: its facts and rules, and for a people its words under their heads and the
// encyclopedia's section it is a page of (see CreationEntry).
// A calling's carries its page (OR-2513): its statbox's lines, its levels and its ways (CallingPage).
export interface CatalogEntry {
  facts: [string, string][]; rules: string[]; text?: { heading?: string; text: string }[]; book?: string;
  statbox?: [string, string][]; levels?: { level: number; experience: number; casts?: string; gains: string[];
    takes?: string[] }[];
  ways?: { id: string; name: string; line: string }[];
}

// The choices a company is made from, read from the same catalogs the game runs on.
export interface Catalog {
  // A people: what it is, in a sentence and in a few words (its card's line), the callings it follows (an elf is no
  // cleric) and the ways it may not take (an elf is no necromancer), what it adds to the qualities, and its gifts by
  // birth ("Keen Senses: +4 to search checks").
  // difficult: why a life of it is a difficult choice, in a few words, which opens the forbidden Arcana to the draw
  // (CardDraw), on every entry that may be one (a people, a way, a trade, a kind of life, a perk, a standing).
  ancestries: { id: string; name: string; text: string; line: string; callings: string[]; forbids: string[];
    qualities: Record<string, number>; gifts: string[]; entry?: CatalogEntry; difficult?: string }[];
  // A calling, in a sentence and in a few words; and its specializations (a cleric's domains, a mage's schools, a
  // warrior's ways): each by name (a domain's, not its clerics' title), what one who takes it is called and what one
  // is in the line of their life ("abjurer"; "cleric of Life"; "warrior, tough as old boots"), what it is in a sentence
  // and in a few words, what its spells are of, a way's rules in plain words, and, for one that casts, the spells it
  // sets out knowing (shown) and the picks among them that the protagonist is given as chosen (see FirstSpells). The
  // trade one who comes with only their trade has, until they choose another.
  // mystical: an arcane caster's calling, whose life may draw a card of the Major Arcana (CardDraw).
  callings: { id: string; name: string; text: string; line: string; trade?: string; mystical?: true;
    specializations: { id: string; name: string; title?: string; minor?: true; mastery?: string; who?: string;
      text?: string; line?: string;
      of?: string; rules?: string[]; spells?: FirstSpell[]; picks?: string[]; difficult?: string;
      // The first-level spells chosen among: how many, those of the way one must be, and all that are open.
      first?: { count: number; school: string[]; open: FirstSpell[] }; entry?: CatalogEntry }[];
    qualities: Record<string, number>;
    // Its hit die, the armour it may wear and the skills it brings, in words; the quality its spells rest on, if it
    // casts; and the level at which it learns to brace a weapon against a charge (Set Spear).
    goodSaves?: import('../rules/catalog-schema').CharacterClass['goodSaves'];
    hitDie: number; armour: string; skills: string[]; casts?: string; braces?: number; entry?: CatalogEntry;
    // Its small figure, where the setting draws one (Figure); and its emblem, the owner's picture of it (a path among
    // the paintings), where there is one.
    figure?: Figure; art?: string;
    // The weapons a protagonist of the calling may set out with, one of them chosen, each as the rules have it: its
    // die, the harm it does, its kind and weight, whether it is shot (struck with by quickness) or wielded (by
    // strength), whether it is set against a charge, and whether it is one the calling sets out with of its own.
    weapons: { id: string; name: string; damage: string; type: string; kind: string; weight: string; missile: boolean;
      intercept?: boolean; own?: boolean; value: number }[] }[];
  // The six qualities and what each is for; and what a score is worth in a fight, by the score.
  qualities: { id: string; name: string; rests: string }[]; worth: number[];
  // Each background: what it knows and carries, in a phrase; what it adds to the qualities; the coin it starts with;
  // and the calling it is kept for, if any. Each kind, and what its skill is for.
  backgrounds: { id: string; name: string; kind: string; text: string; qualities: Record<string, number>; coin: number;
    gear: string[]; calling?: string; forms?: { man?: string; woman?: string; neither?: string }; mystical?: true;
    difficult?: string }[];
  // A kind's question for its trades and its life in a sentence (OR-88, OR-90).
  kinds: { id: string; name: string; does: string; asks?: string; life?: string; entry: CatalogEntry;
    difficult?: string }[];
  presets: { id: string; label: string; note: string; members: Member[] }[];
  // Imbar's sky (data/imbar/sky.json): each sign, its month, what is said of those born under it, its stars (x, y,
  // magnitude, colour), the lines between them and the figure it is named for (an SVG path on a field of 100).
  // Its two gifts, both given with it (OR-89, OR-117): each by name, what it is in a sentence, and its rule in plain
  // words.
  // The perks a life may begin with, one of each of the Atlas's five families (see CreationPerks), each as the
  // reference says it.
  // buys: what it buys in play, in the rule's own terms (Creation.buys).
  // begins: the opening a life that takes it begins in, in place of its origin's (StockOpenings.perks).
  // lot: a loadout (Loadouts), of which one is drawn for a life and asked beside the gifts: simple, where a calling
  // that wears cloth alone may draw it; hand: the weapon it puts in hand, whatever the calling's own, by its name.
  perks: { id: string; name: string; line: string; family: string; buys?: string; gives?: string;
    difficult?: string; begins?: string; lot?: 'simple' | 'any'; hand?: string }[];
  // The black cards a life may begin with (the arcana), each by its name, what it is in a line, its gift, its battle
  // technique, its price and its perk in plain words (Charm.told), and its face, a cell of the cards' sheet.
  // A card of the Major Arcana besides (arcanum): its numeral, its face (a painting of the corpus and the card's crop
  // of it: data/arcana/faces.json) and what binds its holder; dealt only where both its halves hold (CardDraw).
  cards?: { id: string; name: string; line: string; gift: string; battle?: string; price: string[]; perk: string;
    figure?: Figure; arcanum?: CardFace }[];
  // The standings a life may begin in (data/standing/standings.json), where the setting offers them: each by
  // name, what it holds and owes in a line and a sentence, the reference's facts of it, and what it carries in hand
  // where that is not the calling's weapon (a commoner's dagger); and the calling it takes in place of the heroic ones,
  // where it names one (the aristocrat's: StandingCallings).
  standings?: { id: string; name: string; line: string; say: string; facts: [string, string][]; carries?: string;
    calling?: string; difficult?: string }[];
  signs: { id: string; name: string; month: string; line: string; stars: number[][]; lines: number[][];
    figure?: string; gifts: { id: string; name: string; text: string; does: string }[]; entry?: CatalogEntry }[];
  campaigns: CampaignChoice[];
}
// What a company would bring, before it sets out.
export interface CompanyView {
  members: { calling: string; practice: string; skills: string[]; gear: string[]; contact?: string;
    requires?: string }[];
  covered: { name: string; who: string[] }[]; missing: string[];
  formed: { name: string; perks: string[] }[]; near: { name: string; needs: string; perks: string[] }[];
}

// Everything the page draws while playing: the place, what has been told, a fight if one is on, and the journal.
export interface Frame {
  title: string; screen: Screen; entries: Entry[];
  // What the page tells now: the present situation and the immediate exchange, chosen by the narrator.
  leaf: Leaf;
  // The question asked from the session's focus (OR-1451): the focus, and while it is a talk, the talk's menu, worked
  // out by the engine for every client (MenuTree.question); the resting scene's menu, its marks, its ways and the
  // books with it, whatever the focus (OR-2803: the frame's one question, no menu of its own).
  question?: Question;
  // The revision of the game its rows are offered at (PlaySession.revision), sent back with the one chosen (at).
  revision?: number;
  combat?: CombatScreen;
  // How a fight began, as it was seen: the moment that started it.
  opening: string[];
  chronicle: { at: string; text: string; detail: string[] }[];
  transcript: Transcript;
  // How long the engine took over it, in milliseconds: the command itself, building the screen, telling it.
  timing?: { engine: number; screen: number; narrative: number;
    // A new game's: the country's texts waited for (read beside the creation pages), drawing its world, and placing
    // its people (reading and starting it).
    texts?: number; draw?: number; place?: number;
    // An act's wait in the host before it began: what was being taken up between frames, given up (EngineTakeUp).
    waited?: number };
  // When no one is left standing: how it came to that, said plainly (see Obituary), and where they lie, for a country
  // begun again to remember.
  ending?: { title: string; lines: string[]; memorial?: Memorial };
  // A journey just made along known ways: where it was going, each leg as it went (where it came, when, how the way
  // was, and anything that came of it), whether it arrived, and why it stopped if it did not.
  travel?: { to: string; arrived: boolean; stopped?: string;
    legs: { place: string; id?: string; at: string; journey: string[]; lines: string[] }[] };
  // Where the company set out for and has not yet come to, held across stops and pages: where, the way on from here
  // leg by leg, and how long (see EngineHost.bound).
  bound?: { id: string; name: string; minutes: number; legs: { way: string; to: string; minutes: number }[];
    toward?: string };
  // The act just done, where it is offered again: held, it is done again ("Long-press again to repeat"); refused: a
  // hand's press of it back to back was not taken (RepeatGuard, OR-2226).
  repeat?: Repeat;
  // The weather and the light of the moment, from the world's state (Atmospheres.of): the hint a client draws and
  // sounds them by, the same for every client.
  atmosphere?: Atmosphere;
  // How what stands out of doors here is seen to stand, from any place of the same arena (SeenAbroad).
  abroad?: Record<string, string>;
  // The episode of the serial the act just done put on (Serials.shown, DR-393), which the client opens.
  serial?: string;
  // The company gathered to rehearse a fight, or the foes it can bring to mind (EngineRehearsal): a frame that has it
  // is read on the company's page. The rehearsal itself is a fight like any other (combat).
  rehearsal?: 'ready' | DreamPage;
}

export type Request =
  | { kind: 'catalog' }
  | { kind: 'setting'; campaign: string }
  // opening: the stock opening the life will be asked to begin in, as set-out's ("none" for none); unsaid, its
  // country's own (StockOpenings.chosen). The origins' openings are told only where none is (Origins.told, OR-8021).
  | { kind: 'world'; seed: string; terrain?: string; opening?: string }
  // The seed a new life's world is drawn from where none is named: the engine's, so that every client's new life
  // begins where the setting says a new life begins (FreshSeeds: the reference game's first town).
  // A new life's seed; one whose first country is a people's own, where a people is asked (FreshSeeds.home).
  | { kind: 'seed'; people?: string }
  // The country a new game will begin in, by the seed it will use, drawn while the title shows, and the start Set out
  // now asks made ready behind it (see EngineForesight); a world asked for by the same seed is that one.
  | { kind: 'ahead'; seed: string }
  // How a new game begins, the first thing asked of it (see FirstChoice): asked before any country is drawn; where a
  // country is kept (its seed), said on the acts that set out, which replace it (OR-1271).
  | { kind: 'beginning'; kept?: string }
  // For automation: answered once nothing is under way (a country drawn ahead, a start made ready: EngineHost.idle).
  | { kind: 'idle' }
  // An episode of the serial, staged moment by moment (SerialStage), the title's own where none is named: a Serial.
  | { kind: 'serial'; id?: string }
  // Making a life, as the engine holds it: where it stands, or a choice at a step and where it then stands (see
  // EngineCreation); and setting out as it stands, the start the page's Begin asks.
  | { kind: 'creation'; step?: import('./creation-flow').CreationChoice; value?: string }
  // rolled: Set out now, the life drawn whole from the flow's own defaults (see EngineCreation.rolled).
  // opening: the stock opening asked for, as begin's (the address's ?stock=, for a tester and the cold-play experiment:
  // OR-2311).
  // origin: the reason for coming an address names (?origin=, a tester's way in), where the country holds it.
  // memorial: who died in the country begun again (Obituary), as begin's.
  | { kind: 'set-out'; apart?: boolean; rolled?: boolean; opening?: string; origin?: string; memorial?: Memorial }
  | { kind: 'preview'; party: Member[]; generated: boolean }
  // apart: the page tells the opening apart, before the first place (see Prologue), and its frame says so.
  // opening: the stock opening asked for ("none" for none); unsaid, a new life's country's own (StockOpenings.chosen).
  | { kind: 'begin'; campaign: string; seed: string; party: Member[]; terrain?: string; origin?: string;
    memorial?: Memorial; apart?: boolean; chain?: string; opening?: string }
  // What Begin will be asked, as the page stands while the player reads it: made ready in advance, and taken up by a
  // Begin asking the same.
  | { kind: 'ready'; campaign: string; seed: string; party: Member[]; terrain?: string; origin?: string;
    memorial?: Memorial; chain?: string; opening?: string }
  // A kept game, with the world it was played in when that is kept apart from it (see KeptGame).
  // apart: as begin's, for a game kept before anything was done in it, which opens as it began.
  // noted: what was done after it was kept, or in a life no game of which is kept yet (saved is then empty).
  | { kind: 'resume'; saved: string; world?: string; apart?: boolean; noted?: string }
  // The page only chooses: what was done is worded by the engine, a way by the label its own screen gave it (the page's
  // words had been kept as the story: the architecture review's H2).
  // hand: pressed by a player's hand, so refused when it repeats the act just answered, back to back, unless again: a
  // repeat meant, sent by the hold the frame asks for it (Frame.repeat, OR-2226).
  // at: the revision of the frame it was chosen in (Frame.revision): one the game has moved on from is not done, and is
  // answered with the frame as it is now (OR-10374).
  | { kind: 'perform'; command: string; at?: number; hand?: boolean; again?: boolean }
  // What the hand or the keys attend to among the rows offered (OR-8430): told to the session's attention, which every
  // client draws; answered with it as it stands. offered: the rows on the screen, by their ids.
  | { kind: 'attention'; event: import('../presentation/attention').AttentionEvent
    | { kind: 'offered'; available: readonly string[] } }
  // The lens the player turned on over the scene, or put away (none): the session's, held across acts, places and a
  // game taken up again, and said in each frame's question (Question.lens, OR-8539).
  | { kind: 'lens'; lens?: import('../presentation/glance-types').Lens }
  // The party's aside opened in play, or put away: while it is open the hex the company is in is laid for it after each
  // frame, and sent by itself (the hex message, EngineHex).
  | { kind: 'hex'; open: boolean }
  // The map opened before its chart has come (the chart message): what the frame last told wants of it, laid now. A
  // ChartSent, or null where there is none.
  | { kind: 'chart' }
  // The map opened under the ground: the floor the company is on, as it knows it, laid out flat (FloorSheet); or null.
  | { kind: 'floor' }
  // A companion's choice in a fight ("ability>target"); none lets them fight this turn on their own.
  | { kind: 'fight'; choice?: string; through?: boolean }
  // Travel along known ways to a place the company knows (see Travel): leg after leg, until it arrives or something
  // wants a decision.
  | { kind: 'travel'; destination: string; at?: number }
  // The stops a journey set out for now would go by (see Itineraries.plan), as Travel goes them: what the map lays for
  // a hex chosen, which no itinerary of the screen's is for (none, where no way there is known).
  | { kind: 'plan'; destination: string }
  // A journey given up.
  | { kind: 'unbind' }
  // An aim followed by the player's choice, by its id; none, and the game follows for them (see Undertakings).
  | { kind: 'checkpoint' }
  // The whole story so far, for the Story page: frames carry only its last entries.
  | { kind: 'story' }
  // The receipts of the commands done in the game in play (MT-24), for automation (OR-91's evidence).
  | { kind: 'receipts' }
  // A fight rehearsed (DR-482): the foes that can be brought to mind (memories), one of them fought (foe:<id>), or the
  // company again (company). Its fight is asked turn by turn as any other's is, by frames; the answer is the frame
  // after it.
  | { kind: 'rehearsal'; move: string }
  // The books' four heroes gathered, in a world of their own, to face what an entry is of (DR-507): asked by a page
  // that plays no game. Answered with where they stand; then a rehearsal's moves: watch, or foe:<entry> to fight it.
  // level: the heroes', as the book reckoned it.
  | { kind: 'trial'; entry: string; level?: number }
  // Whether the page kept the world it was sent (see the saved message): until it says so, the world is sent again.
  | { kind: 'kept'; key: string; ok: boolean }
  // What a developer needs to reproduce what is seen (the oracle, OR-1151): an OracleReport.
  | { kind: 'about' }
  // Who stood across the title, once they have come there (TitleCompany, DR-610): by their pictures' ids. A life made
  // after it is a little likelier to have the face of one of them (EngineCreation.seen); nothing else asks.
  | { kind: 'seen'; sitters: readonly string[] }
  // What is true of this build as it runs (/health: health.html): its stamp and commit, and what the engine caught,
  // pruned and told apart since it began (PlayCensus): an EngineHealth.
  | { kind: 'health' }
  // The game's record (the crystal ball's, OR-1151): the transcript the replay tools read, as JSON (null where no game
  // is in play).
  | { kind: 'record' }
  // Every surface the company could earn, earned at once (Earned.every): the oracle's, and the stage a spec of an
  // earned surface plays on (?earned; compactification, OR-1245). The frame after.
  | { kind: 'earn' };
export interface Envelope { id: number; request: Request }
// A world made ahead that the page fetches for its engine while the engine's script is still being read, and hands to
// it (KeptStart.ready, OR-13225): said by its key as the fetch begins (coming), then the file's bytes, or none where it
// did not come, and the engine fetches it itself. No request: nothing answers it, and no start waits behind it.
export interface Handed { given: string; coming?: true; bytes?: ArrayBuffer }
// What a kept game says about itself on the title: the campaign, where the company is, when, and who.
// ended: the game kept has come to its end (a death, or the campaign's close): the title's Play begins anew.
// seed: the seed a drawn country was drawn from, by which New Game begins in it again or lets it go (FirstChoice.step);
// refused: why this build could not open it, once tried (said on the title, never tried again).
export interface SaveSummary {
  title: string; where: string; when: string; company: string; ended?: boolean; seed?: string; refused?: string;
}
export type Message =
  // at: when the worker took the request up and when it replied, on the shared clock (performance.timeOrigin + now),
  // for whoever measures where an act's settling went (test/input-answered-browser's layers, OR-127); never drawn.
  | { kind: 'reply'; id: number; value?: unknown; error?: string; at?: [number, number] }
  | { kind: 'frame'; frame: Frame; refresh?: 'standing' }
  // The hex the company is in, for the party's aside while it is open (Request hex): never in a frame, which would have
  // waited on it. at: the place the company was at when it was laid, whose frame it goes with; none on no drawn land.
  | { kind: 'hex'; at: string; hex?: import('../presentation/screen-types').HexDrawn }
  // The map's chart, for a life that has the map (EngineChart): never in a frame, which every page would have paid for,
  // the map open or not. It says which frame it goes with.
  | { kind: 'chart'; chart: import('../frame/chart-laid').ChartSent }
  // The game to keep in this browser, once a command is done (sent after its frame, so play does not wait on it):
  // packed small (see SaveCodec), with what the title page says of it.
  // The game kept after a command: its state, and its world the first time it is kept or after it changes.
  // key: the world the state was kept against, which a state is kept beside and no other.
  | { kind: 'saved'; save: string; summary: SaveSummary; key: string; world?: { key: string; text: string } }
  // What was done since the game last kept, sent with the frame, before the game can be (LifeNotes).
  | { kind: 'noted'; note: string; summary: SaveSummary }
  // A game the engine could not keep (it was not kept, and nobody was told: the architecture review's M8): said once
  // while it keeps failing, and tried again (KeepFailure). reason: the error, for the oracle; said: the game's words.
  | { kind: 'unkept'; reason: string; said: string }
  // step: how far through the stage, where it can say (so many of so many parts of the world taken in).
  | { kind: 'progress'; stage: string; step?: [number, number] }
  // The worker alive, each second (the watchdog's, OR-9661): a worker busy or dead sends none.
  | { kind: 'beat'; at: number }
  // A request's passage inside the worker, as it goes (the flight recorder's, OR-9661): b the boundary crossed, at its
  // time on the shared clock; id the request it is of, an act's where several overlap. And what went wrong in the
  // worker that no request answers for (a promise rejected and never caught, a message that could not be read): note.
  | { kind: 'flight'; id: number; b: WorkerBoundary; at: number; note?: string };
// The boundaries a request crosses in the worker (OR-9661): taken up (transport); the host's handling and the session's
// command (runtime); the frame built (projection); the reply sent (transport back).
export type WorkerBoundary = 'received' | 'handle' | 'enact' | 'enacted' | 'project' | 'projected' | 'handled'
  | 'replied' | 'rejection' | 'messageerror';
