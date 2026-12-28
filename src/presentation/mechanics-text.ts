import { Metamagic } from '../rules/metamagic'; import { Expressions } from '../rules/expressions';
import { RuleConstants } from '../ports/rule-constants';
import { Traits } from '../ports/traits';
import { Abilities } from '../ports/abilities';
import { Bodies } from '../ports/bodies';
import { Lasting, type Duration } from '../rules/lasting';
import { Conditions } from '../ports/conditions';
import { Spellcasting } from '../rules/spellcasting';
import { Content } from '../content';
import { DreamText } from './dream-text';
import { Deem } from 'deem';
import { Bestiary } from '../ports/bestiary';
import type { Amount, ArenaAbility, Effect, Save, Target } from 'kyr-lang';
import { EffectSummary } from './effect-summary';
import { PoolsTold } from './pools-told';
import type { Modifiers } from '../rules/modifiers';
import type { Hooks } from '../rules/catalog-schema';

type Expression = Parameters<Deem['explain']>[0] & object;
type Interval = { min: number; max: number };
export interface AbilityText { summary: string; details: string[] }
// How a book tells an ability (the owner, 24 December: "we don't need to explain every condition every time in every
// spell; conditions can just be a wikilink"; OR-9870): each condition it names a link to the condition's own entry
// (link: the wikilink, or none where the book holds no entry for it), never its definition again, and what its page
// says already left out: its kind and slot (the kind line), how soon again (its facts), its save's difficulty and how
// long it lasts (its stat line, where that says one of each).
export interface Told {
  slot?: number; link?(status: string): string | undefined;
  elsewhere?: { kind?: boolean; touch?: boolean; again?: boolean; dc?: boolean; lasting?: boolean };
}

// Player-facing text derived from typed mechanics, so what an ability is said to do is what it does. With an actor's
// statistics, formulas are specialized to that actor (statMod(#strength) + 1d6 becomes 1d6 + 2).
export class MechanicsText {
  // The expressions' functions, the kernel's and the setting's, read when first asked (the setting gives its own
  // at boot: Expressions.extend).
  private static made?: Deem;
  private static get preview(): Deem {
    const stdlib = { ...Expressions.stdlib };
    return this.made ??= new Deem({ seed: 0, stdlib, pure: Object.keys(stdlib) });
  }
  private static readonly targets: Record<Target, string> = {
    enemy: 'one enemy', enemies: 'every enemy', ally: 'one ally', allies: 'every ally', party: 'the whole company',
    self: 'yourself', all: 'everyone', 'dead ally': 'a fallen ally', 'dead enemy': 'a fallen foe',
    'random enemy': 'a random enemy', 'random enemies': 'random enemies', creature: 'one creature',
    it: 'what it is aimed at', here: 'the place' };
  // What an ability does, in words a player would use (Mission 16 found "You gain defending for 1 turn", "a will
  // save against 19" and costs in brackets mid-sentence): what it does, then what each condition it gives does, then
  // what kind of spell it is, what it takes and when it can be used again.
  static ability(ability: ArenaAbility, actor?: Record<string, number>, told?: Told): AbilityText {
    const text = EffectSummary.of(ability, (effect, target) => this.effect(effect, actor, target, told));
    const elsewhere = told?.elsewhere ?? {}, level = told?.slot ?? Metamagic.slot(ability);
    const costs = [elsewhere.kind ? '' : level ? `Takes ${level === 8 ? 'an' : 'a'} ${Spellcasting.ordinal(level)}-level slot.`
      : ability.spell ? DreamText.cantrip(ability) : ability.cost ? `Costs ${MechanicsText.points(ability.cost)}.` : '',
    this.waits(ability) && !elsewhere.again ? `${this.capitalize(this.waits(ability))}.` : '',
    ability.uses && !this.rested(ability) ? `${this.capitalize(this.times(ability.uses))} ${DreamText.span(ability)}.` : '']
      .filter(Boolean);
    const details = [...new Set(ability.effects.flatMap(e => e.kind === 'apply' ? [e.status]
      : this.triggered(e).map(([id]) => id)))].filter(id => !told?.link?.(id)).map(id => this.condition(id, actor))
      .filter((d): d is string => !!d);
    const kind = ability.spell?.tradition ?? '', an = /^[aeiou]/.test(kind) ? 'An' : 'A';
    const spell = !ability.spell || elsewhere.kind ? [] : ability.spell.level ? [`${an} ${kind} spell of the ${Spellcasting.ordinal(ability.spell.level)} level.`]
      : [];
    // A power whose doing is the world's says what it is for (Empathy: "The feeling under what someone says").
    const complex = !!Metamagic.form(ability.id) || EffectSummary.complex(ability);
    const summary = complex && ability.description ? ability.description : text ? `${this.capitalize(text)}.` : ability.description ?? ability.name;
    return { summary, details: [...details, ...spell, ...costs] };
  }
  // The pool an ability's cost is paid from, in the psion's word (the engine's mana: Spellcasting.points).
  static points(n: number): string { return `${n} power ${n === 1 ? 'point' : 'points'}`; }
  private static times(uses: number): string { return uses === 1 ? 'once' : uses === 2 ? 'twice' : `${uses} times`; }
  // Whether what is spent of it comes back with any rest, as its author says (Second Wind).
  private static rested(ability: ArenaAbility): boolean {
    return !!ability.uses && Abilities.of(ability.id)?.recharges === 'rest';
  }
  // How long before it can be done again: its turns, or a rest where it is spent.
  private static waits(ability: ArenaAbility): string {
    if (this.rested(ability)) { return `${this.times(ability.uses!)}, until a rest`; }
    return ability.cooldown ? this.again(ability.cooldown) : '';
  }
  static again(cooldown: number): string { return `again after ${cooldown === 1 ? 'a turn' : `${cooldown} turns`}`; }
  // What an ability does besides the blow its card's odds tell, in a few words for the fight card: "it is prone for
  // 3 turns · again after 3 turns", "heal yourself for 1d10 + 1 (2–11) · again after 3 turns". The cards had said
  // only a blow's odds, alike for Strike, Cleave and Sweep, and nothing at all of Second Wind (the OWN-28 diagnosis).
  static gist(ability: ArenaAbility, actor?: Record<string, number>): string {
    if (EffectSummary.shared(ability) || EffectSummary.detailed(ability)) {
      return [this.ability(ability, actor).summary, this.waits(ability)].filter(Boolean).join(' · ');
    }
    const struck = ability.effects.some(e => e.kind === 'attack');
    const parts = ability.effects.filter(e => e.kind !== 'attack' || e.spillover).map(e => e.kind === 'attack'
      ? 'a killing blow carries on to another' : this.effect(e, actor, struck && e.target === 'enemy' ? 'it' : false));
    return [...parts, this.waits(ability)].filter(Boolean).join(' · ');
  }
  // What using an ability spends, in a few words: "1st-level slot", "cantrip", "2 power points", or nothing.
  static price(ability: ArenaAbility): string {
    const level = Metamagic.slot(ability);
    return level ? MechanicsText.slot(level) : ability.spell ? 'cantrip'
      : ability.cost ? MechanicsText.points(ability.cost) : '';
  }
  static slot(level: number): string { return `${['1st', '2nd', '3rd'][level - 1] ?? `${level}th`}-level slot`; }
  // The summary followed by what each condition it applies does.
  static full(ability: ArenaAbility, actor?: Record<string, number>, told?: Told): string {
    const t = this.ability(ability, actor, told);
    return [t.summary, ...t.details].join(' ');
  }
  static effect(e: Effect, actor?: Record<string, number>, again: boolean | string = false, told?: Told): string {
    const to = typeof again === 'string' ? again : again ? 'each of them' : e.target === 'random enemies' && e.count
      ? e.count.kind === 'literal' && e.count.value === 1 ? 'a random enemy'
        : `${this.amount(e.count, actor)} different enemies, drawn at random` : this.targets[e.target];
    const amount = 'amount' in e && e.kind !== 'summon' && e.amount ? this.amount(e.amount, actor) : '';
    const text = (() => {
      switch (e.kind) {
        case 'attack': return `weapon attack${e.toHit ? ` at ${e.toHit < 0 ? '−' : '+'}${Math.abs(e.toHit)}` : ''} against ${to}${
          e.unguarded ? ', who has no Dexterity to turn it' : ''}${e.spillover ? ', carrying a killing blow on to another' : ''}`;
        case 'damage': return `${amount} ${e.damageType} damage to ${to}`;
        case 'heal': return `heal ${to} for ${amount}`;
        case 'revive': return `raise ${to} with ${e.percent ? `${e.percent}% of their health` : `${amount} health`}`
          + `${e.traits?.length ? `, ${e.traits.map(t => Traits.table()[t]?.name.toLowerCase() ?? t).join(' and ')} now` : ''}`;
        case 'random': return `on ${to}, one of these${DreamText.drawn(e.effects, () => this.inner(e.effects, actor, told))}`;
        case 'cycle': return `on ${to}, each the next of these in turn: ${MechanicsText.inner(e.effects, actor, told)}`;
        case 'cast': return `${Abilities.of(e.ability)?.name ?? e.ability}, at no cost`;
        case 'drain': return `drain ${amount} health from ${to}`;
        case 'enervate': return `take ${amount === '1' ? 'a level' : `${amount} levels`} from ${to}, until a restoration`;
        case 'defend': return 'guard until your next turn';
        case 'flee': return e.certain ? 'take the company out of the fight' : `try to get away from the fight (${MechanicsText.flight()})`;
        case 'apply': return `${this.holds(e.target === 'self' && typeof again !== 'string' ? 'you' : to, e.status)} `
          + `${this.named(e.status, told)}${amount ? ` by ${amount}` : ''}${told?.elsewhere?.lasting ? ''
            : ` ${this.duration(e.duration, e.clock).replace(/^(\d)/, 'for $1').replace(/^a /, 'for a ')}`}`;
        case 'remove': return `end ${e.status ? this.named(e.status, told)
          : (e.pattern ?? 'what holds them').toLowerCase().split('|').join(', ').replace(/, ([^,]*)$/, ' or $1')} on ${to}`;
        case 'kill': return e.survive ? `slay ${to} or deal ${this.amount(e.survive, actor)} damage on a Fortitude save`
          + (e.stun ? ' and stun for one round' : '') : `slay ${to}`;
        case 'gain': return `give ${to} ${amount} ${e.resource}`;
        case 'learn': return `teach ${to} ${Abilities.of(e.ability)?.name ?? e.ability}`;
        case 'dismiss': return `send ${to} back to its plane`;
        case 'summon': return MechanicsText.summon(e, actor);
        case 'travel': return 'leave the fight';
        case 'try': return `try ${e.verb} on ${to}`;
      }
    })();
    const qualifiers = [e.when ? 'when its condition holds' : '',
      e.targetTrait ? `only ${e.targetTrait} creatures` : '', e.targetWithoutTrait ? `except ${e.targetWithoutTrait} creatures` : '',
      e.targetWithoutStatus ? `not those ${this.conditionName(e.targetWithoutStatus)}` : '',
      e.hitDice !== undefined ? `${e.hitDice} Hit Dice of them, the fewest first, and none of more` : '',
      e.targetHp ? `only at ${e.targetHp.min ?? 1} to ${e.targetHp.max ?? 'any number of'} hit points` : '',
      e.targetHitDice ? `only creatures with ${e.targetHitDice.min && e.targetHitDice.max
        ? `${e.targetHitDice.min} to ${e.targetHitDice.max}` : e.targetHitDice.max
          ? `at most ${e.targetHitDice.max}` : `at least ${e.targetHitDice.min}`} Hit Dice` : '',
      e.touch && !told?.elsewhere?.touch ? `only if ${e.touch === 'ranged' ? 'a ranged' : 'a'} touch attack lands, worn armour not counting` : '',
      e.chain ? `leaping from them to ${this.amount(e.chain.count, actor)} other foes, each struck once, each taking ${e.chain.ratio === 0.5 ? 'half' : `${e.chain.ratio} of`} what the first took` : '',
      e.save && !(e.kind === 'kill' && e.survive) ? this.save(e.save, told?.elsewhere?.dc ? null : actor) : '',
      e.onResist ? `${e.onResist === 'half' ? 'halved' : 'none'} if resisted` : '',
      // Where the condition has an entry of its own, its save is told there (MechanicsText.setOff), not here again.
      ...this.triggered(e).map(([id]) => told?.link?.(id) ? `may leave them ${told.link(id)!}`
        : `may leave whoever it hurts ${this.conditionName(id)}: ${this.setOff(id)}`)]
      .filter(Boolean);
    return qualifiers.length ? `${text} (${qualifiers.join('; ')})` : text;
  }
  // The chance of getting away on each try, as the rules have it: "1 in 2, then 3 in 4, then sure". It had said "an
  // even chance" of every try, where each that fails makes the next surer.
  static flight(): string {
    return [...RuleConstants.combat.flee.map(o => `${o.atMost} in ${o.die.split('d')[1]}`), 'sure'].join(', then ');
  }
  // Conditions a damage type sets off on whoever it hurts (Orsino's status triggers): fire may set a creature burning.
  static triggered(e: Effect): [string, (typeof Content.statuses)[string]][] {
    if (e.triggers === false) { return []; }
    const type = e.kind === 'damage' || e.kind === 'drain' ? e.damageType : undefined;
    return type ? Object.entries(Content.statuses)
      .filter(([id, c]) => c.trigger === type && Conditions.resolve(id) === id) : [];
  }
  // What each kind of save holds out against, in words; the categories (fortitude, will) are said by their harms.
  static readonly harms: Record<string, string> = { poison: 'poison', disease: 'disease', death: 'death', stun: 'stunning',
    breath: 'breath', bleed: 'bleeding', magic: 'magic', charm: 'charms', fear: 'fear', sleep: 'sleep',
    insanity: 'madness', paralyze: 'paralysis', reflex: 'what can be dodged', drain: 'the draining of levels' };
  // A save by the quality it rests on, as the character sheet says it: "a Wisdom save against 19 avoids it".
  // With null for the actor, the save its page's stat line names, which says which and against what.
  static save(save: Save, actor?: Record<string, number> | null): string {
    const outcome = save.leaveOne ? 'halves damage and leaves at least one hit point' : save.success === 'half' ? 'halves it' : save.lesser
      ? `shortens it to ${save.lesser === 1 ? 'a round' : `${save.lesser} rounds`}` : 'avoids it';
    const quality = this.quality(save.stat ?? save.kind ?? 'magic');
    const again = save.again ? ', and is made again on each turn it holds, a success ending it' : '';
    if (actor === null) { return `the save ${outcome}${again}`; }
    return `${this.an(quality)} save against ${this.amount(save.difficulty, actor)} ${outcome}${again}`;
  }
  // How a condition a damage type sets off is warded off (Orsino's status triggers: one save, against 15).
  static setOff(id: string): string {
    const { saveKind = 'magic', turnedBy } = Content.statuses[id] ?? {};
    return `${this.an(this.quality(saveKind))} save against 15 avoids it${turnedBy ? `; ${turnedBy} armour turns it` : ''}`;
  }
  // A condition by name, or by its link where a book holds its entry.
  private static named(id: string, told?: Told): string { return told?.link?.(id) ?? this.conditionName(id); }
  static an(word: string): string { return `${/^[aeiouAEIOU]/.test(word) ? 'an' : 'a'} ${word}`; }
  static quality(kind: string): string {
    const q = (RuleConstants.saveKinds as Record<string, string>)[kind] ?? kind;
    return /^(strength|dexterity|constitution|intelligence|wisdom|charisma)$/.test(q) ? this.capitalize(q) : q;
  }
  // Someone who is in a condition said as one (charmed, asleep, marked as prey), or who gains it when it is a thing
  // to have (bull's strength, ghost touch).
  private static holds(who: string, status: string): string {
    const many = who === 'you' || /^(random enemies|\S+ different enemies)/.test(who);
    const said = new RegExp(`(${['ed', 'en', 'ing', 'lit', 'proof', 'ous', 'ful', 'less', 'ble', 'ive', 'ant', 'ent', 'ane',
      'ic', 'al', 'asleep', 'awake', 'afraid', 'alight', 'ready', 'prone', 'blind', 'deaf'].join('|')})$`);
    // One named for whose it is (Fox's Cunning) is had, whatever its last word: "gains fox's cunning", never "is".
    const name = this.conditionName(status), being = !/'s\s/.test(name) && name.split(/\s+/).some(w => said.test(w));
    return being ? `${who} ${many ? 'are' : 'is'}` : `${who} ${many ? 'gain' : 'gains'}`;
  }
  // A duration that grows with its caster is said at the first casting level and the tenth (see Lasting).
  static duration(d: Duration, clock?: string): string {
    if (clock === 'until-removed') { return 'until it is undone'; }
    if (typeof d !== 'number' && d.kind === 'deem' && /^\d+d\d+/.test(d.expression)) {
      return `${d.expression} turns`;
    }
    if (Lasting.grows(d)) {
      const first = this.duration(Lasting.at(d, 1), clock), tenth = this.duration(Lasting.at(d, 10), clock);
      return `${first.replace(/^0 turns$/, 'no turns')} at the first casting level, ${tenth} at the tenth`;
    }
    const n = Lasting.at(d, 1);
    if (clock === 'world-time') { return this.time(n * 10); }
    return n === 1 ? 'a turn' : `${n} turns`;
  }
  private static time(minutes: number): string {
    if (minutes % 60 === 0) { return `${minutes / 60} hour${minutes === 60 ? '' : 's'}`; }
    return minutes > 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes} minutes`;
  }
  static conditionName(id: string): string { return (Conditions.exact(id)?.name ?? id).toLowerCase(); }
  // What a condition does, from its modifiers: "Blessed: +1 to hit, +1 damage."
  static condition(id: string, actor?: Record<string, number>): string | undefined {
    const c = Conditions.exact(id);
    if (!c) { return undefined; }
    // What it binds its holder to, said with what it gives (Preparing to Charge: the next turn is the charge).
    const gives = this.modifiers(c.modifiers ?? {}, actor).join(', ');
    const binds = [c.compel ? `the next turn can only be ${Abilities.of(c.compel)?.name ?? c.compel}, nothing else` : '',
      c.forceTarget ? 'whoever has it can strike at nobody but whoever gave it' : ''].filter(Boolean).join('; ');
    const said = [gives, binds, ...this.hooks(c.hooks, undefined, actor)].filter(Boolean).join('; and ');
    // What it does that no figure says (someone takes the blows meant for them), in its own words.
    const own = c.description && c.description !== c.name
      ? c.description.replace(/\.$/, '').replace(/^[A-Z](?=[a-z])/, x => x.toLowerCase()) : '';
    return said ? `${c.name}: ${said}.` : own ? `${c.name}: ${own}.` : undefined;
  }
  // What a condition does at its holder's moments, and in answer to what the other side does.
  static readonly moments: Record<string, string> = { onAttackHit: 'on landing a blow', onAttack: 'on attacking',
    onAttackResolved: 'after an attack',
    onAttacked: 'when attacked', onMissReceived: 'when a blow misses them', onExpire: 'when it ends',
    onOffensiveCasting: 'on casting against an enemy', onHeal: 'when healed', onCombatStart: 'as a fight begins',
    onEnemyMelee: 'against an enemy who strikes in reach', onEnemyAttack: 'against an enemy who attacks',
    onEnemyCharge: 'against an enemy who charges', onEnemyCasting: 'against an enemy who casts',
    onEnemyOffensiveCasting: 'against an enemy who casts against them' };
  // Who "the enemy" of a moment is: the one struck, the attacker, the enemy that charged.
  static readonly others: Record<string, string> = { onAttackHit: 'the one struck', onAttack: 'the one attacked',
    onAttacked: 'the attacker', onMissReceived: 'the attacker', onOffensiveCasting: 'the enemy' };
  // The holder is whoever has the condition, or whoever bears the thing (an item's hooks, as the Staff of Power's); as
  // a fight begins there is no other yet, and whatever a thing does falls on its holder (Battle's setting out).
  static hooks(hooks: Hooks = {}, holder = 'whoever has it', actor?: Record<string, number>, told?: Told): string[] {
    const { reactions, ...own } = hooks;
    return Object.entries({ ...own, ...reactions }).flatMap(([when, effects]) => this.moments[when] && effects?.length
      ? [`${this.moments[when]}, ${effects.map(e => e.kind === 'remove' && !e.status ? 'it ends'
        : this.effect(e, actor, e.target === 'self' || when === 'onCombatStart' ? holder
          : this.others[when] ?? 'that enemy', told))
        .join(', and ')}`] : []);
  }
  // What a modifier does to being seen, struck at from afar and struck back from.
  private static seen(m: Modifiers): string[] {
    const { rangedConcealment: shots, reflectDamagePercent: back } = m;
    return [shots ? `a shot that lands at them misses ${shots} times in a hundred` : '',
      m.force ? `armour of force, as good as armour of ${m.force}` : '', back ? `gives back ${back}% of the harm done them` : '',
      m.darkvision ? 'fights in darkness' : '', ...this.turned(m),
      m.seeInvisible ? 'sees the invisible' : '', m.ignoreConcealment ? 'strikes as surely at what is concealed' : '',
      m.invisible ? 'not picked out by a foe who cannot see the invisible' : ''].filter(Boolean);
  }
  // What becomes of a spell aimed at them alone (SpellTurning), and of one they resist (SpellSaves).
  private static turned(m: Modifiers): string[] {
    return [m.turnOnSave ? 'throws twice and keeps the better to resist a spell aimed at them alone, and on a natural '
      + '20 turns back one of the seventh level or lower' : '',
    m.reflectSpellChance ? `turns back ${Math.round(100 * m.reflectSpellChance)} in a hundred spells aimed at them alone` : '',
    m.spellSaveDamage ? `a foe’s spell they resist harms whoever cast it (${m.spellSaveDamage})` : ''];
  }
  static modifiers(m: Modifiers, actor?: Record<string, number>): string[] {
    const signed = MechanicsText.signed, out: string[] = [];
    if (m.toHit) { out.push(`${signed(m.toHit)} to hit`); }
    // Armour class descends: a lower number is harder to hit.
    if (m.ac) { out.push(m.ac < 0 ? `${-m.ac} harder to hit` : `${m.ac} easier to hit`); }
    if (m.bonusDamage) { out.push(`${typeof m.bonusDamage === 'number' ? signed(m.bonusDamage) : `+${m.bonusDamage}`} damage`); }
    if (m.bonusMeleeDamage) { out.push(`+${m.bonusMeleeDamage} melee damage`); }
    if (m.bonusHealing) { out.push(`+${m.bonusHealing} healing`); }
    if (m.damageReduction) { out.push(`takes ${m.damageReduction} less damage per hit`); }
    if (m.evasion) { out.push(`${signed(m.evasion)} evasion`); }
    if (m.concealment) { out.push(`a blow that lands at them misses ${m.concealment} times in a hundred`); }
    if (m.initiative) { out.push(`${signed(m.initiative)} initiative`); }
    if (m.allRolls) { out.push(`${signed(m.allRolls)} to every roll`); }
    if (m.saveVersusAll) { out.push(`${signed(m.saveVersusAll)} to every save`); }
    if (m.rerollNaturalOnes) { out.push('throws a natural 1 again'); }
    if (m.rerollConcealment) { out.push('throws again for a blow lost to concealment in a melee'); }
    if (m.spellPenetration) { out.push(`+${m.spellPenetration} against spell resistance`); }
    if (m.xpMultiplier && m.xpMultiplier !== 1) {
      out.push(`learns ${Math.round(Math.abs(m.xpMultiplier - 1) * 100)}% ${m.xpMultiplier > 1 ? 'faster' : 'slower'}`);
    }
    // A save bonus helps against its own harm only, said as the character sheet says it ("Against charms and fear").
    for (const [kind, n] of Object.entries(m.saves ?? {})) {
      out.push(this.harms[kind] ? `${signed(n)} against ${this.harms[kind]}` : `${signed(n)} to ${kind} saves`);
    }
    for (const [a, n] of Object.entries(m.attributes ?? {})) { out.push(`${this.capitalize(a)} ${signed(n)}`); }
    const pools = PoolsTold.laid(m, text => this.amount({ kind: 'deem', expression: text }, actor), !!actor);
    for (const line of pools) { out.push(line); }
    // How many is the spell's to say (its description: 1d4 and one each three levels); its formula reads badly.
    if (m.images) { out.push('images of them, each as likely as they to take a blow or a touch, one struck gone'); }
    for (const line of this.seen(m)) { out.push(line); }
    if (m.extraAttacksPerTurn) { out.push(`${m.extraAttacksPerTurn} more ${m.extraAttacksPerTurn === 1 ? 'blow' : 'blows'} a turn`); }
    if (m.criticalRangeIncrease) { out.push(`a telling blow on ${20 - m.criticalRangeIncrease} or more`); }
    if (m.bonusSpellDC) { out.push(`${signed(m.bonusSpellDC)} to spells' difficulty`); }
    if (m.bonusSpellDamage) { out.push(`spells do ${m.bonusSpellDamage} more harm`); }
    for (const [type, r] of Object.entries(m.resistances ?? {})) {
      out.push(r >= 1 ? `immune to ${type}` : r > 0 ? `resists ${Math.round(r * 100)}% of ${type}`
        : `takes ${Math.round(-r * 100)}% more ${type}`);
    }
    for (const [type, n] of Object.entries(m.resist ?? {})) { out.push(`−${n} ${type} per blow`); }
    for (const type of (m.immune ?? []).filter(t => (m.resistances?.[t] ?? 0) < 1)) { out.push(`immune to ${type}`); }
    if (m.noActions) { out.push('cannot act'); }
    if (m.noSpellcasting) { out.push('cannot cast spells'); }
    if (m.changeAllegiance) { out.push('fights for the other side'); }
    if (m.randomActions) { out.push('acts at random'); }
    if (m.controlledActions) { out.push('does as whoever gave it bids'); }
    if (m.flee) { out.push('tries only to get away'); }
    if (m.untargetable) { out.push('beyond the reach of anything aimed at them'); }
    for (const p of m.onTurnEnd ?? []) {
      const amount = this.amount(/^\d+$/.test(String(p.amount)) ? { kind: 'literal', value: Number(p.amount) }
        : { kind: 'deem', expression: String(p.amount) }, actor);
      out.push(p.kind === 'damage' ? `takes ${amount} ${p.damageType ? `${p.damageType} ` : ''}damage each turn`
        : `${p.kind} ${amount} each turn`);
    }
    return out;
  }
  // A formula specialized to an actor where possible, with its range: "1d6 + 2 (3–8)".
  // "call 1d4 + 2 (3–6) of: rat, spider, centipede, of level 5, to fight for you until the fight ends".
  static summon(e: Extract<Effect, { kind: 'summon' }>, actor?: Record<string, number>): string {
    const what = e.byAncestry ? 'the beast your people keep company with' : e.creature === 'kin' ? 'another of its own kind'
      : e.from && e.from.length > 1 ? `one of: ${MechanicsText.species(e.from).join(', ')}`
        : MechanicsText.species([e.from?.[0] ?? e.creature]).map(n => `${/^[aeiou]/.test(n) ? 'an' : 'a'} ${n}`)[0];
    const many = e.amount && !(e.amount.kind === 'literal' && e.amount.value === 1);
    return `call ${many ? `${this.amount(e.amount!, actor)} creatures, each ${what}` : `${what}`}`
      + `${e.level && e.level > 1 ? `, of level ${e.level}` : ''}, to fight for you`
      + (e.duration ? ` for ${this.duration(e.duration)}` : ' until the fight ends');
  }
  // Effects inside another that chose their target already: "4d6 fire damage to it / 3d12 cold damage to it".
  static inner(effects: Effect[], actor?: Record<string, number>, told?: Told): string {
    return effects.map(x => this.effect(x, actor, x.target === 'self' ? 'yourself' : 'it', told)).join(' / ');
  }
  static species(ids: string[]): string[] {
    return ids.map(id => Bodies.isCreature(id) ? Bestiary.creature(id).name.toLowerCase() : id);
  }
  // A die a caster level, to a cap (roll(cappedLevel(10), 6)): said as the SRD says it, "1d6 per caster level, to
  // 10d6", with whatever the rest adds; a cap alone (cappedLevel(5)) as "1 per caster level, to 5".
  static readonly levelled = /^roll\(cappedLevel\((\d+)\), (\d+)\)(?: \+ (.+))?$/;
  // Whether an amount grows with the caster's level to a cap (a die a level, a die every so many, one a level): what
  // amount says "per caster level, to" of.
  static scales(amount: Amount): boolean {
    return amount.kind !== 'literal' && (this.levelled.test(amount.expression) || this.every.test(amount.expression)
      || /cappedLevel/.test(amount.expression));
  }
  private static readonly every = /^roll\(min\(floor\(#castingLevel \/ (\d+)\), (\d+)\), (\d+)\)$/;
  static amount(amount: Amount, actor?: Record<string, number>): string {
    if (amount.kind === 'literal') { return String(amount.value); }
    const levelled = amount.expression.match(this.levelled);
    if (levelled) {
      const [, most, sides, rest] = levelled, also = rest ? ` + ${this.amount({ kind: 'deem', expression: rest }, actor)}` : '';
      return `1d${sides} per caster level, to ${most}d${sides}${also}`;
    }
    // A die every so many caster levels, to a cap (Vampiric Touch's roll(min(floor(#castingLevel / 2), 10), 6)).
    const every = amount.expression.match(this.every);
    if (every) { return `1d${every[3]} per ${every[1]} caster levels, to ${every[2]}d${every[3]}`; }
    if (/cappedLevel/.test(amount.expression)) { return PoolsTold.capped(amount.expression); }
    const thrown = this.thrown(amount.expression, actor);
    if (thrown) { return thrown; }
    // The SRD's difficulty (Cone of Cold's), where no caster is named: "15 + the casting score's modifier + half the
    // caster level + the caster's spell bonus".
    if (actor?.castingScore === undefined && /#casting(Score|Level)/.test(amount.expression)) {
      return this.spoken.reduce((t, [p, w]) => t.replace(p, w), amount.expression)
        .replace(/#(\w+)/g, (_, n: string) => this.references[n] ?? n);
    }
    const result = this.preview.partialEvaluate(amount.expression, actor ?? {});
    if (result.status === 'error' || !result.expression) { return amount.expression; }
    const expression = this.unclamp(result.expression);
    const range = this.interval(expression), text = this.format(expression);
    if (!range) { return text.replaceAll('#', ''); }
    return range.min === range.max ? String(range.min) : `${text} (${range.min}–${range.max})`;
  }
  // So many dice, however many the actor's figures come to: "3d6 (3–18)"; with no one named, a die every so many
  // levels said so. A roll is never worked out ahead (it is drawn), and its count had stood unread within it: a thief's
  // sheet gave Backstab as "roll(ceil((level / 2)), 6)" (OR-10902).
  private static thrown(expression: string, actor?: Record<string, number>): string | undefined {
    const [, count, sides] = /^roll\((.+), (\d+)\)$/.exec(expression) ?? [];
    if (!count) { return undefined; }
    const found = this.preview.partialEvaluate(count, actor ?? {}), n = found.status === 'value' ? Number(found.value) : NaN;
    if (n > 0) { return `${n}d${sides} (${n}–${n * Number(sides)})`; }
    const step = /^ceil\(#level \/ (\d+)\)$/.exec(count)?.[1];
    return step ? `1d${sides} per ${step} levels (one at the first)` : undefined;
  }
  // max(0, x) only stops a total going negative; show x.
  private static unclamp(e: Expression): Expression {
    if (e.kind === 'operation' && e.operator === 'call:max' && e.args.length === 2
      && e.args[0]!.kind === 'value' && e.args[0]!.value === 0) { return e.args[1]!; }
    return e;
  }
  private static readonly spoken: [RegExp, string][] = [
    [/floor\(\(#castingScore - 10\) \/ 2\)/g, 'the casting score\'s modifier'],
    [/floor\(#castingLevel \/ 2\)/g, 'half the caster level']];
  static readonly references: Record<string, string> = { bonusSpellDC: 'the caster\'s spell bonus', level: 'level',
    str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
  private static terms(e: Expression): Expression[] {
    return e.kind === 'operation' && e.operator === '+' ? e.args.flatMap(a => this.terms(a)) : [e];
  }
  private static format(e: Expression): string {
    switch (e.kind) {
      case 'value': return String(e.value);
      case 'dice': return `${e.count}d${e.sides}`;
      // A reference as a reader says it: "the caster's spell bonus", not bonusSpellDC (the Encyclopedia had shown it).
      case 'reference': return MechanicsText.references[e.name] ?? e.name;
      case 'operation': {
        const args = e.args.map(a => this.format(a));
        if (e.operator === '+') {
          // The dice first, the figures added up (a monk's kick had read "1d4 + 1 + 1").
          const terms = this.terms(e), sum = terms.reduce((n, t) => t.kind === 'value' ? n + Number(t.value) : n, 0);
          const said = [...terms.filter(t => t.kind === 'dice'), ...terms.filter(t => t.kind !== 'dice' && t.kind !== 'value')];
          return [...said.map(t => this.format(t)), ...sum || !said.length ? [String(sum)] : []].join(' + ').replace(/\+ -/g, '− ');
        }
        if (['-', '*', '/'].includes(e.operator)) { return args.join(` ${e.operator === '*' ? '×' : e.operator} `); }
        return this.preview.explain(e).text;
      }
      default: return this.preview.explain(e).text;
    }
  }
  private static interval(e: Expression): Interval | undefined {
    if (e.kind === 'value') { return typeof e.value === 'number' ? { min: e.value, max: e.value } : undefined; }
    if (e.kind === 'dice') { return { min: e.count, max: e.count * e.sides }; }
    if (e.kind !== 'operation') { return undefined; }
    const args = e.args.map(a => this.interval(a));
    if (args.some(a => !a) || args.length !== 2) { return undefined; }
    const [a, b] = args as [Interval, Interval];
    if (e.operator === '+') { return { min: a.min + b.min, max: a.max + b.max }; }
    if (e.operator === '-') { return { min: a.min - b.max, max: a.max - b.min }; }
    if (e.operator === '*') {
      const p = [a.min * b.min, a.min * b.max, a.max * b.min, a.max * b.max];
      return { min: Math.min(...p), max: Math.max(...p) };
    }
    if (e.operator === 'call:max') { return { min: Math.max(a.min, b.min), max: Math.max(a.max, b.max) }; }
    return undefined;
  }
  private static signed(n: number): string { return `${n > 0 ? '+' : '−'}${Math.abs(n)}`; }
  private static capitalize(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
}
