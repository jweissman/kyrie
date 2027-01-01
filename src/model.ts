import type { Guarded } from './rules/defenses';
import type { Kept, Stands } from './rules/pools';
import type { Companion, ConditionInstance } from './creature';
export type { Creature } from './creature';

import type { ArenaAbility } from 'kyr-lang';
import type { Equipment } from './item-catalog';
import type { Shot } from './rules/shots';
import type { Daily, InnateSpells } from './rules/daily-uses';

export type RememberedFighter = Pick<Fighter, 'raceId' | 'classId' | 'name' | 'level'>;
// said: as a sentence speaks of it ("the marsh hounds"); called: what each of them is called in the fight, as a band's
// own are (BandNames: "the wolf"), none where each goes by a name of their own.
export interface DreamOpponent {
  id: string; name: string; said: string; called?: string; source: 'Heard of' | 'Faced' | 'Beaten at the glass';
  body?: { raceId: string; classId?: string; level?: number };
  cast?: RememberedFighter[];
}

export type Team = 'fighters' | 'goblins';
export interface EncounterParticipant {
  creatureId: string; team: Team; cooldowns: Record<string, number>; conditions: ConditionInstance[];
}
// Detached combat projection for controllers and legacy arena fixtures, not persistent storage.
export interface Fighter {
  id: string; name: string; team: Team; hp: number; maxHp: number;
  strength: number; speed: number; level: number; abilities: string[];
  raceId: string; classId?: string; alignment?: import('./rules/catalog-schema').Alignment;
  dexterity: number; intelligence: number; wisdom: number;
  constitution: number; charisma: number; mana: number; maxMana: number; maxSlots?: number[]; slots?: number[];
  // The spell prepared in each slot, by spell level, and those of them not yet cast.
  spellHistory?: Record<string, number>;
  prepared?: string[][]; ready?: string[][];
  // What the charm in its socket does to each spell that has one, by the spell (Shots).
  shots?: Record<string, Shot>;
  gold: number; experience: number;
  abilitySources?: Record<string, { id: string; kind: 'item'; name: string; use?: string; casterLevel?: number }>;
  // Lessons received during this projection, including powers also supplied by equipment.
  taught?: string[];
  // What it carries that it can use up here, by the ability each is used as (the items of that kind not yet used),
  // and what it has used up in this fight (PT-07).
  stock?: Record<string, string[]>; spent?: string[];
  // The uses left in each charged thing carried (a wand), by its id; a thing not here is spent in one use.
  charges?: Record<string, number>;
  // The wielded (or natural) weapon, worn armour's ac, and equipped items' modifiers and hooks.
  equipment: Equipment;
  stowed?: Equipment;
  // A battle move lasts until another move or the end of the encounter.
  rank?: 'press' | 'rear';
  nonlethal?: number;
  // Training and equipment at muster. A condition grants its skills only while held.
  skills?: string[];
  statuses: ConditionInstance[];
  // The creature whose call brought it into the fight, for a summoned one.
  summoner?: string;
  shadow?: { percent: number; difficulty: number; castingLevel: number;
    resistance: Record<string, boolean>; disbelief: Record<string, boolean> };
  summonedRounds?: number;
  // The animal that answers its call, once one has (see Summoning.call).
  companion?: Companion;
  // Where each of its cycling abilities is in its cycle (Orsino's cycleEffects: prismatic spray's beams).
  cycles?: Record<string, number>;
  // Every trait the creature holds: birth or nature traits and the ones it chose.
  traits?: string[];
  // What it is beside its kind (data/catalog/variations.json): frost, skeletal, of iron; what each makes it proof
  // against or hurt by is its own.
  variations?: string[];
  // A creature's own powers by its kind, cast without slots (see Spellcasting).
  innate?: string[]; innateSpells?: InnateSpells;
  // What it has used today of what it can do only so often a day (see DailyUses).
  daily?: Daily;
  // Where it fights (urban, forest, cave...), for perks that hold only there.
  environment?: string;
  // Successful saves in Orsino's limited categories. Fortitude, Reflex and Will never spend these.
  saved?: Record<string, number>;
  // Successive turns share resistance rolls. A channel can also exclude previous targets.
  channel?: { spell: string; level: number; targets: string[]; remaining: number; holding?: string;
    resistance?: Record<string, boolean> };
  cooldowns: Record<string, number>;
  // A big blow this creature is winding up, to land on its next turn unless it is interrupted; and the harm it has
  // taken since it began.
  windup?: Command & { taken?: number };
  // Who last hurt it in this fight, and the harm it has done the other side: what a foe reads in choosing whom to go
  // for (see Quarry).
  struck?: string; harm?: number;
  // Harm of a kind its regeneration cannot mend, taken since its last turn ended (see Defenses).
  unmended?: string;
}
// A fight that came at the company gives it a moment before it closes, in which it can get back the way it came for
// certain (PT-10): seen as it began, the company acts first; sprung on it from hiding, the other side does, and the
// company's turn after is its moment.
export type Moment = 'seen' | 'sprung';
export interface Scenario {
  id: string; combatants: Fighter[]; abilities: ArenaAbility[]; moment?: Moment; terms?: Terms;
  // Those who fight made ready already (Muster), found sound, and all they fight with: else what is carried is added to
  // the abilities.
  muster?: { readonly abilities: ArenaAbility[]; readonly quiet: boolean; meant?: ReadonlyMap<string, Command> };
  // Played out only to be reckoned, never kept step by step (see Battle's rehearsed).
  rehearsed?: boolean;
  // Its foes were made for it alone (a standing glass's, a dream's: CompanyMirror), and the world keeps none of them.
  made?: boolean;
  // A rehearsal can test company orders on a readiness clock. Other encounters retain round initiative.
  activeTime?: boolean;
}
// What a fight is for, when it is not lives, as the world says of the band (conflict.kyr): a bout to yielding, over
// at the first fall and killing nobody (yields); a band that breaks and runs when half of it is down (breaks); a band
// nothing waits on the fall of, which may lose heart once half of it is down, each of it that can (morale: see
// Morale.shaken); and of those, a wary band, quick to run (skittish: a band of beasts loses heart at the first of
// it to fall, Morale.due).
export interface Terms { yields?: boolean; breaks?: boolean; morale?: boolean; skittish?: boolean }
export type CompanyOrder = 'strike' | 'hold';
export type CombatRole = 'healer' | 'protector' | 'skirmisher' | 'fighter';
export interface Readiness {
  tick: number; full: number;
  fighters: { id: string; points: number; rate: number; role: CombatRole }[];
}
export interface Command { actor: string; ability: string; target: string }
export type Outcome = Team | 'draw' | 'escaped';
export type CombatEvent = (
  | { type: 'action'; turn: number; command: Command; source?: { id: string; kind: 'ability' | 'trap' | 'item' | 'shrine'; name?: string } }
  | { type: 'damage' | 'heal'; turn: number; actor: string; target: string;
    rolled: number; amount: number; hp: number; nonlethal?: number; damageType?: string;
    modifiers?: { bonus: number; resistance: number; reduction: number;
      // What each thing before its hit points took of it (see Pools).
      kept?: Kept;
      critical?: number; halfSave?: boolean;
      // What its defenses kept off the blow, and a defense a tag of the blow passed (see Defenses).
      guarded?: Guarded[]; bypassed?: Guarded[] };
    // A regeneration that harm of this kind stopped at its turn's end (a heal of nothing).
    stoppedBy?: string }
  // Orsino's attack roll: die at or above need hits (need = THAC0 − armourClass − toHit); evasion may cancel a hit.
  | { type: 'attack'; turn: number; actor: string; target: string; die: number; need: number; toHit: number;
    armorClass: number; weapon: string; weaponName?: string; natural?: boolean; success: boolean; critical: boolean;
    // Captured with the act so narration does not resolve a weapon against another campaign's catalog.
    evaded?: boolean;
    // concealed: it would have landed, and the target's concealment turned it (see Fighting.attack).
    concealed?: true; deflected?: true;
    // A touch spell's attack (see Touch), no weapon's: melee or ranged. image: it fell on one of the target's images,
    // and a success put that image out (see Images).
    touch?: 'melee' | 'ranged'; image?: true }
  // name: of a foe made for the fight alone (a double of one of the company, in a standing glass), whom the world
  // keeps no creature for, so that the fight is told by it once it is over (OR-12143).
  | { type: 'initiative'; turn: number; order: { id: string; roll: number; name?: string }[] }
  | { type: 'flee'; turn: number; actor: string; success: boolean }
  | { type: 'save'; turn: number; actor: string; target: string; rolled: number; difficulty: number; success: boolean;
    stat?: string; die?: number; modifier?: number; kind?: string; level?: number; base?: number; bonus?: number;
    immune?: boolean; limit?: boolean;
    // The condition a blow would have left, when the save is against one (a slash's shred, a stab's bleeding).
    against?: string }
  | { type: 'defend' | 'death' | 'random'; turn: number; actor: string }
  // A turn lost: to what, and for how many turns more after it (ShakingOff.tick).
  | { type: 'skip'; turn: number; actor: string; held?: string; left?: number }
  // A check made outside a fight (see Checks): unrolled when it could not have gone otherwise.
  | { type: 'check'; turn: number; actor: string; skill: string; rolled: number; difficulty: number; success: boolean;
    die?: number; stat?: string; modifier?: number; trained?: number; unrolled?: boolean; proof?: boolean;
    // What a tool to hand added, and which kind of thing it was (thieves' tools, at a lock), by its kind's name too.
    tool?: number; using?: string; usingName?: string;
    // What its maker's nature added (a Small body's stealth, a lizardfolk's swim: Trait.checks).
    racial?: number;
    // Rolled twice, keeping the higher (an edge above zero, the SRD's advantage) or the lower: both dice thrown.
    edge?: number; dice?: number[] }
  // A guard takes a blow meant for the one they guard; a creature winds up a big blow, or loses it (to a stun, or by:
  // to whoever goaded it onto themselves).
  | { type: 'intercept'; ward?: string; turned?: true; turn: number; actor: string; target: string }
  // A shield harmed by a blow it turned (Shields): whose (target), what it is called (detail) and which it is, how much
  // harm it took, one at the least, and the hit points it has left: at none it is broken.
  | { type: 'wear'; turn: number; actor: string; target: string; detail: string; item: string; amount: number;
    left: number }
  // A thing worn that took the whole of a blow, and is gone.
  | { type: 'spared'; turn: number; actor: string; target: string; detail: string; item: string }
  // A caster's check against a creature's spell resistance: d20 and casting level against it (see SpellResistance).
  | { type: 'resist'; turn: number; actor: string; target: string; die: number; level: number; rolled: number;
    difficulty: number; success: boolean }
  | { type: 'windup' | 'interrupt'; turn: number; actor: string; target: string; detail: string; by?: string }
  // A creature answers what another did (Orsino's reactions), by the key that set it off.
  | { type: 'react'; turn: number; actor: string; target: string; detail: string }
  // seen: of experience gained for something seen through, what it was, by its name (Progression.resolutions): the
  // company's record of what it saw through (SeenThrough) reads it, never the detail's words (AR-05). had: of any
  // other experience but a fight's, what it was had for, as its line says it ("found Ironkeep": Toasts).
  | { type: 'status' | 'remove' | 'revive' | 'gain' | 'learn' | 'summon' | 'dismiss' | 'shift' | 'travel' | 'expire';
    turn: number; actor: string; target: string; detail: string; amount?: number; seen?: string; had?: string;
    // laid: what a condition put before its holder's hit points as it was laid (Pools).
    laid?: Stands;
    clock?: 'owner-turn' | 'world-time' | 'until-removed';
    // item: of a thing taken (a gain of one), the thing's entity, so that what tells it is known by it (OR-8131);
    // milestone: of experience for a milestone achieved, the milestone, so that its line is known to tell it;
    // trait: of a perk, a feat or a gift taken up, the trait, so that its line says what it changed (OR-10881).
    item?: string; milestone?: string; trait?: string }
  | { type: 'end'; turn: number; outcome: Outcome; reason: 'elimination' | 'turn-limit' | 'retreat' | 'yielded' | 'routed';
    fled?: { actor: string; team: Team };
    // Won: whom it was won over (the other side, by name) and whether the company came out of it unhurt, the fight's
    // own facts for telling its end (FightEnd).
    beaten?: string[]; unhurt?: true }) & { visibility?: 'private' };
export interface BattleState {
  areas?: { spell: string; name: string; zone: import('./rules/positions').Zone; remaining: number }[];
  combatants: Fighter[]; turn: number; actor: string; outcome: Outcome | null;
  // What each creature on the other side declared it means to do this round, and who acts next, in order.
  intents?: Record<string, Command>; order?: string[];
  // Foes that fled the fight, by name, so what they did can still be told.
  departed?: { id: string; name: string }[];
  // The lines fighters said in the fights before this one, last within their interval (see Barks.before).
  barked?: string[];
  // The one who plays, by id: "you" in whatever is told of the fight (SecondPerson). None in a fight of no life's.
  you?: string;
  clock?: Readiness;
  // A bout: no one in it is killed (its terms' yields, Morale.yielded), so no blow in it is told as a kill.
  bout?: true;
}
export type Controller = (state: BattleState, legal: Command[]) => Command;
