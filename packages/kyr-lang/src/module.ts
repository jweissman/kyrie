// of: a receipt read (`done(mend_roof)`): the act whose success it is, the call its lowering (done_mend_roof()).
export interface Call { kind: 'call'; name: string; args: string[]; of?: string; ofRule?: string }
export type NumberValue = { kind: 'number'; value: number } | { kind: 'deem'; expression: string };
export type Value = NumberValue | Call | Arithmetic | Count;
// How many ways a condition holds as it is read: count(memberOf(?m, party)) (HTH-06). Its variables are its own, but
// for any bound around it.
export interface Count { kind: 'count'; of: Predicate }
// A sum, difference or product of values, worked out when it is read.
export interface Arithmetic { kind: 'arith'; op: '+' | '-' | '*' | '/' | 'min' | 'max'; left: Value; right: Value }
export type Predicate = Call | { kind: 'boolean'; value: boolean }
  | { kind: 'not'; value: Predicate }
  | { kind: 'and' | 'or'; left: Predicate; right: Predicate }
  | { kind: 'compare'; operator: '>=' | '<=' | '>' | '<' | '==' | '!='; left: Value; right: Value };
// when: a change made only where its guard holds (`If lit(lamp), Assert seen(actor, door).`: OR-1333, AU-57), read
// against the world as it was before any of its consequence's changes, which are one moment (World.due). A guarded
// change is still one the act may make, so whatever reads what an act may write reads it as it reads any other.
export type Change = ({ kind: 'assert'; call: Call } | { kind: 'retract'; call: Call }
  | { kind: 'set'; call: Call; value: Value }
  | { kind: 'increase'; call: Call; value: Value }
  // toNothing: by so much, or to nothing if there is less (a debt of one pain paid with six: A Winter in Carth's 2).
  | { kind: 'decrease'; call: Call; value: Value; toNothing?: boolean }) & { when?: Predicate };
export type PlaceKind = 'plane' | 'region' | 'settlement' | 'wilderness' | 'site' | 'building' | 'level' | 'room';
export type MovementMode = 'walk' | 'enter' | 'leave' | 'ascend' | 'descend' | 'travel' | 'cross_plane';
// Whether a place is under the sky, under a roof or under the ground: what can be seen and felt there of the weather
// and the day.
// Elsewhere: a place out of the world (a plane, a dream) with no sky over it and no hour told in it.
export type Shelter = 'outdoors' | 'indoors' | 'underground' | 'elsewhere';
// depth: storeys under the ground, as its author says (see Passages.depth).
export interface PlaceDefinition { kind: PlaceKind; parent?: string; grid?: [number, number]; shelter?: Shelter;
  depth?: number }
export interface ExitDefinition {
  passage?: string; origin: string; destination: string; mode: MovementMode; door?: string; knowledge?: string;
}
export interface Entity {
  creatureId?: string; id: string; type: string; name: string; space?: PlaceDefinition; exit?: ExitDefinition;
  effect?: string;
  // A warning, onslaught or plea that carries its voices into a rule through a bound fact.
  lines?: EventLine[];
  // What a place is called by a company that does not know the fact naming it ("a lone tower").
  alias?: { name: string; until: string };
  // Who a person is, where their name is said with it ("Garth, shepherd": shepherd), as their author gave it.
  role?: string;
  // Who someone is while something holds, the first that does, instead of who they are otherwise (role: what of that
  // name says who they are, as above; none for a name that is the whole of it).
  roles?: { name: string; when: Predicate; role?: string }[];
}
// A measure may say the most it can be (Measure fondness(group) at most 10): a change past it stops there. A
// relation may name the part each argument plays (roles), the same length as its types.
// private: its schema keeps it as bookkeeping (Relation tried(group) private.): a change of it is never told, and the
// continuity census counts it silent by that declaration (ConsequencePolicy; OR-8131).
export interface Signature {
  name: string; types: string[]; exclusive: boolean; most?: number; roles?: string[]; private?: true;
}
export interface Query { name: string; parameters: { name: string; type: string }[]; body: Predicate }
export interface VerbDeclaration {
  name: string; parameters: { name: string; type: string }[]; phrase: string; lowering: Change;
}
export interface Operator {
  // Its one identity, an Action's or a Topic's (ActionIdentities, OR-7968): what a receipt and an event record it
  // by, whatever the installation stores or shows it as. A grounded act keeps its schema's.
  identity?: import('./action-identity').ActionIdentity;
  searchPlace?: string;
  report?: string; seen?: string; speaker?: string; movement?: ExitDefinition;
  // Said to whichever person one of its parameters binds (`Speaker recruit.`, recruit a parameter: OR-9500): a word of
  // the rules said in that person's talk, its grounding spoken with them (its speaker), as an authored act said to one
  // person is. The schema names the parameter; only a grounded act has a speaker.
  addressee?: string;
  // Written as a Topic: something to be asked of its speaker, who is someone to talk to for it. An action merely
  // spoken by someone (Speaker) does not make them so: a dog run down had become "Talk to Admiral" (Fair Weather's
  // friction 14, FWR-14).
  topic?: boolean;
  // A topic asked once more (WorldConstructs.recall): the question it asks again, by its id. What a client knows a
  // question asked again by, never its id's suffix (OR-5201).
  recalls?: string;
  // What is told when it does not come off (a check failed): Otherwise "The goblins laugh at you.".
  otherwise?: string;
  // What cannot be undone by it, said before it is done: the page asks first (Grave "…").
  grave?: string;
  // How it is taken, where not by a tap (Press hold. or Press long.).
  press?: 'hold' | 'long';
  // The question a topic answers (Topic … answering q): offered once q has been put, and one answer only.
  answers?: string;
  parameters?: { name: string; type: string }[];
  actor?: string; schema?: string; bindings?: Record<string, string>;
  id: string; name: string; description: string; requires: Predicate;
  success: Change[]; failure: Change[]; cost: number; time: number; resolve?: Call;
  // As many watches as this comes to as it is begun (Time travelTime(way), Time crossing(way) + 2: M19-96).
  duration?: Value;
  // Less than a watch, in minutes (Time 2 minutes): minutes add up, and every ten of them is a watch passed.
  minutes?: number;
  // Until an hour of the clock, the next time it comes round or on a day (Time until day 2 hour 6): see ActionTime.
  until?: { hour: number; day?: number };
  // Words told in place of its Result (or, failed, its Otherwise) while something holds: the first that does.
  told?: { text: string; when: Predicate; failed?: boolean }[];
  // What it is called while something holds, in place of its label: the first that does (`Called "…" when …`).
  called?: { text: string; when: Predicate }[];
  // An activity that something can interrupt: its time passes a watch at a time, and it stops when this comes to
  // hold (having not held when it began) or something happens where the company is. Its success changes apply only
  // if it runs its course; if it is interrupted, its failure changes apply instead.
  interrupt?: Predicate;
  // A watchful activity also stops when anyone comes or goes where the company is, or what it sees there changes.
  watchful?: boolean;
  // What holds while its time passes, and not after: a night's sleep is asleep(actor) while it lasts, so a rule for a
  // company awake at midnight does not fire in it and is not told on waking (The Lull's F2, LUL-02).
  meanwhile?: Call[];
  // The senses what comes of it reaches the company by (`Perceived by sound and touch.`; OR-4920): its Result is told
  // only where the company has one of them, as a place's lines are (in the dark, all but sight). None said, it is told
  // as it always was: the doer knows what it did.
  perceived?: Sense[];
}
export interface Pursuit {
  id: string; actor: string; label?: string; priority: number; when: Predicate; target: Predicate;
  // The actions the actor may use in this pursuit, beyond those its own declaration gives it.
  using?: string[];
  // How many ways ahead they plan for it, where their own declaration says fewer (QTC-A31).
  planning?: number;
}
// within: anywhere inside an area (a city, a country), for what is said there (a Rule or an Event), which waits for
// the company to be there.
export type Anchor = 'at' | 'near' | 'beside' | 'within';
export interface EventLine { text: string; by?: string }
export interface WorldRule {
  id: string; when: Predicate; effects: Change[]; say?: string; place?: string; anchor?: Anchor;
  // What it says each time after the first the company hears it (see CampaignTick.fire).
  again?: string;
  // What it says each time after that, in turn, and then from its again round once more (QTC-A35).
  then?: string[];
  // A fact its words teach whoever hears them: known, as witnessed, when the company perceives them.
  teaches?: string;
  // Each part of an Event has its own speaker or is narration. The first speaker is the source of testimony.
  lines?: EventLine[];
  by?: string;
  // Read again once the rules of the moment have run: a way's opening (see WorldConstructs.opening).
  upkeep?: boolean;
  // Read only once the rules of the moment have run: what follows on from them (the next matter taken up, once what
  // came of the last has been said: see Occasions).
  late?: boolean;
  // Said only where the company hears it, and until then not done but held as news: a promise's line, for the one it
  // was made to (see Promises.lower).
  held?: boolean;
  // Written `heard at` (or near, beside, within): only its words are anchored. It happens wherever the company is, and
  // is told only to a company there as a witness, the lint not advising on it: a surveyor's verdict at the landing is
  // given whether anyone is on the landing or not (QTC-A18, BOF-07: each such beat had been two rules and a latch).
  heard?: boolean;
  // Of a module that says Rules settle: in a watch it is asked again while any rule writes, to the pass's fixed point,
  // whatever the order it is declared in; every other rule is asked once a pass, in order (OR-7793).
  settles?: boolean;
}
// What an observation tells of: what a place is (a fixture, the default), a part worth a closer look (a feature),
// evidence of something (a sign), the sky (weather), the passing life of the place (ambience), something happening
// (an event), or a discovery that deserves the page to itself (a revelation).
// A reading is what something written says (a tally, a tablet): what it teaches is the writing's account, not seen.
// Hearsay is talk overheard where someone is (the brothers gone up the hill, as the taproom has it): what it teaches is
// heard there, not seen. A sound, or what is felt, is perceived in the dark as well as in the light.
export type Aspect = 'fixture' | 'feature' | 'sign' | 'weather' | 'ambience' | 'event' | 'revelation' | 'reading'
  | 'hearsay' | 'sound' | 'felt';
// How a line reaches the company (doc/design/direction-2026-11-29-senses.md (archived: docs-prune-2026-12-28)): beyond
// is a sense past the five (a ward
// felt by the arcane).
export type Sense = 'sight' | 'sound' | 'smell' | 'touch' | 'taste' | 'beyond';
export interface Observation {
  id: string; place: string; anchor?: Anchor; when: Predicate; text: string; teaches?: string;
  // Beside a way: the end of it it is told from, if only one (a guard who stands on this side).
  from?: string;
  // The entity described, which is not perceived while the company has not noticed it.
  about?: string;
  aspect?: Aspect;
  // A capability someone in the company must bring to notice it at all (lore, stonework, woodcraft).
  by?: string;
  // The sense it reaches the company by, where its author says (by smell): see Senses.
  sense?: Sense;
  // How hard it is to notice (a difficulty: dc_fair): told only where the company's watch meets it (OR-4912).
  against?: string;
  // Another observation it is told in place of, while it holds (see Superseded): lowered as the module is joined.
  instead?: string;
  // A part of a view from up high, as its generator says it (ObservationView, OR-5204).
  view?: ObservationView;
}
// A sight round the compass (bearing and reach as written: north_east, near, off, far, glass; and what is seen), a
// place known by its look (its name), the way to it, or what lies beyond a march, each in the view's own words.
export type ObservationView = { part: 'sight'; bearing: string; reach: string; seen: string }
  | { part: 'known'; name: string } | { part: 'way'; way: string } | { part: 'beyond'; beyond: string };
// toward: whom or where the aim is pursued at, as its author says (Objective … toward keeper "…"): the page leads
// there and to nothing else its words name (see Stakes.named).
// route: where a way toward it leads until the company is there or at what it is toward (toward crypt by yard: the
// churchyard is gone to, and the crypt under it found from there).
export interface Objective { id: string; when: Predicate; text: string; toward?: string[]; route?: string }
// A role while something holds; whole, what they are called instead of their name and role ("Known as").
export interface Person { role?: string; roles?: { role: string; when: Predicate; whole?: boolean }[];
  // Set where it stands as a device (Device turret.), not met as a creature of a kind (Species wolf.): a claim the
  // host's catalog checks (src/campaign/cast.ts).
  device?: boolean;
  id: string; name: string;
  place?: string; raceId?: string; classId?: string;
  // Where and when one declared nowhere comes into the story (Arrives at … when …).
  arrives?: { place: string; when: Predicate };
  level: number; actions: string[]; horizon?: number;
  // creature: constraints for the Deem creature generator; count: how many creatures the group has (default 1);
  // names: what each of them is called, in order.
  creature?: Record<string, string | number>; count?: number; names?: string[]; wants?: string[];
  authored?: string[]; professionId?: string; backgroundId?: string; traits?: string[]; gear?: string[];
  // An Orsino aspect (agile, venomous) or undead template (skeletal, spectral) the creature has (see CreatureVariants).
  aspect?: string; template?: string;
  // What makes it other than its kind besides, one of each axis (an old great rat: see CreatureVariants.variations).
  variations?: string[];
  // Seen only by a viewer for whom this holds (?viewer is whoever is looking).
  seen?: Predicate;
  // The persona words the author gives them, each graded 1 to 6 (Persona wit 6.): the person template draws the rest.
  persona?: Record<string, number>;
  offers?: { kind: string; text: string; fee: number }[]; sells?: { what: string; fee: number; stock: number }[];
  // What the person will pay for each kind of thing brought to them.
  buys?: { what: string; fee: number }[] }
// most: of as many as are chosen for it, from size to most (Company party "You" of 1 to 3): see ModuleBundle.sized.
export interface CompanyDeclaration { id: string; name: string; size: number; place: string; most?: number }
export interface Module {
  people?: Person[];
  observations?: Observation[];
  company?: CompanyDeclaration;
  objectives?: Objective[];
  rules?: WorldRule[];
  pursuits?: Pursuit[];
  id: string; name: string; description: string; kinds: string[]; entities: Entity[];
  relations: Signature[]; measures: Signature[]; queries: Query[]; initial: Change[];
  verbs?: VerbDeclaration[];
  goal: Predicate; actions: Operator[]; budget: NumberValue;
  // Its rules settle within a watch (Rules settle): marked on each as it is made one module (ModuleMade), and on
  // every rule of a module of several files where any of them says it (ModuleBundle.joined; OR-8052).
  settles?: boolean;
  // The land of each region with one, by the region's id: what its map is drawn from.
  charts?: Record<string, LandChart>;
  // The kinds of thing and of creature the module declares for itself (see LocalKinds).
  catalog?: import('./vocabulary').KindsMade;
  // Who and what is seen only by some: each entity's condition, ?viewer being whoever is looking (Person … Seen when).
  seen?: Record<string, Predicate>;
  // Each high-level declaration (a Route, a Promise, an Occasion) as written, beside what it was lowered into: for
  // the tools, never the runtime, and never saved (MT-30; see SemanticRecords).
  semantic?: import('./semantic-record').SemanticRecord[];
  // The situations of the library it stages, as written (see Stagings): installed after it, its roles bound.
  stagings?: import('./stagings').StagingSpec[];
  // Where each name it declares was declared in the text it was parsed from: a parse's, for the symbol table (see
  // DeclarationSites); a module joined of several files, or installed, has none.
  sites?: import('./declaration-sites').Sites;
  // Its references to acts as it was made, each bound to the module's own act or left to its installation to bind
  // (ActionIdentities, ActionBinding; OR-7968); a module joined of several files keeps every file's.
  bound?: import('./action-identity').BoundReferences;
  // The adventure's own specs, as written (Spec …: see AdventureSpecs), for its runner; nothing installs them.
  specs?: import('./adventure-specs').AdventureSpec[];
  // The openings its specs begin from (Opening …), kept beside them; nothing installs them either.
  openings?: import('./adventure-specs').SpecOpening[];
}
// A region's land for its map: each cell's cover in one string (row by row), the cells of its rivers, of each road
// (by its way), of each part of its wild country (by room), the cell of each place on it, and what its names mean.
export interface LandChart {
  width: number; height: number; cover: string; rivers: number[][]; roads: Record<string, number[]>;
  parts: Record<string, number[]>; places: Record<string, number>; glosses?: Record<string, string>;
  // What each site is (a cave, a barrow, a ruin, a tower), as the generator made it: the map's sign for it, which it
  // had guessed from words in the place's name.
  kinds?: Record<string, string>;
  // What each other place on it is, by where it stands, for the map's sign (a way into wild country, a grove, a tarn,
  // a ford, a march-stone, the gate of a province): the world's word, never read from the place's name.
  signs?: Record<string, string>;
  // How a site of a plan with shapes stands (a round tower, a square, a half-fallen): its shape as generated.
  forms?: Record<string, string>;
  // Where each river rises, above where it is a river: drawn on the map, nothing else (see Drainage.spring).
  springs?: number[][]; falls?: number[];
  // An authored region's: the cells of each of its stretches of country, settlements and sites (see AuthoredLand).
  blocks?: Record<string, number[]>;
  // Where along each road its way room stands (its crossing, or its middle: see RegionRoads.room), the cell a company
  // on the road is at.
  rooms?: Record<string, number>;
  // The place on it that each site's ground is, by the site: where its door opens on the country.
  grounds?: Record<string, string>;
}
export interface WorldState {
  relations: Call[];
  measures: { call: Call; value: number }[];
}
export interface Instance { module: Module; world: WorldState; budget: number }
