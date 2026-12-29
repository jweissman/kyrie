import mine from '../../../data/generation/deep/deep.json';
import barrow from '../../../data/generation/deep/barrow.json';
import waterworks from '../../../data/generation/deep/waterworks.json';
import singing from '../../../data/generation/deep/singing.json';
import type { WorkPlan } from '../history/work-plans';

// What a room of a deep site is for, and how it is told.
// A room's names and scenes; whether daylight reaches it, and whether it is under the open sky (a barrow's forecourt,
// where a company may make camp, as it may not in the rock); and what in it carries the sound of the rest of its
// level, to whoever listens at it (a listening-room's bowl), what is heard in it then, and how each sound comes out
// of it ({sound} in {room}).
export interface DeepRole {
  names: string[]; scenes: string[]; lit?: boolean; open?: boolean; hears?: DeepHearing;
  // How an open room looks where the work lies buried under a town ({town}), not in the open (see RegionUndertown).
  buried?: string[];
  // How it looks where the work lies under the old woods (RegionWoods): as made, unless it says otherwise.
  wooded?: string[];
  // How it is told in the pitch dark, where nothing is seen: by touch, sound or smell (the narration's senses,
  // doc/design/direction-2026-11-29-senses.md (archived: docs-prune-2026-12-28)), as felt.
  dark?: string;
  // What a scene promises (a bead or two among the bones), found by searching a room drawn with that scene: its cue
  // in the scene, what searching finds, and the site's valuable it is.
  finds?: DeepFind[];
  // Made to keep things of worth in: it holds what its level has most of (DeepPlacement.hoarded).
  hoard?: true;
}
export interface DeepFind { cue: string; found: string; valuable: string }
export interface DeepHearing { thing: string; heard: string; carried: string }
// One level: a spine of rooms in order (a role, or ?role for one that may not be there), branches off it, and loops
// through it; a flooded level stands under water until something drains it.
export interface DeepLevelSpec {
  id: string; names: string[]; spine: string[]; flooded?: boolean;
  // What the level was for; the one thing to be seen on it, in a room (at, its role) it always has; and what bars the
  // way down from it (OR-11171), and which of the purpose's own leaders may hold that gate, by label (DeepGates).
  purpose: string; landmark: { at: string; seen: string }; gate: string; holders?: string[];
  // Drawn as a shape (DeepShapes): its spine the arrival, the first and second beats and the worst, and these the rooms
  // off the short way (aside, and one of side's), with what its long ways and the rest are called.
  shaped?: { aside: string; side: string[]; long: string[]; walks: string[] };
  // The role of the room its warden keeps, which no other band shares (DeepBelow).
  warden?: string;
  // Below the makers' works (DeepBelow's floors): the role whose room the way down leaves from, the role of a camp no
  // band keeps, and whether the level is sure to hold a riddle and a trap whatever its run draws.
  down?: string; safe?: string; assured?: boolean;
  branches?: { at: string; roles: string[] }[];
  loops?: { from: string; to: string; kind: string; chance: number; names: string[] }[];
  // A longer way from where the level is come into to beyond the room everything else lies behind, always there
  // (DeepLayouts.round).
  round?: { from: string; to: string; kind: string; minutes: number; names: string[] };
}
// A way between two levels: from a room of one to a room of the next, of a kind, maybe one way, maybe worked by a
// mechanism (a cage on a winding wheel, a wall across a stair).
export interface DeepConnector {
  kind: string; from: [string, string]; to: [string, string]; minutes: number; names: string[];
  mechanism?: string; oneWay?: boolean; needs?: string[];
}
// Who lives at a depth: a species (or a people and a calling), how many, what they are called.
export interface DeepGroup {
  species?: string; ancestry?: string; calling?: string; count: number; label: string; role: string;
  temperament: string;
  // What a kind is always made of or descended from, where a party was composed for the room (see Parties).
  variations?: string[];
  // What a band that talks says, and what comes of each answer to it (DeepParley).
  parley?: Parley;
  // Whether newcomers of it would rather bargain than fight a company that outmatches them (DeepTime, OR-8103): by
  // default those of a people, who talk.
  bargains?: boolean;
  // How it is heard from the next room, where it has a sound of its own (DeepSounds' otherwise); {room}, where it is.
  heard?: string;
  // Who may stand with it and do something else in its fight (DeepSeconds: one, by the world's draw).
  beside?: DeepGroup[];
}
import type { Alteration } from './deep-history';
import type { Parley } from './deep-parley';
import type { Wrong } from './deep-wrong';

export interface Valuable { id: string; name: string; worth: number; weight: number; text: string }
// The words a purpose gives its working parts (DeepMechanisms): a way between levels that its gear must be freed to
// work, a seal with the makers' warning cut in it, a drowned level and the wheel that drains it, a hidden way out.
export interface MechanismWords {
  winch?: { kind: string; thing: string; seized: string; turning: string; free: string; shut: string; climb: string;
    lift?: string; lifted?: string };
  // The foot of a way between levels that wants a climber or a rope, and the way up it that anybody can make.
  holds?: { thing: string; smooth: string; told: string; cut: string; make: string; made: string; way: string;
    shut: string };
  // What opening and shutting it needs, if not main force (brawn or a crowbar): a door that opens to a note, lore.
  seal?: { kind: string; thing: string; noun: string; opened: string; standing: string; broken: string; break: string;
    rebuild: string; words: string; unread: string; read: string; readLabel: string; told: string; needs?: string;
    // Who comes up through it while it stands broken (the dwellers of the room of that role below), and how they are
    // found at its upper side (DeepLoosed).
    loosed?: { role: string; scene: string; sign?: string;
      // Kept from it by what the keeper cannot bear, brought to the seal first (DeepWrong's held).
      held?: true };
    // Broken too by the thing its wrong wants, by those behind it (DeepWrong).
    answers?: string };
  vent?: { found: string; sign: string; night?: string; crawl: string; rungs: string };
  // Its ways shut: flooded, to the roof; sinking, the water on its way down.
  drowned?: { flooded: string; sinking: string; deep: string; going: string; gate: string; gateShut: string;
    gateOpen: string; open: string;
    shut: string; chain: string; slack: string; engaged: string; engage: string; drained: string; running: string;
    idle: string; dry: string; heard: string;
    // The water running out of the site at its mouth and outside, and once it is turned down the race instead.
    flowing?: string; diverted?: string;
    // Open before the company came, and swung back only by the thing its wrong wants (DeepWrong).
    begun?: 'open' };
  // The delver's ways down, one for each level below the first (DeepShortcuts).
  shortcuts?: DeepShortcut[];
  // Something in a room that fire takes (OR-1100): what it is, as it lies and once burnt, and what is seen as it
  // catches.
  // Put to the flame by whatever lets fire loose there (a torch held to it, a firebomb, a spell), it burns, and its
  // light keeps the room lit.
  // What its light shows of the keeper's bane, where the site has one (told).
  kindling?: { role: string; thing: string; whole: string; burnt: string; catches: string; told?: string };
  // Something sealed in a room that sound breaks (OR-8348): what it is, sealed and broken, what is told as it breaks,
  // and the valuable of the purpose's own that it keeps until then.
  brittle?: { role: string; thing: string; sealed: string; broken: string; breaks: string; keeps: string };
}
// A way down to a level already reached, made from below where the company first comes down to it: the level and
// the role of the room it serves; the thing there that is made to serve (its states, and the act that makes it, at
// what it needs and uses up); what is told once it is made; and the way it is then from the site's way in.
// geared: the way into that room is worked by gear that must be turning first (the mine's winding wheel), and what
// is said while it is not.
export interface DeepShortcut {
  level: string; at: string; thing: string; unmade: string; made: string; make: string; needs?: string;
  consumes?: string; geared?: string; told: string; way: string; kind: string; minutes: number;
}
// What a deep site was for, and so how it is laid out, what lives in it, and what lies at the bottom of it.
export interface DeepPurpose {
  // plan.buried: what the town calls it where it lies under a town ({town}): the catacombs are not always a barrow.
  art: string; plan: { id: string; kind: string; seen: string; names: string[]; ground: string[]; danger: number;
    buried?: string;
    // plan.wooded: what it is called where it lies under the old woods beside the reference town (RegionWoods).
    wooded?: string };
  mechanisms: MechanismWords;
  // What a way between two rooms of a level is called (a gallery, a drift in a mine).
  walks?: string[];
  // How the home town speaks of it: what the innkeeper is asked about, what its trader buys from it, and says.
  // How it is told of at the inn, what the merchant buys, and what the innkeeper says when its heart comes home.
  // brought: what the one who buys its ore says once they have some of it from the company, and what they ask then
  // (the town answering what the company brought up, not a dispenser: sprint 3's reasons to return).
  // shown: the ore on the buyer's counter while he keeps it; below: the inn's keeper hearing the company has been below
  // the first level, once (the town answering what the company did).
  hook: { topic: string; trade?: { topic: string; says: string; brought?: { ask: string; says: string };
    shown?: string }; home?: string; below?: string };
  levels: DeepLevelSpec[]; connectors: DeepConnector[]; roles: Record<string, DeepRole>;
  // The makers' sign for the way down, cut or laid where the ways of a level part; {to}, where it points (DeepTold).
  deeper: string;
  // The way down from a room of its bottom level into the old dark below it, where the site is the reference game's
  // (DeepBelow).
  below?: { from: string; kind: string; minutes: number; names: string[] };
  dwellers: { depth: number; groups: DeepGroup[] }[];
  // The habitats (data/catalog/habitats.json) whose creatures may also have come to live here: a room's dwellers are
  // either one of the groups written above or a party of them composed for the room's danger (see Parties).
  dwellerHabitats?: string[];
  // Who has come in out of the country round it to live in its first level, and lead there, where it lies under a
  // country it was not written for (DeepCountries: the first dungeon under a fen, the fells or the snow).
  country?: import('./deep-country').DeepCountry;
  // Who comes in from outside to the way in once its first dwellers are dealt with (DeepTime's newcomers on the first
  // level): a pack of gnolls out of the hills, that dens where the old dwellers were.
  incomers?: DeepGroup[];
  // The devices set among those who live here, by what the place was (Orsino's: a tomb's charge, a temple's ward):
  // one in a fifth of the rooms with dwellers (see DeepRooms.device). Its kind is its section in rooms.kyrt, with its
  // acts; seen, what is seen of it untouched.
  devices?: { kind: 'charge' | 'vessel' | 'ward' | 'barricade'; label: string; seen: string }[];
  // Who leads at a depth, or is worse than the rest: what an elite room holds.
  elites?: { depth: number; groups: DeepGroup[] }[];
  // What keeps the bottom, too strong to fight when the site is first found: where it shrinks back to, and what it
  // cannot bear.
  // robbed: what it does as its heart is taken from under it, which it comes at once for.
  keeper: DeepGroup & { level: number; words?: Record<string, string>; refuge?: string; fears?: string;
    robbed?: string };
  // What it cannot bear, and where the makers left it: an item in a room of a role, how it looks there, the words
  // they cut about it (read with lore where they walled the way down), and what reading them tells.
  // aim: the aim it is, once known, until it is carried.
  bane?: { item: string; role: string; seen: string; cut: string; fact: string; aim?: string;
    // A kind of the site's own, made like a catalog item it is carried as (an oath-tablet, as a book is), and what it
    // brings whoever carries it, which is what the keeper fears.
    like?: { name: string; base: string; text: string; grants?: string; worn?: string } };
  // What they died for: the thing at the bottom, what it is, what it is to bring it up, and how that is told.
  objective: { item: string; kind: string; text: string; goal?: string; raised?: string; worth?: number;
    weight?: number };
  rumours: string[];
  // How the land round it shows what keeps its bottom: a blight anyone can see while the keeper is there; what someone
  // with a skill reads in it, which says something of what the keeper is and cannot bear; and the land after.
  // land.wooded: the same, told on the ledge at the stair's foot under the old woods, where no land is seen (OR-1940:
  // the Delvers' mine four storeys down had been told by its hillside's heather, foxes and ravens).
  land?: Land & { wooded?: Land };
  // What it was dug or built for, left where it was got: so many of a local kind in rooms of these roles.
  ore?: { kind: string; name: string; worth: number; weight: number; text: string; roles: Record<string, number> };
  // What lies about in it, by Orsino's treasure tier: what its makers and those after them would have left; and the
  // wonders that would be in a place like it.
  finds?: Record<string, string[]>; wonders?: string[];
  // Its makers' own things of worth, by the same tiers: kinds of its own, drawn as treasure more often than gear,
  // and worth what a company is paid in experience when it sells them.
  valuables?: Record<string, Valuable[]>;
  // What came after: what each kind of kingdom that followed the makers did with it, and what each way that kingdom
  // fell left in it (see DeepHistory).
  after?: Record<string, Alteration[]>; fallen?: Record<string, Alteration[]>;
  // Rooms where a company can rest (a hall with a hearth, a store-room), if nothing finds it there first.
  rest?: string[];
  // How it looks from outside, with its old name cut over the way in ({oldup}).
  outside: string;
  // How its way in looks where it lies under a town (catacombs), come to down the stair below the vault: not the open
  // hillside (OR-205).
  under?: string;
  // The way in as found from the old woods, where it lies under them (RegionWoods): its outside, else.
  wooded?: string;
  // The makers' own marks at the way in, which read tell their story (the country's history_<art>): a deep work, like
  // every other of their works, teaches who made it (RegionWorks), and the brothers' errand to one had waited on a
  // history no room of it told (M21's playability list, PL-24).
  marks?: { name: string; unread: string; read: string; label: string };
  // An earlier party's camp, left where they turned back (or did not): how it looks, and what their notebook says
  // at each depth.
  // The earlier party's camp, the first found, and the same party's further down (later), with each level's notebook.
  camp: { scene: string; later?: string; journal: string[] };
  // How it is met and told of where it lies under the old woods beside the reference game's town (RegionWoods,
  // ReferenceOrigins; OR-7353): the ground at the fallen stones over its stair ({old}, its makers); its second door,
  // the vent's head in the woods (its name, what it is gone into by, scene, sign and fact, the way down it); and what a
  // life's reason says of it: its prize (short, the word, where it lies), the shrine-keeper's reading of the brothers'
  // copies, and what pays a debt.
  woods?: DeepWoods;
  // The wrong it does to a village over it, and how that is mended (DeepWrong).
  wrong?: Wrong;
}
export interface DeepWoods { mound: string; top: string; mouth: string; topscene: string; topsign: string;
  topknown: string; slip: string; story: string; short: string; word: string; sought: string; shrine: string;
  owed: string }

// The deep sites a region's first makers may have left, one for each art that has one
// (data/generation/deep/<art>.json): the Delvers' mine, the Barrow-Kin's king-barrow, the Water-Wardens' cisterns,
// the Stone-Singers' hall. A country has one deep site, of the first of these its makers had, in that order.
export class DeepPurposes {
  static readonly all: Record<string, DeepPurpose> = { deep: mine as unknown as DeepPurpose,
    bone: barrow as unknown as DeepPurpose, water: waterworks as unknown as DeepPurpose,
    stone: singing as unknown as DeepPurpose };
  static readonly order = ['deep', 'bone', 'water', 'stone'];
  static of(art: string): DeepPurpose | undefined { return this.all[art]; }
  // A deep site as a work plan, so that it is placed, named and told of as the makers' other works are; what is
  // written of it is its own (DeepSites), not a plan's sections.
  static plan(purpose: DeepPurpose): WorkPlan {
    const p = purpose.plan;
    return { id: p.id, about: `the deep ${p.seen}`, art: purpose.art, kind: p.kind as WorkPlan['kind'],
      ground: p.ground as WorkPlan['ground'], seen: p.seen, names: p.names, danger: p.danger, sections: [], deep: true };
  }
}
export interface Land { blight: string; signs: Record<string, string>; healed: string }
