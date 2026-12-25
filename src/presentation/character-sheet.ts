import { RuleConstants } from '../ports/rule-constants';
import { Callings } from '../ports/callings';
import { Traits } from '../ports/traits';
import { CharacterFacts } from '../rules/character-facts';
import { Identities } from '../rules/identities';
import { BackgroundCatalog } from '../rules/background-catalog';
import type { ItemCatalog } from '../item-catalog';
import { Content } from '../content';
import { CombatProjection } from '../combat-projection';
import { Effects } from '../effects';
import { Burden } from '../rules/burden';
import { Fighting } from '../rules/fighting';
import { Checks } from '../rules/checks';
import { Advancement } from '../rules/advancement';
import { Searching } from '../rules/searching';
import { PartyCapabilities } from '../rules/party-capabilities';
import { Overlays } from '../overlays';
import { CreatureSchema, type Attribute, type Creature } from '../creature';
import type { CampaignView } from '../campaign-view';
import { ModuleWriter } from 'kyr-lang';
import { Openings } from './openings';
import { MechanicsText } from './mechanics-text';
import { PoolsTold } from './pools-told';
import { SkyGifts } from '../rules/sky-gifts';
import { PerkText } from './perk-text';
import { QualityWords } from './quality-words';
import { SettingPort } from '../ports/setting-port';
import { Persona } from '../ports/persona';
import { Roles } from '../ports/roles';
import { PersonaStory, type PersonaShown } from './persona-story';
import { CampaignReading } from './campaign-reading';
import { CompanySenses } from './company-senses';
import { BattleLines, type BattleLine } from './battle-line';
import { DoesRows, type DoesRow, type KnownSpell, type SpellSlots } from './does-rows';
import { WornSlots, type WornSlot, type Load } from './worn-slots';
import { WeaponMeasure } from './weapon-measure';

export interface QualityRow {
  id: Attribute; name: string; score: number; base: number;
  // The name said short, as a stat block says it (STR, DEX): for a line too narrow for the whole (OR-2544).
  short: string;
  // The score said as a graded word (QualityWords: mighty, nimble, brilliant).
  word: string;
  // What the page says of it in words: its graded word, the caption under its modifier. The sheet says both, the
  // modifier large and the word under it (doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28),
  // reversing OR-7410 for the sheet
  // alone: the owner's 3 December objection was to the two said as equals, "robust 13").
  said: string;
  // The modifier a check on it adds (the check's), the sheet's figure for it: "+3".
  mod: number;
  // What a fight reads (Orsino's rounding) and what a check reads (rounded down): the same score, two rules.
  fight: number; check: number;
  // What it bears on, read in the quality's focus with its score.
  rests: string;
}
// sure: a check of it never fails them (a perk that proves it), theirs by training or not.
export interface SkillRow { id: string; name: string; text: string; from: string; check?: number; means?: boolean;
  sure?: true }
// A save says, as fields, the quality it rests on and what it holds out against (OR-5200: the page had read them back
// out of its label, "Against poison and disease (Constitution)").
// Where some kinds of a save hold out better than the rest (a perk's +2 against charms), each figure with the kinds it
// holds against, lowest first ("+1 sleep", "+2 magic, charms and fear"), so that no kind is said twice.
// A save is said the SRD's way besides (short and line: "CON save +2", "WIS save +4 · magic, charms and fear +5").
export interface Bearing { label: string; value: string; quality?: string; against?: string;
  parts?: { value: string; against: string }[]; short?: string; line?: string }
// What a member is, worked out by the rules the game plays by, never written beside them: their qualities as they
// stand (equipment, wounds and conditions counted), how they fight and are fought, their saves, and their skills.
export interface CharacterSheet {
  qualities: QualityRow[]; fighting: Bearing[]; saves: Bearing[]; skills: SkillRow[];
  // Their fight in figures, for the head of the page (BattleLines): the blow, the die, the armour, their best.
  battle?: BattleLine;
  // What they do (section B): every act they can choose, each by its kind and its dice (DoesRows); and a caster's
  // slots by level with the difficulty their spells are resisted at.
  does: DoesRow[]; spellcasting?: SpellSlots;
  // Every spell they know and can cast, in a fight or outside one, for the page that shows them (HeroShown.known).
  known?: KnownSpell[];
  // What they carry (section C): the body plan, every slot in the body's order with what is worn in it (WornSlots),
  // and how much they carry against what they can.
  worn: WornSlot[]; burden: Load;
  // A specialist's school or domain, which its first spells are of (Orsino's specialists).
  specialty?: { name: string; about: string; of: string; prayers: boolean };
  // The sign they were born under and every gift of it, each by its rule (OR-117: "Just give them both things").
  born?: { sign: string; gifts: string[] };
  // The perk a life began with, by its name and what it says (OR-1975's "what sets one apart").
  apart?: { name: string; line: string };
  // What they are at heart (Roles), and what it lets them do and where, by its perk's own sentence.
  heart?: { name: string; line?: string };
  // The perks their levels gave them, each by its name and what it lets them do (OR-11094): one a rule goes by is in no
  // figure of theirs, and once taken had been said nowhere again.
  perks?: { name: string; lets: string }[];
  // Who they are, told by what stands out in them (PersonaStory, DR-415), and every graded word of eco's they have, as
  // the world holds them (core.kyr's persona), never a figure; a quality's own faculty (the brawn of strength, the
  // acuity of intelligence) is said once, by the quality's word, not again here (OR-7999).
  persona?: PersonaShown;
}
// One way to spend a level's development, with what it would change, worked out by doing it to a copy.
export interface DevelopmentOption {
  kind: 'quality' | 'skill'; id: string; name: string; text?: string; changes: string[];
  // What it would open that the company has come to and cannot do now (see Openings): "the gauge shaft, to the
  // gauge stone".
  opens?: string[];
  // The command that spends it, when the engine offers it now (awake, and somewhere it can be taken in); when it does
  // not, why not.
  command?: string; why?: string;
}
export interface Development { left: number; options: DevelopmentOption[] }
// Someone who would join the company, as they would come to it: what they are, what they ask, and their sheet.
export interface Recruit {
  line: string; level: number; hp: number; maxHp: number; hire: number; sheet: CharacterSheet;
  techniques: { name: string; text: string }[];
}

export class CharacterSheets {
  static readonly names: Record<Attribute, string> = { strength: 'Strength', dexterity: 'Dexterity',
    constitution: 'Constitution', intelligence: 'Intelligence', wisdom: 'Wisdom', charisma: 'Charisma' };
  static readonly shorts: Record<Attribute, string> = { strength: 'STR', dexterity: 'DEX', constitution: 'CON',
    intelligence: 'INT', wisdom: 'WIS', charisma: 'CHA' };
  // The six in the order the SRD gives them (STR, DEX, CON, INT, WIS, CHA): the body's three, then the mind's.
  static readonly srd: readonly Attribute[] = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom',
    'charisma'];
  static readonly rests: Record<Attribute, string> = {
    strength: 'blows struck with a weapon in hand, and what they do; lifting and climbing',
    dexterity: 'how hard you are to hit; shots from a bow or a sling; locks, traps and going unseen',
    constitution: 'hit points at each level; holding out against poison, bleeding and stunning',
    intelligence: 'old histories, scripts and the workings of magic; a mage\'s spells',
    wisdom: 'reading people and country; tending wounds; holding out against fear and charms; a cleric\'s prayers',
    charisma: 'talking people round, or down; a lie that holds; a bard\'s songs' };
  // A member of a campaign's company: their sheet, and their development with what the world offers of it now.
  // Where the member stands is unlit or not (at.unlit): a flame borne is lit there, or put out and carried.
  static of(campaign: CampaignView, c: Creature, at: { ref?: string; offered: Set<string>; unlit?: boolean }) {
    const world = campaign.world;
    const named = this.capabilities(campaign.module.entities);
    const asleep = !!at.ref && world.relates('awake') && !world.test(ModuleWriter.call('awake', at.ref));
    const catalog = campaign.catalog;
    // What a skill would open is asked only of a member with a development to make (OR-861): every member's sheet on
    // every page had read it, most with none to make.
    const developing = !!c.state.advances?.qualities && c.state.hp > 0;
    const development = this.development(catalog, c, {
      ...at, ...developing ? { opens: Openings.of(campaign) } : {}, named,
      why: asleep ? `Not while ${c.name} sleeps` : 'Not just now' });
    const kept = this.sheet(catalog, c), sheet = { ...kept, worn: WornSlots.lit(kept.worn, c, !!at.unlit) };
    const persona = at.ref ? this.persona(campaign, at.ref, c) : undefined;
    return { sheet: persona ? { ...sheet, persona } : sheet, ...development ? { development } : {} };
  }
  // A member's persona as the world holds it (the company's own knowledge of itself: CompanySenses), told by what
  // stands out in them (PersonaStory), never its figures. None where the world holds none of it. The words that grade
  // a quality's faculty (QualityWords.faculty: intellect, might) are left to the quality's own word, which the sheet
  // says from the score the rules read (the cold rounds' "INTELLIGENCE dense" beside "Mental incisive": OR-7999).
  static persona(campaign: CampaignView, ref: string, c: Creature): PersonaShown | undefined {
    const held = CompanySenses.persona(campaign, ref, Persona.order);
    return held && this.told(campaign.catalog, c, held, { pronouns: CampaignReading.pronoun(campaign, ref) });
  }
  // Somebody told, wherever they are met (a member's page, a life being made, one who would join the company): by the
  // trade they had, the armour and the weapon they are seen with, and their persona's words.
  static told(catalog: ItemCatalog, c: Creature, held: Record<string, number>,
    who: { pronouns?: string | undefined; name?: string }): PersonaShown {
    const trade = CharacterFacts.given.backgrounds()[c.backgroundId ?? ''], { worn } = this.sheet(catalog, c);
    const [armour, hand] = ['body', 'weapon'].map(s => worn.find(w => w.slot === s)?.item?.name.toLowerCase());
    // A human of no calling is as most people are: nothing to tell.
    const kind = this.kind(catalog, c).replace(/ ?commoner$/, '');
    return PersonaStory.of(who.name ?? c.name, who.pronouns, held, { ...kind !== 'human' ? { kind } : {},
      ...trade ? { trade: BackgroundCatalog.called(trade, who.pronouns).toLowerCase() } : {},
      ...armour && armour !== 'clothing' ? { worn: armour } : {}, ...hand ? { hand } : {} });
  }
  // Their people and their calling: "elf mage".
  private static kind(catalog: ItemCatalog, c: Creature): string {
    return `${Content.race(catalog, c.raceId)?.name ?? c.raceId} ${Content.classes[c.classId ?? '']?.name ?? ''}`
      .trim().toLowerCase();
  }
  // The module's skills, found once for its entities (again where they grow), not by going through every entity for
  // every member's sheet on every page (OR-863).
  private static capabilities(entities: CampaignView['module']['entities']): ReadonlySet<string> {
    const had = this.named.get(entities);
    if (had?.length === entities.length) { return had.ids; }
    const ids = new Set(entities.filter(e => e.type === 'capability').map(e => e.id));
    this.named.set(entities, { length: entities.length, ids });
    return ids;
  }
  private static readonly named = new WeakMap<CampaignView['module']['entities'],
    { length: number; ids: ReadonlySet<string> }>();
  // Someone the company could ask to join, seen before it asks: the cold playtest could not see what a recruit could
  // do until they had joined, and paid for it.
  // called: as the page calls them, whose name may not be known yet.
  static recruit(campaign: CampaignView, group: string, acts: { command?: string; children?: unknown[] }[],
    called?: string): { recruit?: Recruit } {
    if (!this.asks(acts)) { return {}; }
    const id = campaign.readout.inhabitants[group]?.[0], c = campaign.readout.creatures.find(x => x.id === id);
    if (!c) { return {}; }
    const hire = this.hire(campaign, group);
    const sheet = this.sheet(campaign.catalog, c);
    const persona = c.persona ? this.told(campaign.catalog, c, Persona.unpack(c.persona),
      { name: (called ?? c.name).split(', ')[0]!, pronouns: CampaignReading.pronoun(campaign, group) }) : undefined;
    const techniques = [...c.base.abilities ?? [], ...Roles.grants(c.role)]
      .map(a => Content.abilities.find(x => x.id === a)).filter(a => !!a)
      .map(a => ({ name: a.name, text: MechanicsText.full(a, { ...Object.fromEntries(CreatureSchema.attributes
        .map(q => [q, c.base[q]])), level: c.base.level, bonusSpellDC: 0 }) }));
    return { recruit: { line: this.kind(campaign.catalog, c), level: c.base.level, hp: c.state.hp,
      maxHp: c.base.maxHp, hire, sheet: persona ? { ...sheet, persona } : sheet, techniques } };
  }
  // Whether among what can be done with someone is asking them to join.
  // What someone who would join asks to be paid for it (none where no one asks).
  static hire(campaign: CampaignView, group: string): number {
    const world = campaign.world;
    return world.relates('willing') ? world.number(ModuleWriter.call('hire', group)) : 0;
  }
  private static asks(acts: { command?: string; does?: string; children?: unknown[] }[]): boolean {
    return acts.some(a => (!!a.command && a.does === 'recruit') || this.asks((a.children ?? []) as typeof acts));
  }
  // A sheet is the record's and its kinds': a record is replaced when it changes, never changed where it lies
  // (CreatureStore), so one worked out for a record is its sheet for as long as it lies there, not worked out again on
  // every page (OR-1362: every member's sheet, every hour of a wait). Only the last record's of each creature is kept
  // (not every record a past world still holds), and the few lately asked for. Never changed by its reader.
  static sheet(catalog: ItemCatalog, c: Creature): CharacterSheet {
    const had = this.sheets.get(c.id);
    if (had && had.of === c && had.catalog === catalog && this.keeping) { return had.sheet; }
    const sheet = this.made(catalog, c);
    this.sheets.delete(c.id); this.sheets.set(c.id, { of: c, catalog, sheet });
    if (this.sheets.size > 32) { this.sheets.delete(this.sheets.keys().next().value!); }
    return sheet;
  }
  private static readonly sheets = new Map<string, { of: Creature; catalog: ItemCatalog; sheet: CharacterSheet }>();
  // Off (the screen's oracle), every sheet is worked out afresh.
  static keeping = true;
  private static made(catalog: ItemCatalog, c: Creature): CharacterSheet {
    const f = CombatProjection.fighter(catalog, c, 'fighters'), scores = Effects.scores(f);
    return {
      qualities: this.srd.map(id => ({ id, name: this.names[id], short: this.shorts[id],
        score: scores[id], base: c.base[id], word: QualityWords.of(id, scores[id]),
        said: QualityWords.of(id, scores[id]), mod: this.check(catalog, c, id),
        fight: Fighting.statMod(scores[id]), check: this.check(catalog, c, id), rests: this.rests[id] })),
      fighting: this.fighting(catalog, c), saves: this.saves(catalog, c), skills: this.skills(catalog, c),
      battle: BattleLines.of(catalog, c), ...DoesRows.of(catalog, c),
      worn: WornSlots.of(catalog, c), burden: WornSlots.load(catalog, c),
      ...this.specialty(c), ...this.born(c), ...this.apart(c), ...this.heart(c),
      ...this.perks(c) };
  }
  // What a check on a quality adds: its modifier, rounded down.
  private static check(catalog: ItemCatalog, c: Creature, id: Attribute): number {
    return Math.floor((catalog.quality(c, id) - 10) / 2);
  }
  // The sign and its gifts as the reference says them ("Quick: +2 initiative.").
  private static born(c: Creature): Pick<CharacterSheet, 'born'> {
    const sign = SettingPort.sky.signs.find(s => s.id === c.sign);
    return sign ? { born: { sign: sign.name.replace(/^the /, 'The '), gifts: SkyGifts.of(c.sign)
      .map(g => this.gift(g)) } } : {};
  }
  private static heart({ role }: Creature): Pick<CharacterSheet, 'heart'> {
    if (!role) { return {}; }
    const line = Traits.of(Roles.perk(role) ?? '')?.description;
    return { heart: { name: Roles.named(role), ...line ? { line } : {} } };
  }
  private static apart(c: Creature): Pick<CharacterSheet, 'apart'> {
    const perk = (c.traits ?? []).map(id => Traits.of(id)).find(t => t?.category === 'perk' && t.perk?.offered === 'creation');
    return perk ? { apart: { name: perk.name, line: perk.description ?? '' } } : {};
  }
  private static perks(c: Creature): Pick<CharacterSheet, 'perks'> {
    const perks = (c.traits ?? []).map(id => Traits.of(id)).filter(t => t?.category === 'perk' && t.perk?.offered !== 'creation');
    return perks.length ? { perks: perks.map(t => ({ name: t!.name, lets: PerkText.sheet(t!) })) } : {};
  }
  // A gift by name and what it does, the name said once: a gift whose one perk is called as it is ("Lamplit eye:
  // +2 to searching") already begins with it (OR-258).
  private static gift(id: string): string {
    const trait = Traits.table()[id], name = trait?.name ?? id;
    const modifiers = MechanicsText.modifiers(trait?.modifiers ?? {});
    const perks = (trait?.perks ?? []).filter(p => p.environment || p.weapon || p.triggers || p.bonuses)
      .map(p => PerkText.of(p));
    const skills = (trait?.skills ?? []).map(skill => skill.replaceAll('_', ' '));
    const said = [...modifiers.length ? [`${modifiers.join(', ').replace(/^./, c => c.toUpperCase())}.`] : [], ...perks,
      ...skills.length ? [`Skilled in ${skills.join(' and ')}.`] : []].join(' ');
    return said.startsWith(`${name}: `) ? said : `${name}: ${said}`;
  }
  // What a specialist is, by its school or domain: a cleric of the death domain prays curses and drains, which the
  // Bushweald play met under nothing but the calling's "Prayers that heal and protect".
  private static specialty(c: Creature): Pick<CharacterSheet, 'specialty'> {
    const t = (c.traits ?? []).map(id => Traits.table()[Identities.given.resolve('traits', id)]).find(x => x?.spellAccess);
    const access = t?.spellAccess, of = access?.domain ?? access?.school ?? access?.focus?.toLowerCase();
    return t && access && of && of !== 'all' ? { specialty: { name: t.name, about: t.description ?? '', of,
      prayers: access.tradition === 'divine' } } : {};
  }
  // What an armour class is made of, from the fight's own reckoning (Fighting.armorParts), lower the harder to strike:
  // ": 10, less 3 for the ring mail and 3 for Dexterity, 1 for what else they have" (OR-10211: ring mail read 5 on
  // one sheet and 3 on a hireling's, the wearers' Dexterity and an elf's agility unsaid).
  private static armourMade(combatant: Parameters<typeof Fighting.armorParts>[0], worn?: string): string {
    const p = Fighting.armorParts(combatant), less = [p.armour ? `${p.armour} for ${worn ? `the ${worn}` : 'armour'}`
      : '', p.hide ? `${p.hide} for the hide` : '', p.dexterity > 0 ? `${p.dexterity} for Dexterity` : '',
    p.effects < 0 ? `${-p.effects} for what else they have` : ''].filter(Boolean);
    const more = [p.dexterity < 0 ? `${-p.dexterity} for Dexterity` : '', p.effects > 0 ? `${p.effects} for what else`
      : ''].filter(Boolean);
    if (!less.length && !more.length) { return ''; }
    return `: 10${less.length ? `, less ${this.and(less)}` : ''}${more.length ? `, more ${this.and(more)}` : ''}`;
  }
  private static and(xs: string[]): string { return xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)!}` : xs[0]!; }
  // How the member fights and is fought: what they strike with and what a blow does, what they need on the die to
  // land one, and what a common foe needs to land one on them.
  static fighting(catalog: ItemCatalog, c: Creature): Bearing[] {
    const f = CombatProjection.fighter(catalog, c, 'fighters'), combatant = Effects.combatant(f);
    const ac = Fighting.armorClass(combatant), blow = WeaponMeasure.of(catalog, c), { bonus } = blow;
    const worn = (c.state.inventory ?? []).find(i => i.equipped && catalog.find(i.definition)?.armor);
    return [
      // One reckoning of the blow, which the store's comparisons read too (WeaponMeasure).
      { label: 'Strikes with', value: `${blow.name.toLowerCase()}: ${blow.damage}`
        + `${bonus > 0 ? ` + ${bonus}` : bonus < 0 ? ` - ${-bonus}` : ''}${blow.added} ${blow.type}`
        + `${blow.floor ? ' (minimum 1)' : ''}` },
      { label: 'To land a blow', value: `${blow.need} or more on the die against someone unarmoured` },
      { label: 'Armour', value: `${worn ? catalog.get(worn.definition).name : 'none'} (armour class ${ac}${
        this.armourMade(combatant, worn ? catalog.get(worn.definition).name.toLowerCase() : undefined)})` },
      { label: 'To be struck', value: `a common foe needs ${Math.min(20, Math.max(2, Fighting.thac0(1) - ac))} or more` },
      ...this.quick(f), ...this.proof(f),
      { label: 'Hit points', value: `${c.state.hp} of ${f.maxHp}` }, ...this.drained(catalog, c, f.level),
      // What they can carry, and what they do (Burden: ten and twice their strength; a belt, a card of Summer, a perk
      // that raises it showed nowhere on the sheet: the sheet census's capacity, OR-8179).
      { label: 'Can carry', value: `${Burden.capacity(catalog, c)}, carrying ${Burden.load(catalog, c)}` },
      // Whether they find what is hidden, searching: the best of the company's does, every time or never (Searching).
      { label: 'To find what is hidden', value: `${Searching.score(c)}, where ${Searching.difficulty} finds it` },
      { label: 'Each level adds', value: `1d${Callings.table()[c.classId ?? '']?.hitDie ?? 6}`
        + `${Fighting.statMod(c.base.constitution) ? ` ${this.signed(Fighting.statMod(c.base.constitution))}` : ''}`
        + ' hit points' }];
  }
  // Who goes first in a fight: what is added to the roll for it, where anything is (the quality, a perk: Tactician).
  private static quick(f: ReturnType<typeof CombatProjection.fighter>): Bearing[] {
    const n = Fighting.statMod(Effects.scores(f).dexterity) + (Effects.modifiers(f).initiative ?? 0);
    return n ? [{ label: 'To act first', value: `${this.signed(n)} on the roll` }] : [];
  }
  // What harms them less, or not at all, and what harms them more: their kind's, their traits', what they wear and
  // what they are under (the sheet census: a cold-proof ring had been nowhere on the sheet).
  private static proof(f: ReturnType<typeof CombatProjection.fighter>): Bearing[] {
    const m = Effects.modifiers(f), r = Object.entries(m.resistances ?? {});
    const less = r.filter(([, v]) => v > 0).map(([k, v]) => this.share(k, v));
    const more = r.filter(([, v]) => v < 0).map(([k, v]) => this.share(k, v));
    return [...less.length ? [{ label: 'Hurt less by', value: this.list(less.sort()) }] : [],
      ...m.immune?.length ? [{ label: 'Not hurt by', value: this.list([...m.immune].sort()) }] : [],
      ...more.length ? [{ label: 'Hurt more by', value: this.list(more.sort()) }] : [],
      // What their spells are harder to resist by (a focus, an amulet), and being out of reach (invulnerable): the
      // sheet census found both nowhere on the sheet.
      ...m.bonusSpellDC ? [{ label: 'Their spells', value: `${Math.abs(m.bonusSpellDC)} ${m.bonusSpellDC > 0 ? 'harder'
        : 'easier'} to resist` }] : [],
      ...m.bonusSpellDamage ? [{ label: 'Spell damage', value: `${this.signed(m.bonusSpellDamage)} damage` }] : [],
      ...m.bonusHealing ? [{ label: 'Healing', value: `${m.bonusHealing} more hit points restored` }] : [],
      ...m.evasion ? [{ label: 'To evade', value: m.evasion > 0 ? `${20 - m.evasion} or more avoids a hit`
        : `no hit is avoided (${this.signed(m.evasion)})` }] : [],
      // A skin of stone (OR-11181): what each blow is less by, and what passes it.
      ...m.reduces ? [{ label: 'Off each blow', value: PoolsTold.reduced(m.reduces) }] : [],
      ...Object.keys(m.resist ?? {}).length ? [{ label: 'Turns aside', value: Object.entries(m.resist!)
        .map(([kind, amount]) => `${amount} ${this.harm(kind)} damage per hit`).join(', ') }] : [],
      // A luck with the dice: a halfling's, or a perk's (OR-11094).
      ...m.rerollNaturalOnes ? [{ label: 'Rolls again', value: 'a 1' }] : [],
      ...m.rerollConcealment ? [{ label: 'Fighting blind', value: 'a blow lost to concealment is thrown again' }] : [],
      ...m.spellPenetration ? [{ label: 'Against spell resistance', value: `${this.signed(m.spellPenetration)} on the throw` }] : [],
      ...m.criticalRangeIncrease ? [{ label: 'A telling blow', value: `on ${20 - m.criticalRangeIncrease} or more` }] : [],
      ...m.concealment ? [{ label: 'Hard to place', value: `${m.concealment} blows in a hundred go wide` }] : [],
      ...m.untargetable ? [{ label: 'Out of reach', value: 'nothing can be aimed at them' }] : []];
  }
  // A kind of harm and by how much: a tenth's proof and a third's had read alike (the staves' census, OR-10498).
  private static share(kind: string, by: number): string {
    return `${this.harm(kind)} (${Math.round(Math.abs(by) * 100)}%)`;
  }
  private static harm(kind: string): string { return kind === 'all' ? 'every kind of harm' : kind; }
  // The saves, by the quality each rests on: the die, and the quality's modifier and the member's level added; and
  // where a kind of save among them has more (a perk's +2 against charms), that kind's said beside it.
  static saves(catalog: ItemCatalog, c: Creature): Bearing[] {
    const f = CombatProjection.fighter(catalog, c, 'fighters'), scores = Effects.scores(f);
    const kinds = RuleConstants.saveKinds as Record<string, Attribute>, by = new Map<Attribute, string[]>();
    for (const [kind, quality] of Object.entries(kinds)) {
      const word = this.harms[kind];
      if (word) { by.set(quality, [...by.get(quality) ?? [], word]); }
    }
    const all = Effects.saveModifier(f);
    // In the SRD's order (CharacterSheets.srd), each quality a save rests on.
    return this.srd.filter(q => by.has(q)).map(quality => {
      const list = by.get(quality)!, n = Fighting.statMod(scores[quality]) + f.level + all;
      const more = Object.entries(kinds).filter(([k, q]) => q === quality && this.harms[k])
        .map(([k]) => ({ word: this.harms[k]!, more: Effects.saveModifier(f, k) - all })).filter(x => x.more)
        .map(x => ` · ${x.word} ${this.signed(n + x.more)}`).join('');
      const parts = more ? this.parts(f, quality, n, all) : undefined;
      // The SRD's line: the save's figure, then each kind that differs, grouped by its figure ("· charms +4").
      const differs = (parts ?? []).filter(p => p.value !== this.signed(n)).map(p => ` · ${p.against} ${p.value}`).join('');
      return { label: `Against ${this.list(list)} (${this.names[quality]})`, value: `${this.signed(n)}${more}`,
        quality: this.names[quality], against: this.list(list), short: this.shorts[quality],
        line: `${this.shorts[quality]} save ${this.signed(n)}${differs}`, ...parts ? { parts } : {} };
    });
  }
  // A save's kinds grouped by what each adds, lowest first: "+1 sleep", "+2 magic, charms and fear".
  private static parts(f: ReturnType<typeof CombatProjection.fighter>, quality: Attribute, n: number, all: number):
    { value: string; against: string }[] {
    const kinds = RuleConstants.saveKinds as Record<string, Attribute>, by = new Map<number, string[]>();
    for (const [k, q] of Object.entries(kinds)) {
      const word = this.harms[k];
      if (q !== quality || !word) { continue; }
      const total = n + Effects.saveModifier(f, k) - all;
      if (!(by.get(total) ?? []).includes(word)) { by.set(total, [...by.get(total) ?? [], word]); }
    }
    return [...by].sort(([a], [b]) => a - b).map(([total, words]) => ({ value: this.signed(total),
      against: this.list(words) }));
  }
  // Levels taken by the dead, said plainly: what they stand at now, and what gives the rest back (see LevelDrain).
  static drained(catalog: ItemCatalog, c: Creature, level: number): Bearing[] {
    const lost = c.base.level - level;
    return lost ? [{ label: 'Drained', value: `${lost === 1 ? 'a level' : `${lost} levels`} taken: fighting as level ${level}`
      + ` of ${c.base.level}, with the hit points and spells of it, until a restoration at a temple or by a cleric` }] : [];
  }
  // What each kind of save holds out against, in words (the same words the techniques use).
  static readonly harms: Record<string, string> = MechanicsText.harms;
  // The skills the member brings, where each comes from, and what a check on it adds.
  static skills(catalog: ItemCatalog, c: Creature): SkillRow[] {
    return Object.entries(CharacterFacts.given.skills())
      .filter(([id]) => this.theirs(catalog, c, id) || this.raised(c, id))
      .map(([id, s]) => ({ id, name: s.name, text: s.description,
        from: this.theirs(catalog, c, id) ? this.from(c, id) : 'untrained',
        ...s.means ? { means: true } : {}, ...Checks.automatic(c, id) ? { sure: true as const } : {},
        ...Checks.qualities[id] ? { check: Checks.total(catalog, c, id) } : {} }));
  }
  private static from(c: Creature, id: string): string {
    if ((c.state.skills ?? []).includes(id)) { return 'taken up'; }
    if (Overlays.skills(c).includes(id)) { return 'background'; }
    if (PartyCapabilities.gifted(id, c)) {
      const perk = (c.traits ?? []).some(t => Traits.of(t)?.category === 'perk' && Traits.of(t)!.skills?.includes(id));
      return perk ? 'perk' : 'sign';
    }
    if ((Callings.table()[c.classId ?? '']?.skills ?? []).includes(id)) { return 'calling'; }
    return Checks.automatic(c, id) ? 'perk' : 'gear';
  }
  private static theirs(catalog: ItemCatalog, c: Creature, id: string): boolean {
    return PartyCapabilities.brings(catalog, id, c) || Checks.automatic(c, id);
  }
  // A skill they never learnt whose check a perk or their nature raises all the same (a feat's +2: the sheet census had
  // found it nowhere on the sheet).
  private static raised(c: Creature, id: string): boolean {
    return !!Checks.qualities[id] && Checks.racial(c, id) !== 0;
  }
  // A level's development: what is left to spend, and each way of spending it with what it would change; where the
  // engine offers it now, the command that spends it (`offered`: the member's commands, by id), and where it does
  // not, why not (`why`). Only skills the world has a use for are offered (`named`): a cleric was shown "Reading the
  // dead" in a world where nothing reads it, and could not take it.
  static development(catalog: ItemCatalog, c: Creature, at: { ref?: string; offered?: Set<string>;
    opens?: Map<string, string[]>;
    named?: ReadonlySet<string>; why?: string } = {}): Development | undefined {
    const left = c.state.advances?.qualities ?? 0;
    if (!left || c.state.hp === 0) { return undefined; }
    const skills = Advancement.teachable(catalog, c).filter(s => !at.named || at.named.has(s));
    const options = [...CreatureSchema.attributes.map(q => this.quality(catalog, c, q)),
      ...skills.map(s => ({ ...this.skill(catalog, c, s), ...at.opens?.get(s) ? { opens: at.opens.get(s)! } : {} }))];
    return { left, options: options.map(o => {
      const command = `${o.kind === 'quality' ? 'raise_quality' : 'learn_skill'}(${at.ref},${o.id})`;
      return at.ref && at.offered?.has(command) ? { ...o, command } : { ...o, why: at.why ?? 'Not just now' };
    }) };
  }
  private static quality(catalog: ItemCatalog, c: Creature, q: Attribute): DevelopmentOption {
    const after = structuredClone(c);
    after.base[q]++;
    const changes = this.compare(catalog, c, after);
    // Every check resting on the quality moves together: its modifier, before any training.
    const resting = Object.entries(Checks.qualities).filter(([id, at]) => at === q && CharacterFacts.given.skills()[id])
      .map(([id]) => id);
    const [was, now] = [c.base[q], after.base[q]].map(score => Math.floor((score - 10) / 2));
    if (resting.length && was !== now) {
      changes.push(`Checks on ${this.list(resting.map(id => CharacterFacts.given.skills()[id]!.name.toLowerCase()))}: `
        + `${this.signed(was!)} → ${this.signed(now!)}`);
    }
    return { kind: 'quality', id: q, name: this.names[q], text: `${c.base[q]} → ${c.base[q] + 1}`,
      changes: changes.length ? changes : ['Nothing yet: the next point after it will tell'] };
  }
  private static skill(catalog: ItemCatalog, c: Creature, id: string): DevelopmentOption {
    const after = structuredClone(c), skill = CharacterFacts.given.skills()[id]!;
    after.state.skills = [...after.state.skills ?? [], id];
    return { kind: 'skill', id, name: skill.name, text: skill.description,
      changes: [`A check on it: ${this.signed(Checks.total(catalog, c, id))} → ${this.signed(Checks.total(catalog, after, id))}`] };
  }
  // What differs between two sheets, said as the player would want it: "To land a blow: 9 → 8 or more".
  private static compare(catalog: ItemCatalog, before: Creature, after: Creature): string[] {
    const [a, b] = [this.sheet(catalog, before), this.sheet(catalog, after)];
    return [...this.differing(a.fighting, b.fighting), ...this.differing(a.saves, b.saves)];
  }
  // Rows matched by their labels, not their places: a row comes or goes with what it says (To act first, where nothing
  // is added to the roll, is not said; a quality raised can bring it).
  private static differing(a: Bearing[], b: Bearing[]): string[] {
    const was = new Map(a.map(r => [r.label, r.value])), now = new Map(b.map(r => [r.label, r.value]));
    return [...new Set([...was.keys(), ...now.keys()])].filter(l => was.get(l) !== now.get(l))
      .map(l => was.has(l) && now.has(l) ? `${l}: ${was.get(l)!} → ${now.get(l)!}` : now.has(l) ? `${l}: ${now.get(l)!}`
        : `${l}: ${was.get(l)!} → none`);
  }
  static signed(n: number): string { return n >= 0 ? `+${n}` : `−${-n}`; }
  static list(items: string[]): string {
    return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)!}`;
  }
}
