// What a world is of (OR-10482): who and what there is, the relations and measures it may hold facts of, the questions
// asked of them, and who is seen only by some. It is all that World and its solver read of what is declared, and the
// values they are asked and changed by are here with it. This file imports nothing (test/language-alone). A Kyr Module
// is one, with its rules, acts, aims and words besides (module.ts); one made by hand or by a generator serves as well.
// Its lists may grow and are never otherwise changed: an index of one is made again when its length is not what it was.
// A relation the world computes (within, sees, distinct: ComputedRelations) is declared as any other, to be asked.
export interface WorldDefinition {
  entities: Entity[]; relations: Signature[]; measures: Signature[]; queries: Query[];
  // Who and what is seen only by some: each entity's condition, ?viewer being whoever is looking (Person … Seen when).
  seen?: Record<string, Predicate>;
  // The kinds of thing there are, where they are listed: who or what comes in play is of one of them (Introduced).
  kinds?: string[];
  // A measure nobody set, reckoned by whoever made the world when it is asked for (the hours between two places of a
  // country: OR-11294); nothing where they have no answer, and it reads 0 as any measure not set does. It is no fact
  // of the world: it wakes nothing, and is not described, compared or kept with it.
  reckoned?: (call: Call) => number | undefined;
}
export interface WorldState {
  relations: Call[];
  measures: { call: Call; value: number }[];
}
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
  | { kind: 'decrease'; call: Call; value: Value; toNothing?: boolean }) & { when?: Predicate; makes?: Making };
// makes: who and what comes into the world with the change, as itself (Make { … }: Makings), where the change counts
// how often it has: each by a name of the making's own (`+shelter`), which is no one's id, and the facts of them.
export interface Making { entities: Entity[]; changes: Change[] }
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
  // Which side a passage's second place lies on from its first (north, north-east), where the way itself says one: how
  // a plan is drawn, and nothing of play.
  runs?: string;
  // What a law says of every way of the places under it, in a Passage's own words (OR-10605): lowered into those ways
  // once a module's files are joined (WayLaws), and gone from then on. falls: one way down, but while `unless` holds.
  law?: { falls?: { unless?: Predicate }; needs?: string[]; openings?: { when: Predicate; shut?: string }[];
    into?: { needs: string[]; to?: string; kind?: string; id?: string } };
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
export interface EventLine { text: string; by?: string }
