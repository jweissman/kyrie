import type { InnateSpells } from './daily-uses';
import type { Amount, Area, ArenaAbility, Effect, PerkCondition, PerkKind, PerkTier } from 'kyr-lang';
import type { Modifiers } from './modifiers';
import type { Defense } from './defenses';
export type { Modifiers } from './modifiers';

// The canonical fantasy domain. Each family has one catalog in data/catalog; see doc/architecture/domain-model.md.
// The runtime's (MT-16): only the shapes of the catalog's records, which the rules, the player and the setting all
// read; the setting's canon fills them.
export type Attribute = 'strength' | 'dexterity' | 'constitution' | 'intelligence' | 'wisdom' | 'charisma';
// Where an entry comes from: Orsino's record, Kyr's own, or an SRD entry it adapts (srd35: "monster:ghoul"), which
// names the conversion it was made by and says in its notes what it keeps, adapts and omits (the SRD adaptation
// briefing, §1).
export interface Source {
  orsino?: string; kyr?: true; fidelity?: 'faithful' | 'adapted'; notes?: string; srd35?: string; conversion?: string;
}
// Orsino mechanics an entry does not execute, keyed by the Orsino field, each with the reason.
export type Omissions = Record<string, string>;
// Status hooks: Orsino effect lists that run when the holder attacks, hits, is attacked or is missed.
export interface Hooks {
  onAttack?: Effect[]; onAttackHit?: Effect[]; onAttackResolved?: Effect[];
  onAttacked?: Effect[]; onMissReceived?: Effect[];
  // The holder's own moments: the fight beginning, this condition lapsing, its casting of an offensive spell.
  onCombatStart?: Effect[]; onExpire?: Effect[]; onOffensiveCasting?: Effect[]; onHeal?: Effect[];
  // Its holder's harm done with no blow (a spell's, a technique's), to whoever took it, as onAttackHit is a blow's.
  onHarm?: Effect[];
  // Answers to what a creature on the other side does, by Orsino's key (onEnemyMelee, onEnemyAttack, onEnemyCasting).
  reactions?: Record<string, Effect[]>;
}
export type HookKey = Exclude<keyof Hooks, 'reactions'>;
// How a condition inclines its holder in choosing for itself (Leanings): toward an act of a kind, by so many of the
// tactics' points (a plain blow is about ten), where the one it is aimed at is under a condition, or a Deem condition
// holds of the two of them ("#theirLife <= 50").
export interface Leaning { to: 'harm' | 'mend' | 'shield' | 'brace' | 'hinder'; by: number; under?: string; when?: string }
// A way of fighting by figures (DR-538; Figures): each act its holder does is a step, of the first kind here that has
// what it does, or of the one that says nothing (any other act that does something). A step unlike the last goes on
// with the figure, the same one twice breaks it, and so many together finish it, to the first of the figures all of
// whose kinds are among them, as many times as it names each: what it gives, on its holder or on the foe.
export interface Dance {
  length: number; steps: readonly { id: string; name: string; does?: Leaning['to'] }[];
  figures: readonly { name: string; brief: string; of: readonly string[]; gives: Effect[] }[];
}
export interface Condition {
  name: string; description: string; lifetime: 'persistent' | 'encounter'; modifiers: Modifiers; hooks?: Hooks;
  leans?: readonly Leaning[]; dance?: Dance;
  // Orsino's trigger: non-lethal damage of this kind makes the target save (DC 15) or gain the condition.
  trigger?: string;
  // The armour that turns it from its wearer, by what it is made of (metal turns a point, padding a bludgeon's shock):
  // a blow of the kind that sets it off still wounds, and never sets it off there. So each kind of weapon meets one
  // kind of armour it does no more to than harm (OR-10499: Duels).
  turnedBy?: string;
  // The duration a triggered condition lasts (Orsino's status-level duration; abilities name their own).
  duration?: number;
  // The save category a debuff applying this condition uses when the ability names none.
  saveKind?: string;
  // A place's law, held by everyone in a fight there (a plane's): told once for the fight, not worn by each.
  law?: true;
  // Orsino's compelNextMove and forceTarget: the holder must use that ability, or target whoever applied it.
  compel?: string; forceTarget?: true;
  // Whoever applied it stands in front of its holder: a blow aimed at the holder strikes them instead.
  guard?: true;
  // Its holder is braced until their own next turn: a heavy blow gathered against them is turned (HeavyBlow).
  braces?: true;
  // Personal actions while the initiative order stands still, or a reserve of spell levels to turn.
  // A ward answers a melee hit. A hand follows one opponent, keeping its caster's identity.
  interposes?: true;
  // Against a particular spell, or spells through a given level. Other saves are unchanged.
  confined?: true; bindsSoul?: true;
  prevents?: string[];
  blocksDescriptor?: string; namedLimit?: true; stopsSpell?: string | string[] | number; spellSave?: number;
  // Base difficulty of concentrating to cast while held. The spell level adds to it.
  castingDC?: number | 'amount';
  aura?: { against: string; resistance: number; save: string; effect: Extract<Effect, { kind: 'apply' }> };
  // One assumed body at a time. Its breed lends physical scores, its movement lends modifiers.
  form?: { breed?: string; movement?: string };
  fixes?: Partial<Record<Attribute, number>>; missileWard?: number; supersedes?: string; breakOnDamage?: boolean;
  // An ongoing force attacks the marked creature once each round.
  rear?: true;
  pursuit?: { attack: number; disintegrate?: true; damage?: Amount; grapple?: number; push?: number; hold?: string;
    stun?: { status: string; level: number }; threat?: number };

  strike?: { when: 'melee-hit'; damageType: string; amount: Amount };
  privateTime?: true; turnSpells?: true; weaponEnhancement?: true | 'keen' | 'disrupt'
    | 'good' | 'evil' | 'lawful' | 'chaotic'; spellResistance?: true;
  singleAction?: true; seesImages?: true; counters?: string;
  // What each point of the amount it was laid with adds (see ConditionAmount: Ray of Enfeeblement's Strength −1).
  perAmount?: Modifiers;
  // Levels taken (energy drain): its holder stands as many levels lower as it counts, until it is lifted.
  drains?: true;
  // How a second laying meets one held: source-refresh, beside one another's sources; accrue, its amount added to the
  // one held, for its own time from now (the SRD's ability damage, which stacks: srd-proving-cases.md case 63).
  stacking?: 'source-refresh' | 'accrue' | 'independent'; omits?: Omissions; unsupported?: Omissions; source?: Source;
  // A capability its holder brings to the company while it lasts (a lit torch brings light), and what is said
  // when it runs out.
  grants?: string[]; begins?: string; ends?: string;
  // What it grants it brings whether or not its holder can act: a conjured light hangs on over one who has fallen
  // (true); a torch burns in the hand of one who is down but alive, and falls with them (alive: OR-11588).
  unheld?: true | 'alive';
}
// sign: a gift of the sky one is born under, given with the sign (see SkyGifts).
export type TraitCategory = 'lineage' | 'nature' | 'affinity' | 'character' | 'feat' | 'party' | 'specialization' | 'calling'
  | 'sign' | 'perk' | 'prestige';
// What happens when something occurs to a perk's holder: Orsino's onKill, onLevelUp and onOffensiveCasting.
export interface Triggers {
  onKill?: { gold?: string; experience?: string; status?: string }[];
  onLevelUp?: { maxHp: number }[];
  onOffensiveCasting?: { amount: string; damageType: string }[];
  // What the holder does as a fight begins, as a thing worn may (Hooks.onCombatStart).
  onCombatStart?: Effect[];
}
// Standing bonuses a perk gives outside the modifier vocabulary: longer statuses the holder applies, more gold from
// every source, extra finds when searching, more damage from one ability, sharper searching, and the hours longer a
// flame the holder lights burns (a torch, a candle, a lantern: the Lantern's gift, OR-118). And hit points, given once,
// as the holder is made or takes it up (the SRD's Toughness, OR-11016).
export interface Bonuses {
  spellDuration?: number; goldMultiplier?: number; loot?: number; abilityDamage?: Record<string, number>;
  search?: number; light?: number; hitPoints?: number;
}
// One of a trait's statuses (Orsino's trait.statuses): its modifiers, triggers and bonuses, and where or with what it
// holds (Orsino's whileEnvironment and condition.weapon).
export interface Perk {
  name: string; description: string; modifiers: Modifiers; triggers?: Triggers; bonuses?: Bonuses;
  environment?: string; weapon?: { type?: string; weight?: string; kind?: string };
  // Worn armour of a type (metal, leather, cloth): a guard perk holds only in it (data/rules/perks.mercy).
  armor?: { type?: string };
}
export interface Trait {
  name: string; category: TraitCategory; description?: string; modifiers: Modifiers;
  requires?: { ancestry?: string; class?: string; classes?: string[]; level?: number; ancestries?: string[];
    // A party trait's formation: the classes, or the ancestries, a company must count among its members.
    company?: { classes?: string[]; ancestries?: string[] } };
  // The trait's statuses, when any is conditional or does more than modify (a party trait always lists them).
  perks?: Perk[];
  // Traits a creature holding this one may not also take (Orsino's incompatibleWith: a knight is no barbarian).
  excludes?: string[];
  spellAccess?: { tradition: 'arcane' | 'divine'; school?: string; domain?: string;
    subschool?: string; focus?: string; lessons?: string[]; electives?: string[] };
  // The mind's art a psion's way is of (the seer's clairsentience, the telepath's telepathy), as a school is a mage's.
  discipline?: string;
  grants?: { abilities?: string[] }; omits?: Omissions; unsupported?: Omissions; source: Source;
  // Skills its holder brings as one trained in them (a sign's gift: the Fox's stealth, OR-118), as a background's are.
  skills?: string[];
  // Checks this trait settles by proof rather than chance, once their evidence has been encountered.
  automaticChecks?: string[];
  // What it adds to its holder's checks of a skill, or of a way's obstacle (the SRD's racial bonuses: a Small body's
  // stealth), trained or not.
  checks?: Record<string, number>;
  // Its holder's blow reaches over a side's front to its rear (the SRD's reach, a Large body's: see Reach).
  reach?: boolean;
  // A tongue its holder has learnt, beside its people's (tongue_draconic: see Tongues).
  tongue?: string;
  // A perk's place among perks, where it is one declared in Mercy (data/rules/perks.mercy, OR-6090): its tier, its
  // kind, its glyph, its Atlas colour read from what its effects touch, and when it is offered (at creation, or at a
  // level gained when each condition holds: Advancement.perks).
  perk?: { tier: PerkTier; kind: PerkKind; glyph?: string; tone?: string; offered?: 'creation' | 'lot' | PerkCondition[] };
  // The things a life that begins with it carries from the start (a loadout: data/rules/perks.mercy), each a kind of
  // the item catalog with what varies it (plate/plus1).
  carries?: string[];
}
export type AbilityKind = 'technique' | 'spell' | 'natural';
export interface Ability {
  name: string; kind: AbilityKind; description?: string; effect?: string; effects?: Effect[];
  // A spell spends one slot; Kyr techniques may still cost mana where they are Kyr's own.
  cost?: number; recharge?: number;
  // A big blow a creature must wind up for a turn first ("rears up on its hind legs"); stun it and it is lost.
  windup?: string;
  // willingAllies lets companions accept the spell without a save or a spell resistance check.
  // like: the spell this one is but another naming of (Protection from Law, of Protection from Evil): a first hand is
  // offered the one (FirstSpells.plan).
  // secret: it is in no spellbook of its tradition (Creation.spellbook), so nothing draws, picks, prepares or learns
  // it by its level; it is had only where something gives it (a perk's grant, a lesson, a thing): a family's own.
  spell?: { tradition: 'arcane' | 'divine'; level: number; descriptors?: string[]; instantaneous?: true;
    field?: NonNullable<ArenaAbility['spell']>['field'];
    disbelief?: true; concentrate?: true; shadow?: 20 | 60 | 80; centered?: true; bargain?: true;
    school?: string; domain?: string; domainOnly?: true; subschool?: string;
    creaturesOnly?: true; willingAllies?: true; resistance?: boolean;
    repeatTarget?: true; contestLevel?: true;
    sustain?: number | Amount; ignition?: Amount; onEntry?: true; lingers?: true; zoneDuration?: number | Amount;
    like?: string; secret?: true; petition?: true; convey?: true; rite?: string;
    range?: NonNullable<ArenaAbility['spell']>['range'] };
  // Orsino's ability level gate for a technique (a level-2 skill such as Meditate).
  level?: number;
  // Orsino's spell save: offensive spells whose damage halves or negates give each target a save first.
  resist?: { kind: string; difficulty: string };
  // A status the user must hold (Charge needs Preparing to Charge), or must not (a countdown not already ticking).
  // orEnemy: or else an enemy under any of these, and then it is aimed at that enemy alone (Backstab, at one who is
  // blind or helpless: the SRD's sneak attack on whoever is denied their Dexterity).
  requires?: { status?: string; orEnemy?: string[]; notStatus?: string; interceptWeapon?: true };
  // How often a day it can be used, until a night's rest; and the shape of what it lets loose, which catches whoever
  // stands where it is aimed (see Positions). Orsino's areas name no shape: the rules' combat.areas give them one.
  uses?: number; area?: Area;
  // What gives its uses a day back (engine-pressure.md, section 5): any rest (as saying nothing does), only a night
  // (an inn's bed, a camp, not a six-hour rest or a healer's hour), or only the first night of a new day.
  recharges?: 'rest' | 'night' | 'day';
  // Its doing is the world's (a power that works on what is around it: Empathy's feeling read): the Kyr act that
  // invokes it says what it does, for its cost; it does nothing in a fight, and is not offered in one.
  world?: true;
  unsupported?: Omissions; source?: Source;
}
// difficult: why a life of the people is a difficult choice, in a few words ("goblin blood"), which opens the forbidden
// Arcana to creation's draw (CardDraw; doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28)).
export interface Ancestry {
  name: string; description: string; nameGroup: string; classes: string[]; playable?: boolean; difficult?: string;
  // How they are built, and when they are grown and old, in words: the encyclopedia's (OR-83). And their account, one
  // continuous telling after the description, its paragraphs in order (how they look, where and how they live, how
  // others see them and what a life begun as one is), woven, never set out under heads (the owner, 13 December:
  // "prose still broken apart by 'how they are seen' and 'life begun as one'"; OR-8552; before it OR-1802's five).
  build?: string; ages?: string; account?: string[];
  // The principal terrain a people is from, whose demonym names its home subancestry (Wood elves, Deep dwarves): the
  // owner, 28 November (doc/design/direction-2026-11-28-peoples.md (archived: docs-prune-2026-12-28)). Its attributes
  // are that subancestry's.
  homeland?: Homeland;
  attributes: Partial<Record<Attribute, number>>; traits: string[]; forbiddenTraits?: string[];
  techniques?: string[]; feature?: string; source: Source;
  // Its members' size, the SRD's (Medium, unless it says): what a Small or Large body is given (the trait of its
  // name: harder or easier to hit, a reach) and the size of the weapons it fights with (see Sizes).
  size?: 'small' | 'large';
  // Its members' natural armour, their hide (a lizardfolk's scales: see Statistics.hide).
  hide?: number;
  // Its members' own natural weapons, by the catalog's natural weapon and their damage (a lizardfolk's bite, 1d4),
  // theirs beside any weapon they hold, struck by an ability that names one (Blade and bite).
  natural?: Record<string, string>;
  // The painting a band of them, or one of them met as a creature, is shown by: one of their own people's portraits
  // (pcs/<id>, data/paintings/pcs.json), for the peoples met as monsters (see CreaturePortraits).
  portrait?: string;
  // The tongues its members speak (Common, where it says none): the kobolds Draconic alone, the lizardfolk Draconic
  // and Common (see Tongues).
  tongues?: string[];
}
export type Homeland = 'plains' | 'coast' | 'desert' | 'valley' | 'waste' | 'sky' | 'mountain' | 'woodland' | 'marsh';
export interface Statistics {
  attributes: 'rolled' | Record<Attribute, number>; hitPoints?: number; hitDie?: number;
  level?: number; weapon: string; armor?: string; primary: Attribute;
  // Its natural armour, its hide (the SRD's natural armour bonus, at this scale): beside any armour it wears, never
  // beside an enhancement of the hide (Barkskin's), where the better counts (see Fighting.armorClass).
  hide?: number;
  // Actions a turn (Orsino's monsterAttacksPerTurn); one when unstated.
  actions?: number;
  // Its natural attacks in a round, in order, each a natural weapon of the catalog (a dragon's claws, claws, bite):
  // its plain blow is all of them, a roll each, as one action. Its weapon alone when unstated.
  attacks?: string[];
  // Fixed ascending attack and signed damage bonuses, one for each natural attack in order.
  // Two bites in the same routine may use different dice.
  strikes?: { attackBonus: number; damageBonus: number; damage?: string; rend?: string }[];
  // Orsino's template growth for a creature made above first level: every fixed attribute rises by round(level / 8),
  // and a monster's hit points are base + Constitution modifier + perLevel × level (an animal's stay fixed).
  growth?: { hitPoints?: { base: number; perLevel: number } };
  // Fixed Hit Dice disable growth. A printed total may differ from the rounded-down mean.
  // Rolled encounters always throw the dice.
  hitDice?: string; listedHp?: number;
  // What a blow of one of its natural weapons carries when it lands (the SRD adaptation briefing, §4: attack riders):
  // effects on what it struck, by the weapon's id, each resolved after that blow's harm and only if it hit (a ghoul's
  // bite and claws paralyse, against a save). A miss carries nothing.
  riders?: Record<string, Effect[]>;
  // Its natural weapons' damage in its own words, by weapon, where it is not the weapon's own (a slam of 1d6 + its
  // level), thrown per blow with its own context; and a bonus to its natural armour by its level (see StatExpressions).
  damage?: Record<string, string>; armorBonus?: string;
  // A fixed stat block's saves as the source gives them, Fortitude, Reflex and Will (the rat's +2, +4, +1), and the
  // bonus its blows are struck at (its bite's +4): what each save of the family and each blow is made at, whatever its
  // scores and level (FixedStatBlock). Only on a body with Hit Dice, which no level grows.
  saves?: { fortitude: number; reflex: number; will: number }; attackBonus?: number;
}
// What a variation says of itself in the canon (data/catalog/variations.json; CreatureVariants reads the rest): its
// axis, its word, what is seen of it, the kinds and types it is for, and where a kind made with it lives and how
// commonly.
export interface Overlay {
  // A named breed can share a body without inheriting its noun or description.
  name?: string;
  innateSpells?: InnateSpells;
  axis: string; word: string; says: string; kinds: string[]; types?: string[]; habitats?: string[]; abundance?: number;
  // The temper and the type a kind made with it has (a great kind stands its ground; the skeletal are undead).
  temperament?: string; type?: string;
  // A variation that is a stat block of its own (the SRD adaptation briefing's golem decision, the lead, 13 November:
  // a material or a kind variation may carry Hit Dice and defenses): its Hit Dice, which make the kind made with it a
  // fixed stat block; the defenses it adds; its natural routine (the first its full blow) and its hide; and what of
  // its base's powers and nature it goes without (the generic undead package an SRD ghoul has not got).
  hitDice?: string; listedHp?: number; defenses?: Defense[]; attacks?: string[]; armor?: string;
  // What it goes without may be its base's fractions of some harm too (Orsino's mummy's half of every blow, where the
  // SRD's turns five: forgoes.resistances names the harm), and it may act fewer times a turn than its base (actions).
  forgoes?: { abilities?: string[]; traits?: string[]; resistances?: string[] }; riders?: Record<string, Effect[]>;
  damage?: Record<string, string>; armorBonus?: string; saves?: Statistics['saves']; attackBonus?: number;
  strikes?: Statistics['strikes'];
  actions?: number;
  // Its six scores, in place of its base's, rolled or fixed (an SRD boar over Orsino's rolled one): where it says them
  // it lays no attributes of its own beside them (srd-proving-cases.md case 65).
  scores?: Record<Attribute, number>;
  // Met only where an author names it (golem/flesh), never drawn into a generated country's dens and encounters: a
  // stat block placed nowhere until each placement has been fought (the ghoul's lesson, srd-invariants.md).
  unplaced?: true;
  // Its own painting, or none (null) where its base's would contradict it: an ice elemental is not shown by the
  // elemental's burning rock (CO-04), but by its emblem, until one is painted.
  portrait?: string | null;
}
export interface Species {
  name: string; description: string; variantOf?: string; type?: string; kind?: 'animal' | 'monster' | 'spirit' | 'device';
  alignment?: Alignment;
  // What it looks like, for whoever paints it; and what it is made of (data/catalog/materials.json), for a device.
  looks?: string; material?: string;
  // The tongues a kind with speech has, Common among them: a kind that says none is a beast or a mindless thing, and no
  // band of it is spoken with where the world draws one (DeepParley.speaks).
  tongues?: string[];
  // The axis of variation it is never made without (an elemental is always of an element): its kinds that name one
  // are what is called up and met, never it bare.
  requires?: string;
  // How common it is where it lives, as a weight among what dens there (see RegionEcology.recorded): a creature with
  // one dens in its habitats by its record alone.
  abundance?: number;
  // A kind met one at a time, never in a band (a lich, a vampire, a dragon): what composes an encounter (Parties) never
  // makes more than one of it.
  alone?: boolean;
  // The least level one drawn for a place is met at (Parties): of a kind whose name says a power its first levels have
  // not (a lich, a vampire).
  least?: number;
  statistics?: Statistics; abilities?: string[]; traits?: string[];
  // A printed opponent of a people. The armament is real gear. Its bonuses belong to that weapon alone.
  outfit?: { ancestry: string; weapon: string; armor?: string;
    attackBonus: number; damageBonus: number; damage?: string };
  // Its typed defenses (see Defenses): immunity, resistance flat or fractional, reduction unless an attack's tag
  // passes it, regeneration unless harm of a kind stops it. The old resistance map (Orsino's fractions) is still
  // read, and becomes fraction defenses as the canon loads (Canon.defended), so nothing reads it after.
  defenses?: Defense[]; resistances?: Record<string, number>;
  temperament?: string; habitats?: string[];
  // A kind that lives in the water and never comes out of it (an eel): no noise brings it to a dry doorway (keepsWater,
  // data/rules/inhabitants.kyr; OR-11660).
  water?: true;
  // A kind named for what varies it (a great rat, a cave spider): its base (variantOf) with these variations
  // (variations.json), which every creature of it is made with, as an author's Variant would make it.
  variations?: string[];
  // The painting it is shown by (a concept of data/paintings/registry.json), if it has one (see CreaturePortraits).
  portrait?: string;
  // Experience for defeating one (Orsino's monsterXp + 50 × level, an animal's 10 × level); else by type.
  worth?: { base: number; perLevel: number };
  omits?: Omissions; source: Source;
}
export interface Proficiencies { all?: true; kinds?: string[]; weights?: string[] }
export interface CharacterClass {
  // What the calling is in the world: who learns it where, and what folk make of it (the encyclopedia's, OR-83).
  life?: string;
  // An arcane caster's calling (mystical: a card of the Major Arcana is drawn at its making), and its ways that are a
  // difficult choice, each by why in a few words (the mage's necromancy, the cleric's dark domains), which opens the
  // forbidden Arcana to the draw
  // (CardDraw; doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28)).
  mystical?: true; difficult?: Record<string, string>;
  // Its page in the encyclopedia (OR-2513): what it is, defined; who becomes one; how folk see them, what they are
  // trusted and feared for; where they gather; and what they are paid. Each a short paragraph in the setting's voice.
  defined?: string; becomes?: string; regard?: string; gather?: string; paid?: string;
  goodSaves?: ('fortitude' | 'reflex' | 'will')[];
  name: string; description: string; hitDie: number; attributes: Partial<Record<Attribute, number>>; gold: number;
  abilities: string[]; playable?: boolean; adventuring?: false; skills?: string[];
  // The standing a calling is born to, and taken by alone (the aristocrat's noble): never a heroic calling.
  standing?: string;
  // The skills the calling can take up with a level's development, beyond those it starts with: what a warrior or
  // a thief might learn on the road, each opening acts in the world (see Advancement.teachable).
  learns?: string[];
  // What the calling means in play, in a sentence or two for the player choosing it.
  practice?: string;
  specializations?: string[]; weapons: string[]; armor: string[]; startingGear?: string[];
  // What the calling brings at later levels: techniques learned and calling traits taken (Kyr's own progression).
  features?: CallingFeature[];
  proficiencies: {
    weapons: Proficiencies; armor: Proficiencies; items?: Proficiencies & { withoutTradition?: string };
  };
  // Orsino's maxSpellSlotsForCombatant: base plus 2 + level, plus a multiple of a positive attribute modifier.
  slots: { base: number; attribute?: Attribute; multiplier?: number };
  // Spell slots by spell level for each character level (row 0 is level 1); a high casting attribute adds the SRD's
  // bonus slots (Spellcasting.bonus). Cantrips need no slot.
  spellcasting?: { attribute: Attribute; slots: number[][] };
  // Of its abilities, the spells everyone of the calling knows beside their own, which name a slot only after those: a
  // cleric's prayers of letters and of fog (OR-11120).
  besides?: string[];
  // A psion's power points for each character level (row 0 is level 1), the attribute's modifier added: the one pool
  // (mana) its powers spend, every point back on a long rest (the 3.5 SRD's Psion, OR-2440).
  powers?: { attribute: Attribute; points: number[] };
  // Never drawn for one of the world's people whose calling is not given (the mystic, few and new to the world).
  drawn?: false;
  // Where it stands in a fight: in the rear, behind those who fight hand to hand (a mage), or in front (unstated).
  rank?: 'rear';
  omits?: Omissions; source: Source;
}
export interface CallingFeature { level: number; abilities?: string[]; traits?: string[] }
export interface Background {
  name: string; use: 'background' | 'profession'; attributes: Partial<Record<Attribute, number>>; gold: number;
  requiredClass?: string; skills?: string[]; gear?: string[]; offers?: { kind: string; text: string; fee: number }[];
  routine?: string; contact?: { channel: 'tavern' | 'temple' | 'market' | 'road'; text: string; alone?: true }; source: Source;
  // The kind of background it is (wild country, the roads, a trade), and Orsino gear Kyr does not have.
  kind?: string; omits?: Omissions;
}
// The quality a check of it rests on (a d20 and that quality's modifier: see Checks), for a skill that is tried.
// A means held (`means`): what the company has to hand, or has been given to say (a light, the Wardens' oath), not a
// craft learned: it opens what needs it as a skill does, and is listed apart from what anyone knows (the owner, 7
// November: Light and the singers' knell had been listed among the skills).
// several: its name is of several things, and is told so ("Your rites of the dead make it out": OR-12146).
export interface Skill { name: string; description: string; source: Source; rests?: Attribute; means?: boolean;
  several?: true }
export interface WeaponStats {
  damage: string; type: string; kind?: string; weight?: string; missile?: true; intercept?: true; natural?: true;
  // What its blow carries beside its damage type, for a defense that it passes (silver, magic: see Defenses).
  tags?: string[];
  // false: its blow sets off none of the conditions its damage type triggers (an unarmed strike: the SRD's stuns no
  // one by its kind, where Orsino's bludgeoning had stunned a warrior at a bare-handed commoner's first blow: OR-2660).
  triggers?: false;
}
export interface ArmorStats { ac: number; weight: string; type: string }
export interface ItemKind {
  name: string; category: 'weapon' | 'armor' | 'tool' | 'gear' | 'consumable' | 'equipment' | 'treasure' | 'document';
  description: string; value?: number; mass?: number; carries?: number; slot?: string; use?: string;
  casterLevel?: number; modifiers?: Modifiers;
  weapon?: WeaponStats; armor?: ArmorStats; hooks?: Hooks;
  // How it breaks, where a blow can break it (Breaking): an indestructible thing says nothing.
  breaks?: import('./breaking').Breaks;
  // Worn, it takes the whole of the first blow that lands, and is gone (Shields.spares).
  spares?: true;
  // What it burns, lit (a lantern burns lamp oil): an item kind whose use is the light it gives.
  fuel?: string;
  // Eaten, not used (bread and cheese carried from home): the company's meal, by belongings.kyr's eat_item (food).
  food?: true;
  // A map of the country it was drawn in: whoever carries it knows the places and ways about them (HexView).
  charts?: true;
  // How many times it can be used before it is spent (a wand of magic missile's twenty); once, unless it says.
  charges?: number;
  // What it brings whoever carries it equipped as if they were trained in it: magic only (a feather that keeps its
  // bearer from falling, a playbill that grants what it says). A tool brings no expertise (the owner, 7 November).
  grants?: { ability?: string; skill?: string }; unsupported?: Omissions; source: Source;
  // A professional's tool (thieves' tools, a holy symbol, an instrument): it improves the checks of its skills by one
  // trained in them, and lends one who is not nothing at all (see Checks.bonus).
  tool?: string[];
  // An ordinary thing's direct use, which anyone can make of it (a shovel digs, pitons and a ladder climb, a glossary
  // gives the old script's letters): whoever carries it meets a way's or a change's need of the skill, and does a
  // little better at its checks; it is no training in it.
  aids?: string[];
  // What it does the work of, where a way or a change asks for that (a climbing harness has its rope; flint and steel
  // strikes the flame a change wants): a kind of thing or a capability, met by whoever carries this (passages.kyr's
  // servesAs, in meets). It is not that thing held ready: a tinderbox is no torch held up to a pack (capable).
  serves?: string[];
  // What of the source a generated item leaves out, and why (a container's capacity: Kyr does not count it).
  omits?: Omissions;
  // A stone's rank (data/catalog/items/gems.json): what one of it is worth, before its cut, size and clarity; and
  // a thing's plate, where one is drawn (data/paintings/gems.json and gear.json: gems/<id>, gear/<id>).
  rank?: string; portrait?: string;
  // What it is made of (data/catalog/materials.json), where it is a base with a material laid over it (dagger/silver).
  material?: string;
  // What it points its bearer toward: one of the canon's identities (data/imbar), never a place or a map's cell, so it
  // resolves to wherever a world builds that one (the Dun Rìerdan waystone: dun_ri, the City of Seven Towers).
  points?: string;
  // Where it lies among the loot a room may hold (see LootTables): its own tier, where its worth would put it wrong;
  // or none, where it is no ruin's to hold (a pack mule).
  tier?: string; drops?: boolean;
  // Why a thing has no use of its own in play and is kept for none (a gown is for being seen in): its entry says so
  // (src/handbook/gear-uses.ts). Never beside a use.
  idle?: string;
  // A charm (the arcana: the owner, 29 November; doc/design/arcana-2026-11-29.md (archived: docs-prune-2026-12-28)):
  // what it gives carried, in the pack,
  // beside what it gives worn in the charm slot (modifiers, the larger); what it would add to a weapon it is grafted
  // onto; and whether it is a black card. What it teaches, kept, is the world's (data/rules/arcana.kyr).
  charm?: Charm;
  // Another kind of charm, set in the socket of a spell's place and not worn (DR-710): what it does to the spell that
  // stands there.
  socket?: import('./shots').Shot;
}
// gives: the capabilities it lends whoever has it about them, carried or worn (the Bonfire's light: it burns in the
// dark, OR-7987), projected with what they carry, as a lit candle's light is, never latched by a rule.
// told: what it is said to do in plain words, where it is offered (creation's card step, the reference): its gift
// carried, its battle technique, its price and its perk (the rules are Kyr's).
// arcanum: a card of the Major Arcana (doc/design/direction-2026-12-01-perks.md (archived: docs-prune-2026-12-28)): its
// number, its gift and its binding
// drawback in plain words, the engine's elements it touches, the row each half not yet built waits on (such a card is
// never dealt: the draw shows nothing that does not hold), and the rows of the design's further facets of it.
export interface Charm {
  carried: Modifiers; gives?: string[]; graft?: number; black?: boolean;
  told?: { gift: string; battle?: string; price: string[]; perk: string };
  arcanum?: { n: number; gift: string; bound: string; touches: string; unbuilt?: { gift?: string; bound?: string };
    after?: string[] };
}
export type Alignment = 'lawful good' | 'neutral good' | 'chaotic good'
  | 'lawful neutral' | 'neutral' | 'chaotic neutral'
  | 'lawful evil' | 'neutral evil' | 'chaotic evil';
export interface Domain {
  name: string; alignment: 'good' | 'neutral' | 'evil'; description?: string; spellDomain?: string;
  blessing?: { modifiers: Modifiers; omits?: Omissions; unsupported?: Omissions }; source: Source;
}
export interface Deity {
  // epithet: how its own lore titles it ("Mother of the Gods"), said after its name at its shrines (OB-13).
  name: string; epithet?: string; domains: string[]; gender?: string; observance?: string;
  blessing?: { id: string; name: string; effect: string }; source: Source;
}
// A material (data/catalog/materials.json): what it is called, what kind of stuff, how hard (1 soft to 10), and how it
// looks, for whoever paints or says it.
export interface Material {
  name: string; kind: string; hardness: number; looks: string; source: Source;
  // The attack tag a weapon of it carries, for a guard it passes (silver, cold iron, adamantine: see Defenses).
  passes?: string;
}
export interface Plant {
  // The climates it grows in (RegionWeather.climate), where it does not grow in every one: bamboo and cinnamon in
  // the warm and wet, not a northern fishing town's garden (CO-18).
  climates?: string[];
  name: string; looks: string; habitats: string[]; source: Source;
  // Its plate (data/paintings/plants.json: plants/<id>), where one is drawn.
  portrait?: string;
  // What it is good for (medicine, food, poison, material), and how common it is where it grows: a plant with an
  // abundance is set wherever its habitat is, after the plants written before it (see RegionGrowth).
  uses?: string[]; abundance?: number;
  // A plant that can be gathered: what a stand of it looks like where it grows, what is gathered from it (an item of
  // the kind it yields), and how much a stand gives before it is stripped.
  stand?: string; yields?: string; gathered?: string; count?: number;
  // And anything else cut from it that is not what it yields (a long pole from the willows), and how many.
  cut?: { yields: string; gathered: string; count?: number };
  // The rock it does best on (data/catalog/geology.json's formations: heather on granite and peat, selfheal on the
  // limestone), where it is twice as common (see RegionGrowth).
  grounds?: string[];
}
// A kind of country (data/catalog/habitats.json): what it is on the land — the land covers, region terrains, kinds of
// site and road forms that are it, and whether it is the ground beside water — and Orsino's terrain.
export interface Habitat {
  // Fixed forms named for this habitat alone, alongside the base kinds that live there.
  encounters?: string[];
  name: string; orsino?: string; covers?: string[]; terrains?: string[]; sites?: string[]; forms?: string[];
  water?: boolean;
  // A habitat of the ground beside the sea (what lives in the sea is seen from its shore).
  shore?: boolean;
}
export interface Procedure { name: string; effect: string; description: string }
// The numbers and ids the rules of a fight turn on (data/catalog/vocabulary.json's combat): see its about.
export interface Combat {
  deathSave: number; triggerSave: number; triggerTurns: number; summons: { base: number; perLevels: number };
  flee: { die: string; atMost: number }[]; systemShock: number;
  // The turns a technique rests, the moves that rest not at all, and the recoveries that are a night's (an inn's bed,
  // a camp), for an ability that recharges only by night or by day (Ability.recharges).
  recharge: { technique: number; free: string[]; nights: string[] };
  fist: { id: string; name: string; damage: string; type: string; natural: boolean; triggers?: false };
  ids: { slain: string; raising: string; roughRest: string; beddedRest: string; shelteredRest: string; care: string;
    drained: string; whetted: string };
  // Orsino's spells a day for a creature with no calling (Combat.maxSpellSlotsForLevel: 2 + level), which its own
  // powers draw on; and the shapes of the areas the catalog's abilities name none for.
  castings: { base: number; perLevel: number }; areas: Record<Area, string[]>;
  // The tags an attack can carry, and what the telling says a defense did (see Defenses).
  defenses: { attackTags: string[]; told: Record<'immune' | 'resisted' | 'reduced' | 'passed' | 'stopped', string> };
}
