import type { CombatEvent, Fighter } from '../model';
import type { Cast, CharmName, SlotName, Step } from '../rules/charms';
import type { MasteryName } from '../rules/masteries';
import type { BoltParts } from './hall-parts';

// A place on the floor of a hall, in squares across and down.
export type Place = readonly [x: number, y: number];
// The floor as it is walked on, told by whoever has it: where a body so wide stands that would be at a place, put out
// of whatever stops it; whether a thing that flies could go straight from one place to another; and how many squares
// there are across and down, where a way is to be found about it. parts: what HallWays has found of it, which is
// long to find in a great hall, kept for the next run there.
export interface Ground { stood(at: Place, round: number): Place; clear(from: Place, to: Place): boolean;
  // stopped: whether a place is within what stops a body.
  stopped?(at: Place): boolean;
  // deep: how far down it is past an edge, where a place is over one, with nothing to stand on.
  deep?(at: Place): number | undefined;
  // Of ground that is higher here and lower there, with sheer edges. high: how high a place is, in squares; treads:
  // whether a body could go straight from one place to another; goes: whether a thing could that is in the air already,
  // and has only to be stopped by no wall; slows: how much of their pace anybody keeps there. Where these are told,
  // clear is whether one could be struck from the other, who may stand higher.
  high?(at: Place): number;
  treads?(from: Place, to: Place): boolean;
  goes?(from: Place, to: Place): boolean;
  slows?(at: Place): number;
  readonly size?: Place; parts?: Parts }
// Which parts of a floor can be stood on, and which can be gone to from each (HallWays).
export interface Parts { fits: Uint8Array; out: Int32Array }
// What a run needs to be told of a hall besides its ground: where whoever plays begins; its doors; and whether all who
// come after the first come in by those, or else anywhere out of sight.
// throws: how many times as many come as elsewhere of those who harm from afar, where all of a place is in reach of
// whoever plays; and each of them by the door that is furthest off.
export interface Hall { start: Place; doors: readonly Place[]; indoors?: true; throws?: number }
// Somebody in the hall: what the rules know of them; where they stand, and how wide they are, from their middle; and
// how far they go in a second. lane: how far to a side of the common way it keeps, across and down, so that many do not
// go in file. wards: how many blows yet do nothing to it. reach: how far off its own blow lands, past the width of
// both, where that is less than most have (HallSpace.blow). slow: how much of its pace is left it, from 0, where
// something has a hold on it; quick: how many times that it goes, as it darts. kind: of a foe; great: a dire rat.
// flung: how far it is thrown in the next tick. to: where one that has a mind of its own would go, or stays: all others
// come after whoever plays. heads: where one goes that would cut them off (HallHunts). cold, slips: how much of its
// pace the cold that is in it leaves it (HallCold), and grease that it stands in (HallGrounds).
export type FoeKind = 'rat' | 'slinger' | 'trapper' | 'archer' | 'ogre' | 'goblin' | 'wolf' | 'zombie' | 'gnoll'
  | 'adept' | 'captain' | 'boar';
export type Missile = 'stone' | 'arrow' | 'spell';
export interface Body { fighter: Fighter; at: Place; round: number; pace: number; lane?: Place;
  wards?: number; reach?: number; slow?: number; quick?: number; kind?: FoeKind; great?: true; flung?: Place;
  to?: Place | 'stays'; heads?: Place; cold?: number | undefined; slips?: number | undefined }
// A spell that goes off by itself (DR-683): how many rounds from one casting to the next; how far it reaches, in
// squares; how far it flies in a second; and at how many foes it goes off at once, if at more than one.
// through: to how many more each goes on, past the first it meets. back: how many squares whoever it meets is thrown.
// times: how often what it does is done to each. wide: how far aside of its way it still meets somebody. cast: how it
// goes off with what is grafted on it.
export interface Slot { ability: string; every: number; reach: number; pace: number; many?: number; through?: number;
  back?: number; times?: number; wide?: number; cast?: Cast }
// A spell let go by the hand and not by itself: so many of it at once, or one sphere of it, that goes so far out.
export interface Signature extends Slot { far: number }
// What that sphere is clothed in, and how it goes: a second one follows it, it draws them in before it goes, or it
// stands for a while (HallSkins).
export type Skin = 'fire' | 'cold' | 'lightning';
export interface Skins { all: readonly Skin[]; goes?: 'follows' | 'draws' | 'stands' }
// What stands in the signature's place, and how that goes there (HallPlaces). large: how far out, one being its own.
export interface Signed { spell: SpellId; sphere: boolean; skins: Skins; large: number }
// How whoever plays stands at a tick: their hit points, of how many; their level, with how many sparks they have toward
// the next and how many it needs; how fast they go; how full their signature is, from 0 to 1; whether they
// bleed; which way from them each pane of force stands that is up; how far round them each missile is
// that circles, from 0 to 1; the balls of fire that roll; all who look like them;
// how many things they have found and not put on; and the spell that is about them, for whoever strikes them.
export interface Standing { tick: number; hp: number; of: number; level: number; got: number; needs: number;
  pace: number; ready: number; bleeds: boolean; panes: readonly number[]; orbs: readonly number[];
  balls: readonly Rolling[];
  likenesses: readonly Likeness[]; things?: number; about?: string }
export interface Rolling { id: number; at: Place; round?: number }
// One who looks like whoever plays: an image, which goes as they do; a likeness that runs and draws foes off; or a
// double that casts.
export interface Likeness { id: string; as: 'image' | 'likeness' | 'double'; at: Place }
// A spell that stands in a slot (HallSlots), by its name in the rules; the missile stands in the first.
// What is thrown, and is drawn as a spell is as it goes off.
export type VesselId = 'oil_flask';
export type SpellId = 'magic_missile' | 'burning_hands' | 'force_shield' | 'flaming_sphere' | 'web' | 'fireball'
  | 'ray_of_frost' | 'scorching_ray' | 'lightning_bolt' | 'cone_of_cold' | 'ice_storm' | 'grease' | 'gust_of_wind'
  | 'acid_arrow' | 'shatter' | 'invulnerability' | 'protection_from_arrows';
// What whoever plays is, by the name of their class in the rules.
export type Calling = 'mage' | 'warrior';
// What one who fights with arms can learn (HallArts).
export type ArmId = 'sweep' | 'seize' | 'planted' | 'headlong' | 'parry';
// What a level is a choice of: one of these spells, or of these arts of arms, some of them learned again; or, of a
// charm, which of these slots it goes to: on the spell that stands there, for good, or alone where none does, each of
// them with a charm of its own where the choice is of the charms, and beside them a spell or two where there are not
// three; or, past the books' last level, one of these masteries. Each is asked for by its number, the slots before the
// spells (HallOffers.chosen).
export interface Offered { spells: readonly (SpellId | ArmId)[]; again?: readonly ArmId[]; charm?: CharmName;
  masteries?: readonly MasteryName[];
  slots?: readonly { slot: SlotName; spell?: SpellId; charm?: CharmName }[] }
// What came of a thing that was picked up: it was put on, set in the socket of a spell, drunk, or kept in the pack.
export type Use = 'worn' | 'set' | 'drunk' | 'kept';
// What a hand does in a tick besides walking. strikes: a blow. signs: the signature, toward a place. sees: how far is
// seen each way from whoever plays, in squares, when that has changed; no spell goes off by itself at what is not seen.
// takes: which of what is offered, and into: the place that was chosen for it, by its number (HallPack.slot).
export interface Hand { strikes?: true; signs?: Place; sees?: Place; takes?: number; into?: number }
// A bolt goes after somebody (to), or straight on (toward). on: what it does when it has come to somebody
// (Charms.next); force: with how much of its spell's. burst: how many squares about whoever it strikes it reaches;
// staying: for how many seconds something of it lies there.
// all: it is one of the signature's, which go all at once.
export interface Bolt { all?: true; id: number; ability: string; to?: string; toward?: Place; at: Place; left: number;
  pace: number; through?: number; back?: number; times?: number; wide?: number;
  met?: string[]; on?: readonly Step[]; force?: number; burst?: number; staying?: number }
// What happened in a tick, for whoever draws it. touches: a spell that stands in a slot has come to somebody, and what
// the rules say next is of that. fans: flames the way one goes. spins and frays: a web is laid, and is gone. gathers,
// hurls, bursts: a ball of fire is gathered in the hand, is thrown, for so many seconds, and has come down. whirls,
// draws, throws, breaks: a sling, a bow or a staff, and its stone, its arrow or its spell (what, ability), which comes
// down so far off, if nothing stops it, and is then in the floor, in what it met, or in whoever it harmed. hangs: it
// stops in the air at a place instead, and drops there. globes: a globe stands about whoever plays, so far off them,
// until a tick; dies: a spell has come to it at a place, from another, and is no more. raises, smites: a club is up,
// and has come down. signs: the signature let go. novas: its sphere goes out of whoever let it go, so far,
// so many seconds after, clothed in what is stacked on it.
// parts: what a bolt is, for its picture (HallParts). stays: something of it lies where it struck, so far about.
// passes: a bolt has come to somebody, and goes on. ends: by a blow or
// a wound, and whose, and how many stood about them. rules: what the rules say of it, as in any fight of the game.
// from: of whom a bolt has gone on, or leapt. learns: a spell. charmed: a charm has gone to a slot, and on the spell
// there. turned: a pane of force has taken a blow from a place; way: where it stands, as an angle; covers: how far to
// either side of that; until: the tick at which it is gone. returns: the blow goes back to whoever struck it, and falls
// on them. cracks: a pane is broken by a blow too heavy for it, which it has taken. gives: as it goes, all that it took
// goes out at once, all round and so far, so many blows of them. masters: a mastery, and what it gives a choice of at
// once. steps, joins: a likeness steps out of whoever plays as an image of theirs is struck, and comes home as one.
// shivers: an image of whoever plays, or a likeness, has been struck and is no more, and how many there are yet.
// shared: a blow has told on another too, who is not whoever plays. lies, finds: a thing of the catalogue (of) is left,
// and what it is worth in gold; and is picked up. ebbs: the
// flames that were to be held for so long are let go now. crouches: a rat is about to spring, or to bite. catches,
// quenched: a foe has begun to burn, and of whom it caught it, if not of a spell; and burns no more, or is down.
// harms: a blow has told on somebody (HallHarms): whose, with what, which way, a length of one, and nowhere for a
// wound; how many points it took, of how many they had, and at the most have; whether they fell by it; and the bolt
// that brought it. flies: one is thrown by a blow (HallThrown), for so many seconds off the floor,
// or along it where they have slipped (low); knocks, slams: it has come against another, or a wall; drops: it has
// come to rest; rises: it is up again.
// descends: one comes down from a gallery, over a wall to its foot, in so many seconds (HallLeaps). jars, shatters:
// where the jars stand (HallJars), and one is broken, by what came so. winds, strokes: a weapon is drawn back, and
// lands so many seconds after (up), and has gone through its arc, from the right of whoever strikes or from their left
// (side); beat: which of three in a row it is; lasts: how long until the next can come. seizes, heaves: somebody is
// taken hold of, for so long, and is thrown by hand. hard: how much of a charge was behind a stroke, to 1
// (HallStance); braces, charges: whoever plays is planted, or has run far enough for a charge, or is so no more;
// circles, circled: a blade is drawn back to go all round, so many times, and has gone; parries: one has turned a
// blow, or a shot; leaps, treads: one leaps, and has come down among them. casts: a spell has gone off by the way of
// its family, and is seen for so long: from a place, or upon one; the way it goes, or the places that its line goes
// by; at whom, if at one; and how far about. ceases: one that lay there is gone, and where the fire came from, if it
// burnt. chills: how deep the cold in somebody is now, three being frozen; and splits: one that was frozen has been
// broken.
// answers: a spell that is always about one goes off at somebody, for a blow.
// springs: a captain leaves the floor, and comes down upon a place after so long, as far about as it is wide (smites);
// thrusts: its elbow goes back, and the point lands after so long (up), the first, the second or the third of them;
// spends: it has reached too far, for so long; guards: it gives ground behind its shield, or does so no more; fends:
// that turns a blow, from a place; aims: it stands side on with its arm back, and lets go after so long; flings: its
// spear is in the air for so long, and then stands in the floor; sticks: it has come down sooner, by
// whoever it met; arms: it has it again.
// lowers: a boar's head goes down, toward whoever it is meant for, so long before it runs; lines: the line that it will
// run along is marked on the floor, so wide to either side, until it does; rushes: it runs, for so long if
// nothing slows it; crashes: it has come to a wall, and is stunned for so long.
export type Happening =
  | { kind: 'looses'; bolt: number; ability: string; by: string; to?: string; toward?: Place; at: Place;
    from?: string; parts: BoltParts; all?: true }
  | { kind: 'signs'; at: Place }
  | { kind: 'novas'; nova: number; at: Place; far: number; after: number; skins: Skins }
  | { kind: 'stays'; bolt: number; ability: string; at: Place; far: number; lasts: number }
  | { kind: 'passes'; bolt: number; on: string; at: Place }
  | { kind: 'lands'; bolt: number; on: string; at: Place }
  | { kind: 'stopped'; bolt: number; by: 'wall' | 'reach' | 'nobody'; at: Place }
  | { kind: 'swings'; who: string }
  | { kind: 'winds'; way: Place; side: 1 | -1; beat: number; up: number; lasts: number; arc: number }
  | { kind: 'strokes'; at: Place; way: Place; side: 1 | -1; beat: number; reach: number; arc: number; met: number;
    hard: number }
  | { kind: 'seizes'; who: string; lasts: number }
  | { kind: 'heaves'; who: string; at: Place; way: Place }
  | { kind: 'binds'; who: string; lasts: number; goes: string }
  | { kind: 'frees'; who: string; burnt?: true }
  | { kind: 'spent'; of: string; burnt?: true }
  | { kind: 'wanes'; of: string }
  | { kind: 'braces'; set: boolean }
  | { kind: 'charges'; set: boolean }
  | { kind: 'circles'; at: Place; up: number; far: number; rounds: number; again: number }
  | { kind: 'circled'; at: Place; far: number; met: number }
  | { kind: 'parries'; who: string; at: Place; way: Place; shot: boolean }
  | { kind: 'leaps'; at: Place; to: Place; lasts: number }
  | { kind: 'treads'; at: Place; far: number; met: number }
  | { kind: 'touches'; ability: string; who: string }
  | { kind: 'fans'; at: Place; way: Place; far: number; lasts?: number; turned?: number }
  | { kind: 'sweeps'; way: Place }
  | { kind: 'ebbs' }
  | { kind: 'spins'; web: number; at: Place; far: number; lasts: number }
  | { kind: 'frays'; web: number; burnt: boolean; from?: Place }
  | { kind: 'casts'; id: number; ability: SpellId | VesselId; at: Place; way?: Place; line?: readonly Place[]; to?: string;
    far: number; lasts: number }
  | { kind: 'ceases'; id: number; ability: SpellId | VesselId; burnt?: Place }
  | { kind: 'chills'; who: string; deep: number }
  | { kind: 'splits'; who: string; at: Place }
  | { kind: 'gathers'; ability: string; lasts: number }
  | { kind: 'hurls'; ball: number; at: Place; to: Place; far: number; lasts: number }
  | { kind: 'bursts'; ball: number; at: Place; far: number; of?: string }
  | { kind: 'trails'; ball: number; from: Place; at: Place; lasts: number }
  | { kind: 'answers'; who: string; on: string; ability: string; from: Place; at: Place }
  | { kind: 'crouches'; who: string }
  | { kind: 'catches'; who: string; from?: string }
  | { kind: 'quenched'; who: string }
  | { kind: 'whirls'; who: string }
  | { kind: 'draws'; who: string }
  | { kind: 'hangs'; stone: number; at: Place }
  | { kind: 'throws'; stone: number; who: string; at: Place; way: Place; what: Missile; far: number;
    ability?: string }
  | { kind: 'globes'; far: number; until: number }
  | { kind: 'dies'; stone: number; ability: string; from: Place; at: Place }
  | { kind: 'breaks'; stone: number; at: Place; in: 'floor' | 'wall' | 'body' }
  | { kind: 'raises'; who: string; at: Place; wide: number }
  | { kind: 'smites'; who: string; at: Place; wide?: number }
  | { kind: 'springs'; who: string; at: Place; to: Place; lasts: number; wide: number }
  | { kind: 'thrusts'; who: string; way: Place; nth: number; up: number; reach: number }
  | { kind: 'spends'; who: string; lasts: number }
  | { kind: 'guards'; who: string; set: boolean }
  | { kind: 'fends'; who: string; from: Place }
  | { kind: 'aims'; who: string; way: Place; up: number }
  | { kind: 'flings'; who: string; at: Place; to: Place; lasts: number }
  | { kind: 'sticks'; who: string; at: Place }
  | { kind: 'arms'; who: string }
  | { kind: 'lowers'; who: string; way: Place; up: number }
  | { kind: 'lines'; who: string; at: Place; to: Place; wide: number; up: number }
  | { kind: 'rushes'; who: string; at: Place; to: Place; lasts: number }
  | { kind: 'crashes'; who: string; at: Place; way: Place; lasts: number }
  | { kind: 'harms'; who: string; by: string; with: string; way?: Place; harm: number; had: number; most: number;
    kills: boolean; bolt?: number }
  | { kind: 'falls'; who: string; at: Place }
  | { kind: 'flies'; who: string; at: Place; way: Place; far: number; lasts: number; low?: true }
  | { kind: 'knocks'; who: string; on: string; at: Place }
  | { kind: 'slams'; who: string; at: Place; way: Place; hard: number }
  | { kind: 'drops'; who: string; at: Place }
  | { kind: 'tumbles'; who: string; at: Place; way: Place; deep: number }
  | { kind: 'sinks'; who: string; at: Place; way: Place; pace: number; deep: number }
  | { kind: 'rises'; who: string }
  | { kind: 'descends'; who: string; from: Place; at: Place; lasts: number }
  | { kind: 'jars'; all: readonly { jar: number; at: Place }[] }
  | { kind: 'shatters'; jar: number; at: Place; way: Place }
  | { kind: 'wards'; who: string; left: number }
  | { kind: 'turned'; who: string; from: Place; pane: number; way: number; covers: number; until: number }
  | { kind: 'returns'; who: string; from: Place; to: Place }
  | { kind: 'cracks'; who: string; pane: number; way: number }
  | { kind: 'gives'; at: Place; far: number; blows: number }
  | { kind: 'steps'; who: string; at: Place; way: Place }
  | { kind: 'joins'; who: string; at: Place }
  // A sphere that went round whoever plays has taken a blow, and is gone.
  | { kind: 'absorbs'; at: Place; on: string }
  | { kind: 'shivers'; who: string; at: Place; left: number }
  | { kind: 'shared'; who: string; at: Place }
  | { kind: 'leaves'; spark: number; at: Place }
  | { kind: 'comes'; spark: number; to?: string }
  | { kind: 'level'; level: number; offers?: Offered }
  | { kind: 'learns'; spell: SpellId | ArmId }
  | { kind: 'masters'; mastery: MasteryName; offers?: Offered }
  | { kind: 'charmed'; charm: CharmName; slot: SlotName; spell?: SpellId }
  | { kind: 'lies'; thing: number; of: string; name: string; value: number; at: Place }
  | { kind: 'finds'; thing: number; of: string; name: string; use: Use }
  | { kind: 'ends'; by: 'wound' | 'blow' | 'won'; who?: string; about: number }
  | { kind: 'rules'; event: CombatEvent };
export type Harms = Extract<Happening, { kind: 'harms' }>;
export type Receipt = Happening & { tick: number };
