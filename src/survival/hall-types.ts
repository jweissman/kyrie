import type { CombatEvent, Fighter } from '../model';
import type { Cast, CharmName, SlotName, Step } from '../rules/charms';
import type { Coat, Substance } from '../rules/coats';
import type { MasteryName } from '../rules/masteries';
import type { GreatName, SignatureName } from '../rules/signatures';
import type { VirtueName } from '../rules/virtues';

// A place on the floor of a hall, in squares across and down.
export type Place = readonly [x: number, y: number];
// The floor as it is walked on, told by whoever has it: where a body so wide stands that would be at a place, put out
// of whatever stops it; whether a thing that flies could go straight from one place to another; and how many squares
// there are across and down, where a way is to be found about it. parts: what HallWays has found of it, which is
// long to find in a great hall, kept for the next run there.
export interface Ground { stood(at: Place, round: number): Place; clear(from: Place, to: Place): boolean;
  readonly size?: Place; parts?: Parts }
// Which parts of a floor can be stood on, and which can be gone to from each (HallWays).
export interface Parts { fits: Uint8Array; out: Int32Array }
// What a run needs to be told of a hall besides its ground: where whoever plays begins; its doors; and whether all who
// come after the first come in by those, or else anywhere out of sight.
export interface Hall { start: Place; doors: readonly Place[]; indoors?: true }
// Somebody in the hall: what the rules know of them; where they stand, and how wide they are, from their middle; and
// how far they go in a second. lane: how far to a side of the common way it keeps, across and down, so that many do not
// go in file. wards: how many blows yet do nothing to it. reach: how far off its own blow lands, past the width of
// both, where that is less than most have (HallSpace.blow). slow: how much of its pace is left it, from 0, where
// something has a hold on it; quick: how many times that it goes, as it darts. kind: of a foe; great: a dire rat.
// flung: how far it is thrown in the next tick. to: where one that has a mind of its own would go, or stays: all others
// come after whoever plays. heads: where one goes that would cut them off (HallHunts). cold, slips, stiff: how much of
// its pace the cold that is in it leaves it (HallCold), and grease that it stands in (HallGrounds), and spilt oil.
export type FoeKind = 'rat' | 'slinger' | 'trapper' | 'archer' | 'ogre' | 'goblin' | 'wolf' | 'zombie' | 'gnoll'
  | 'adept';
export type Missile = 'stone' | 'arrow' | 'spell';
export interface Body { fighter: Fighter; at: Place; round: number; pace: number; lane?: Place;
  wards?: number; reach?: number; slow?: number; quick?: number; kind?: FoeKind; great?: true; flung?: Place;
  to?: Place | 'stays'; heads?: Place; cold?: number | undefined; slips?: number | undefined; stiff?: number | undefined }
// A spell that goes off by itself (DR-683): how many rounds from one casting to the next; how far it reaches, in
// squares; how far it flies in a second; and at how many foes it goes off at once, if at more than one.
// through: to how many more each goes on, past the first it meets. back: how many squares whoever it meets is thrown.
// times: how often what it does is done to each. wide: how far aside of its way it still meets somebody. cast: how it
// goes off with what is grafted on it.
export interface Slot { ability: string; every: number; reach: number; pace: number; many?: number; through?: number;
  back?: number; times?: number; wide?: number; cast?: Cast }
// A spell let go by the hand and not by itself: so many bolts of it at once, over so much of a turn. near: how near one
// is thrown back who is met by none of them. seeks: each goes after a foe of its own, as far as there are so many, and
// not straight on. fills: for how many seconds all that whoever plays gathers by their virtues is full. here: a ball of
// it comes down about whoever plays, and not where they point.
export interface Signature extends Slot { many: number; spread: number; near?: number; seeks?: boolean; fills?: number;
  here?: boolean }
// A virtue of whoever plays, and how far what it gathers has come, from 0 to 1 (HallVirtues).
export interface Leant { virtue: VirtueName; part: number }
// How whoever plays stands at a tick: their hit points, of how many; their level, with how many sparks they have toward
// the next and how many it needs; how fast they go; how full their signature is, from 0 to 1; the
// great spell that they have, and how full the second ring is, which lets it go; whether they
// bleed; which way from them each pane of force stands that is up; the balls of fire that roll; the likenesses of them
// there are, and how many mirror images stand about them; how many things they have found and not put on; and what
// their virtues have gathered.
export interface Standing { tick: number; hp: number; of: number; level: number; got: number; needs: number;
  pace: number; ready: number; great?: { spell: GreatName; part: number }; bleeds: boolean; panes: readonly number[];
  balls: readonly Rolling[];
  likenesses: readonly Likeness[]; images: number; things?: number; leant?: readonly Leant[] }
export interface Rolling { id: number; at: Place }
// One who looks like whoever plays: a likeness that runs and draws foes off, or a double that casts.
// faces: which way it looks, as an angle, where that is not the way it goes.
export interface Likeness { id: string; as: 'likeness' | 'double'; at: Place; faces?: number }
// A spell that stands in a slot (HallSlots), by its name in the rules; the missile stands in the first.
export type SpellId = 'magic_missile' | 'burning_hands' | 'force_shield' | 'flaming_sphere' | 'web' | 'fireball'
  | 'invulnerability' | 'protection_from_arrows'
  | 'ray_of_frost' | 'scorching_ray' | 'lightning_bolt' | 'cone_of_cold' | 'ice_storm' | 'grease' | 'gust_of_wind'
  | 'acid_arrow' | 'shatter';
// What is spilt upon the floor, so far about and for so many seconds; and what it lays on whoever goes through it.
export interface Poured { at: Place; far: number; lasts: number; coat: Coat }
// What one thing makes and another uses (HallJoins): something that lies on a foe, or a heap of them. makes: the one on
// offer makes it, and the one that whoever plays has uses it; or else the other way about. carries: it carries it on.
export interface Works { with: SpellId; of: Substance | 'heap'; makes?: true; carries?: true }
// Which slot a spell would stand in, and instead of which other, if the slot is not free.
export interface Goes { slot: SlotName; instead?: SpellId }
// What a level is a choice of: one of these spells; or, of a charm, which of these slots it goes to: on the spell that
// stands there, for good, or alone where none does; or one of these virtues, or signatures; or, past the books' last
// level, one of these masteries. goes: where each of the spells would go; works: with what of one's own each of them
// works.
export interface Offered { spells: readonly SpellId[]; charm?: CharmName; masteries?: readonly MasteryName[];
  virtues?: readonly VirtueName[]; signatures?: readonly SignatureName[];
  slots?: readonly { slot: SlotName; spell?: SpellId }[]; goes?: readonly Goes[];
  works?: readonly (Works | undefined)[] }
// What came of a thing that was picked up: it was put on, set in the socket of a spell, drunk, or kept in the pack.
export type Use = 'worn' | 'set' | 'drunk' | 'kept';
// What is let go by the hand that is not every missile at once (HallCalled): a signature or a great spell; toward
// where; and what the virtues change of it, as they have it of a Signature.
export interface Called { what: SignatureName | GreatName; to: Place; here?: boolean; seeks?: boolean }
// What a hand does in a tick besides walking. strikes: a blow. signs: the signature, toward a place. sees: how far is
// seen each way from whoever plays, in squares, when that has changed; no spell goes off by itself at what is not seen.
// takes: which of what is offered. great: that is to be the great spell and not the signature; lets: what it comes to.
export interface Hand { strikes?: true; signs?: Place; great?: true; lets?: Called; sees?: Place; takes?: number }
// A bolt goes after somebody (to), or straight on (toward). on: what it does when it has come to somebody
// (Charms.next); force: with how much of its spell's. carries: what it has on it of whoever it came to last.
export interface Bolt { id: number; ability: string; to?: string; toward?: Place; at: Place; left: number;
  pace: number; through?: number; back?: number; times?: number; wide?: number;
  met?: string[]; on?: readonly Step[]; force?: number; carries?: readonly Coat[] }
// What happened in a tick, for whoever draws it. touches: a spell that stands in a slot has come to somebody, and what
// the rules say next is of that. fans: flames the way one goes. spins and frays: a web is laid, and is gone. gathers,
// hurls, bursts: a ball of fire is gathered in the hand, is thrown, for so many seconds, and has come down. whirls,
// draws, throws, breaks: a sling, a bow or a staff, and its stone, its arrow or its spell (what, ability), which comes
// down so far off, if nothing stops it, and is then in the floor, in what it met, or in whoever it harmed. hangs: it
// stops in the air at a place instead, and drops there. globes: a globe stands about whoever plays, so far off them,
// until a tick; dies: a spell has come to it at a place, from another, and is no more. raises, smites: a club is up,
// and has come down. signs: the signature let go. passes: a bolt has come to somebody, and goes on. ends: by a blow or
// a wound, and whose, and how many stood about them. rules: what the rules say of it, as in any fight of the game.
// from: of whom a bolt has gone on, or leapt. learns: a spell. charmed: a charm has gone to a slot, and on the spell
// there. turned: a pane of force has taken a blow from a place; way: where it stands, as an angle; covers: how far to
// either side of that; until: the tick at which it is gone. returns: the blow goes back to whoever struck it, and falls
// on them. cracks: a pane is broken by a blow too heavy for it, which it has taken. gives: as it goes, all that it took
// goes out at once, all round and so far, so many blows of them. masters: a mastery, and what it gives a choice of at
// once; leans: a virtue, and what it gives a choice of; keeps: a signature. steps, joins: a likeness steps out of
// whoever plays as an image of theirs is struck, and comes home as one. shared: a blow has told on another too, who is
// not whoever plays. lies, finds: a thing of the catalogue (of) is left, and what it is worth in gold; and is picked
// up. ebbs: the flames that were to be held for so long are let go now. crouches: a rat is about to spring, or to bite.
// catches, quenched: a foe has begun to burn, and of whom it caught it, if not of a spell; and burns no more, or is
// down. harms: a blow has told on somebody (HallHarms): whose, with what, which way, a length of one, and nowhere for a
// wound; how many points it took, of how many they had, and at the most have; whether they fell by it; and the bolt
// that brought it. flies: one is thrown by a blow (HallThrown), for so many seconds off the floor; knocks, slams: it
// has come against another, or a wall; drops: it has come to rest; rises: it is up again. leaps: one comes down from a
// gallery, from over a wall to its foot, in so many seconds (HallLeaps). jars, shatters: where the jars stand
// (HallJars), and one is broken, by what came so. casts: a spell has gone off by the way of its family, and is seen for
// so long: from a place, or upon one; the way it goes, or the places that its line goes by; at whom, if at one; and how
// far about. ceases: one that lay there is gone, and where the fire came from, if it burnt. chills: how deep the cold
// in somebody is now, three being frozen; and splits: one that was frozen has been broken. coats: so much of a
// substance lies on a foe now, which came first of one thing (from), and was laid, worked in or passed on by another
// (by). lifts: it is gone, and nothing came of it. blasts: it has gone off, with all that was laid, so far about; from:
// whose it was; by: what set it off. after: of a harm, what had driven or held together whoever it fell on, where that
// was something else.
export type Happening =
  | { kind: 'looses'; bolt: number; ability: string; by: string; to?: string; toward?: Place; at: Place;
    from?: string }
  | { kind: 'signs'; at: Place; what?: SignatureName | GreatName }
  | { kind: 'passes'; bolt: number; on: string; at: Place }
  | { kind: 'lands'; bolt: number; on: string; at: Place }
  | { kind: 'stopped'; bolt: number; by: 'wall' | 'reach' | 'nobody'; at: Place }
  | { kind: 'swings'; who: string }
  | { kind: 'touches'; ability: string; who: string }
  | { kind: 'fans'; ability?: string; at: Place; way: Place; far: number; lasts?: number; turned?: number }
  | { kind: 'sweeps'; way: Place }
  | { kind: 'ebbs' }
  | { kind: 'spins'; web: number; at: Place; far: number; lasts: number }
  | { kind: 'frays'; web: number; burnt: boolean; from?: Place }
  | { kind: 'casts'; id: number; ability: SpellId | GreatName; at: Place; way?: Place; line?: readonly Place[]; to?: string;
    far: number; lasts: number }
  | { kind: 'ceases'; id: number; ability: SpellId | GreatName; burnt?: Place }
  | { kind: 'chills'; who: string; deep: number }
  | { kind: 'splits'; who: string; at: Place }
  | { kind: 'gathers'; ability: string; lasts: number }
  | { kind: 'hurls'; ball: number; at: Place; to: Place; far: number; lasts: number; above?: true }
  | { kind: 'bursts'; ball: number; at: Place; far: number }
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
  | { kind: 'smites'; who: string; at: Place }
  | { kind: 'coats'; who: string; of: Substance; laid: number; from: string; by: string }
  | { kind: 'lifts'; who: string; of: Substance; by: string }
  | { kind: 'blasts'; who: string; of: Substance; laid: number; from: string; by: string; at: Place; far: number }
  | { kind: 'harms'; who: string; by: string; with: string; way?: Place; harm: number; had: number; most: number;
    kills: boolean; bolt?: number; after?: string }
  | { kind: 'falls'; who: string; at: Place }
  | { kind: 'flies'; who: string; at: Place; way: Place; far: number; lasts: number }
  | { kind: 'leaps'; who: string; from: Place; at: Place; lasts: number }
  | { kind: 'knocks'; who: string; on: string; at: Place }
  | { kind: 'slams'; who: string; at: Place; way: Place; hard: number }
  | { kind: 'drops'; who: string; at: Place }
  | { kind: 'rises'; who: string }
  | { kind: 'jars'; all: readonly { jar: number; at: Place; oil?: true }[] }
  | { kind: 'shatters'; jar: number; at: Place; way: Place; oil?: true }
  | { kind: 'wards'; who: string; left: number }
  | { kind: 'turned'; who: string; from: Place; pane: number; way: number; covers: number; until: number }
  | { kind: 'returns'; who: string; from: Place; to: Place }
  | { kind: 'cracks'; who: string; pane: number; way: number }
  | { kind: 'gives'; at: Place; far: number; blows: number }
  | { kind: 'steps'; who: string; at: Place; way: Place }
  | { kind: 'joins'; who: string; at: Place }
  | { kind: 'shared'; who: string; at: Place }
  | { kind: 'leaves'; spark: number; at: Place }
  | { kind: 'comes'; spark: number; to?: string }
  | { kind: 'level'; level: number; offers?: Offered }
  | { kind: 'learns'; spell: SpellId }
  | { kind: 'masters'; mastery: MasteryName; offers?: Offered }
  | { kind: 'leans'; virtue: VirtueName; offers?: Offered }
  | { kind: 'keeps'; signature: SignatureName }
  | { kind: 'charmed'; charm: CharmName; slot: SlotName; spell?: SpellId }
  | { kind: 'lies'; thing: number; of: string; name: string; value: number; at: Place }
  | { kind: 'finds'; thing: number; of: string; name: string; use: Use }
  | { kind: 'ends'; by: 'wound' | 'blow' | 'won'; who?: string; about: number }
  | { kind: 'rules'; event: CombatEvent };
export type Harms = Extract<Happening, { kind: 'harms' }>;
export type Receipt = Happening & { tick: number };
