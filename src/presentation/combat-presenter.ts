import { Nonlethal } from '../rules/nonlethal';
import { YieldTold } from './yield-told'; import { FightEnd } from '../fight-end';
import { FictionalTime } from '../time';
import { PresentationResources } from '../ports/presentation-resources';
import { Content } from '../content';
import { Conditions } from '../ports/conditions';
import type { BattleState, CombatEvent } from '../model';
import { ItemCatalog } from '../item-catalog';
import { ItemNames, SecondPerson } from 'kyr-lang';
import { Counted } from '../counted';
import { Words } from './words';
import { DefenseTelling } from './defense-telling';
import { PoolsTold } from './pools-told';
import { PerkText } from './perk-text';
import { Traits } from '../ports/traits';

export class CombatPresenter {
  // A condition's own words for starting or running out ("{target} holds up a light."), if it has them.
  // In the condition's own words, else the voice table's (data/voice/conditions.json): never its name and duration
  // ("Hild gains inspired for 3h": the cold playtest, CO-10).
  // out: of a light, put out before it burnt down.
  // held: what is said where a save held it off ("{target}'s armour is cut, but holds."), where the voice has it.
  // wanes: of a light, in its last minutes (LightWaning).
  static told(id: string, when: 'begins' | 'ends' | 'held' | 'out' | 'wanes'): string | undefined {
    const resolved = Conditions.resolve(id);
    const voice = PresentationResources.voice<{ conditions: Record<string, Record<string, string>> }>('conditions')
      ?.conditions ?? {};
    const own = when === 'held' || when === 'out' || when === 'wanes' ? undefined : Conditions.exact(resolved)?.[when];
    return own ?? voice[resolved]?.[when] ?? voice[id]?.[when];
  }
  // Someone in a line, by name, or the mark that is said "you" (SecondPerson) where they are the one who plays.
  static called(state: BattleState, id: string): string {
    return SecondPerson.called([...state.combatants, ...state.departed ?? []].find(f => f.id === id)?.name ?? id,
      id === state.you);
  }
  // A condition's own words, of whoever it is on.
  private static of(words: string, target: string): string { return SecondPerson.of(words, '{target}', target); }
  // The dice behind a blow, for the chronicle: the roll, then each adjustment. A foe's hit points are not said: how it
  // stands is told in words on its card (the owner, 7 November); only one of the company's is counted here.
  private static damage(event: Extract<CombatEvent, { type: 'damage' | 'heal' }>, target: string,
    foe: boolean): string {
    const m = event.modifiers;
    const parts = m ? [m.critical ? `critical +${m.critical}` : '', m.halfSave ? 'save halves' : '',
      m.bonus ? `bonus ${m.bonus >= 0 ? '+' : ''}${m.bonus}` : '',
      // Said as what it is, not as the engine's fraction ("resistance -100%": the second fresh playtest, M19-121).
      m.resistance ? m.resistance > 0 ? m.resistance >= 1 ? 'no harm to it' : `${Math.round(m.resistance * 100)}% resisted`
        : m.resistance <= -1 ? 'double, it is vulnerable' : `${Math.round(-m.resistance * 100)}% more, it is vulnerable` : '', m.reduction ? `reduction ${m.reduction}` : '',
      ...PoolsTold.kept(m.kept), ...DefenseTelling.detail(event)].filter(Boolean) : [];
    // A killing blow is told by its weight ("for 13"); what it took beyond what was left is said, so that the two agree
    // (round 10, both players: "for 13" over "takes 1 slashing damage (roll 13)").
    const spent = event.type === 'damage' && event.hp === 0 && event.amount < event.rolled + (m?.bonus ?? 0)
      && !m?.resistance && !m?.reduction && !m?.kept;
    const calculation = [`roll ${event.rolled}`, ...parts, ...spent ? [`${event.amount} was all it had left`] : []].join(', ');
    return `${target} takes ${event.amount} ${event.damageType === 'true' ? '' : event.damageType ?? ''} damage (${foe ? '' : `${event.hp} HP; `}${calculation})${Nonlethal.state(event.hp, event.nonlethal)}.`;
  }
  // A mending, or a regeneration stopped (the fire that stopped it, said as what it is).
  private static healed(event: Extract<CombatEvent, { type: 'damage' | 'heal' }>, target: string, foe: boolean): string {
    if (event.stoppedBy) { return `${target}: ${DefenseTelling.detail(event).join(', ')}.`; }
    return `${target} recovers ${event.amount} HP${foe ? '' : ` (${event.hp} HP)`}${Nonlethal.state(event.hp, event.nonlethal)}.`;
  }
  // Two or more of a thing given are said as many ("2 flasks of lamp oil"), a thing's name being capitalised as the
  // catalog has it; a count of something else (experience, spell slots) as it is.
  // What one gains, said as the thing it is: a level with its hit points, one thing taken into the hands ("Ivo gains 1
  // the deeds of the held", "Ama gains 1 Davy's red coat" are things taken, not counts gained), one of a kind the
  // catalogue names ("Lantern": "Ilse gains 1 Lantern" beside "a lantern" in the same turn, S3-0, GR-10), else a count.
  private static gained(event: { detail?: string; amount?: number; trait?: string; item?: string },
    target: string): string {
    // A perk, a feat or a gift taken up says what it changed: "Tam: Bearing (Charisma +1)." (OR-10881).
    const trait = event.trait ? Traits.of(event.trait) : undefined, who = target === SecondPerson.mark ? '' : target;
    const taken = trait && PerkText.taken(trait, who);
    if (taken) { return taken; }
    const about = who && `${who}: `;
    const what = event.detail ?? '';
    switch (this.gotten(event)) {
      case 'none': return `${about}${what}.`;
      case 'handed': return `${target} has ${this.thing(what)} now.`;
      case 'level': return `${target} reaches ${what} (+${event.amount} HP).`;
      case 'taken': return `${target} takes ${this.thing(what)}.`;
      case 'one': return `${target} takes ${this.named(what)}.`;
      default: return `${target} gains ${event.amount} ${this.counted(event)}.`;
    }
  }
  // What a gain's line says it is (see gained): nothing counted, a thing handed over (Items.transfer), a level,
  // a thing taken by its name's article or owner,
  // one of a kind the catalogue names, or a count.
  private static gotten(event: { detail?: string; amount?: number; item?: string }):
    'none' | 'handed' | 'level' | 'taken' | 'one' | 'count' {
    const what = event.detail ?? '';
    if (event.amount === undefined) { return event.item ? 'handed' : 'none'; }
    return what.startsWith('level ') ? 'level' : this.taken(event) ? 'taken'
      : event.amount === 1 && /^[A-Z][a-z]+( [a-z]+)*$/.test(what) ? 'one' : 'count';
  }
  // Whether an event's line is an engine update (ScreenEconomy: the log's and the Book's, never the flow's): a level
  // reached, or a count gained, experience among them; never a thing taken into the hands. Known by the event, never by
  // the line's words ("gains 10 experience", "reaches level 3": OR-5203).
  static update(event: CombatEvent): boolean {
    return event.type === 'gain' && ['level', 'count'].includes(this.gotten(event));
  }
  // A thing by its name's article or owner ("the deeds of the held", "Davy's red coat", "your shortbow").
  private static readonly owned = /^(the|a|an|your) |\w['’]s /i;
  // One of a kind the catalogue names, with an article, but none where the name is of several: "a lantern", "healing
  // herbs" (a bunch picked had been told "You take a healing herbs", OR-11051).
  private static named(what: string): string {
    const said = what.toLowerCase();
    return Counted.several(said) ? said : Words.article(said);
  }
  // A thing handed over, by its name's own article or owner, or an article given it; an article that opens a name is
  // small within a line ("You take An Aenean counting-coin.").
  private static thing(what: string): string {
    return !this.owned.test(what) ? this.named(what) : what.replace(/^(?:An?|The|Your) /, said => said.toLowerCase());
  }
  // One thing taken into the hands.
  private static taken(event: { detail?: string; amount?: number }): boolean {
    const what = event.detail ?? '';
    return event.amount === 1 && what !== 'experience' && this.owned.test(what);
  }
  // Experience gained, as its line says it (gained: "Elen gains 10 experience: the fever, seen through."): who, how
  // much, and what for, from the event itself (Narration.gain; OR-5203), never read back from the line.
  static experience(event: { detail?: string; amount?: number }, target: string):
    { who: string; amount: string; what: string } | undefined {
    const what = event.detail ?? '';
    if (event.amount === undefined || !target || !/^experience(: [^.]+)?$/.test(what) || this.taken(event)) {
      return undefined;
    }
    return { who: target, amount: String(event.amount), what: what.slice('experience'.length) };
  }
  // One thing got, as its line says it (gained: "Elen takes the silver.", "Elen gains 1 Torch."): who, and the thing in
  // the line's words, from the event itself (LineMoments: got; OR-5203), never read back from the line.
  static got(event: { detail?: string; amount?: number; item?: string }, target: string):
    { who: string; what: string } | undefined {
    const what = event.detail ?? '';
    if (this.gotten(event) === 'handed') { return { who: target, what: this.thing(what) }; }
    if (event.amount !== 1 || what.startsWith('level ')) { return undefined; }
    if (this.taken(event)) { return { who: target, what: this.thing(what) }; }
    if (/^[A-Z][a-z]+( [a-z]+)*$/.test(what)) { return { who: target, what: this.named(what) }; }
    return { who: target, what: this.counted(event) };
  }
  private static counted(event: { detail?: string; amount?: number }): string {
    const what = event.detail ?? '';
    return (event.amount ?? 0) > 1 && /^[A-Z]/.test(what) ? Counted.plural(`${what.charAt(0).toLowerCase()}${what.slice(1)}`)
      : what;
  }
  // rolls: whether the roll's terms are said (a fight's page condensed says a roll by whether it was made, alone).
  private static save(event: Extract<CombatEvent, { type: 'save' }>, target: string, rolls = true): string {
    if (event.immune) { return `${target} is immune (${event.kind}).`; }
    if (!rolls && event.die !== undefined) {
      return `${target} ${event.success ? 'passes' : 'fails'} the ${event.kind ?? event.stat ?? ''} save.`;
    }
    const terms = event.die === undefined ? `${event.rolled}` : [`d20 ${event.die}`, `${event.stat} ${event.modifier}`,
      ...event.base !== undefined ? [`base ${event.base}`] : [],
      ...event.level !== undefined ? [`level ${event.level}`] : [], ...event.bonus ? [`bonus ${event.bonus}`] : []]
      .join(' + ') + ` = ${event.rolled}`;
    return `${target} ${event.success ? 'passes' : 'fails'} the ${event.kind ?? event.stat ?? ''} save (${terms} `
      + `against ${event.difficulty}${event.limit ? '; three saves already made' : ''}).`;
  }
  private static check(event: Extract<CombatEvent, { type: 'check' }>, actor: string, rolls = true): string {
    if (!event.actor) { return `None of you can try it (${event.skill}).`; }
    if (!rolls && !event.unrolled) { return `${actor} ${event.success ? 'makes' : 'fails'} the ${event.skill} check.`; }
    const terms = [`${event.stat} ${event.modifier}`, ...event.trained ? [`${event.skill} ${event.trained}`] : [],
      ...event.racial ? [`traits ${event.racial}`] : [],
      ...event.tool && event.using ? [`${(event.usingName ?? event.using.replace(/_/g, ' ')).toLowerCase()} ${event.tool}`] : []];
    if (event.unrolled) {
      if (event.proof) { return `${actor} needs no luck for it (${event.skill}: by proof against ${event.difficulty}).`; }
      return `${actor} ${event.success ? 'needs no luck for it' : 'has no chance of it'} (${event.skill}: `
        + `${event.success ? 'at worst' : 'at best'} ${event.rolled} against ${event.difficulty}).`;
    }
    return `${actor} ${event.success ? 'makes' : 'fails'} the ${event.skill} check (${[`d20 ${event.die}`, ...terms]
      .join(' + ')} = ${event.rolled} against ${event.difficulty}${event.skill === 'mathematics' && event.die === 20
        ? '; natural twenty resolves mathematics' : ''}).`;
  }
  // A caster's check against spell resistance (see SpellResistance): the spell turned, or got past it.
  private static resisted(event: Extract<CombatEvent, { type: 'resist' }>, actor: string, target: string,
    dice: boolean): string {
    const rolled = dice ? ` (d20 ${event.die} + level ${event.level} = ${event.rolled} against ${event.difficulty})` : '';
    return `${event.success ? `${actor}'s spell gets past ${target}'s resistance`
      : `${target} resists ${actor}'s spell, untouched by it`}${rolled}.`;
  }
  // Whether it was done to one side by the other.
  private static across(event: { actor?: string; target: string }, { combatants }: BattleState): boolean {
    const [by, on] = [event.actor, event.target].map(id => combatants.find(f => f.id === id)?.team);
    return !!by && by !== on;
  }
  private static foe(event: { target: string }, state: BattleState): boolean {
    return state.combatants.find(f => f.id === event.target)?.team === 'goblins';
  }
  // One back on their feet: come round in a bout, beaten and yielding, a foe of a kind that rises again, or one of the
  // company who saved against death.
  private static revived(detail: string | undefined, target: string, hp: number): string {
    return detail === 'comes round' ? `${target} comes round, with ${hp} HP.` : detail === 'yields'
      ? `${target} is beaten, and yields.` : detail === 'rises again' ? `${target} rises again.`
        : `${target} returns with ${hp} HP.`;
  }
  // What one of the company learns, told once however much it is ("Edric learns Backstab and First blood."); by the
  // ability's name, never its id ("Krex learns true_sight": round 11, T).
  static learnt(events: readonly CombatEvent[], state: BattleState): string {
    const [first] = events, who = first && 'target' in first ? first.target : '';
    return SecondPerson.worded(`${this.called(state, who)} learns ${Words.listed(events.flatMap(e => e.type === 'learn'
      ? [Content.abilities.find(a => a.id === e.detail)?.name ?? e.detail] : []))}.`);
  }
  // A line as the act's telling says it, made from its event as format makes the chronicle's (OR-5203): a blow with
  // what one of the company has left, its dice the chronicle's alone ("Wenna takes 7 slashing damage (8 HP left)."),
  // a foe's with nothing counted; a save said as resisted ("Bran resists (wisdom)."). Undefined where the telling says
  // the line as made.
  static retold(event: CombatEvent, state: BattleState): string | undefined {
    const said = this.saidAgain(event, state);
    return said === undefined ? undefined : SecondPerson.worded(said);
  }
  private static saidAgain(event: CombatEvent, state: BattleState): string | undefined {
    const target = 'target' in event ? this.called(state, event.target) : '';
    if (event.type === 'damage') {
      const type = event.damageType === 'true' ? '' : event.damageType ?? '';
      return `${target} takes ${event.amount} ${type} damage${this.foe(event, state) ? '' : ` (${event.hp} HP left)`}.`;
    }
    if (event.type !== 'save' || event.immune || (event.kind === 'death' && this.foe(event, state))) { return undefined; }
    const kind = event.kind ?? event.stat ?? '';
    return /^\w+$/.test(kind) ? `${target} ${event.success ? 'resists' : 'fails to resist'} (${kind}).` : undefined;
  }
  // A line as a fight condensed to its turning points says it, from its event (OR-5203): its dice the chronicle's
  // alone, a blow's, a spell's against resistance, a check's and a save's ("Wenna makes the athletics check.").
  // Undefined where it says the line as made; never cut out of the line's words.
  static undiced(event: CombatEvent, state: BattleState): string | undefined {
    if (!['attack', 'resist', 'check', 'save'].includes(event.type)) { return undefined; }
    const bare = this.format(event, state, false, false);
    return bare === this.format(event, state) ? undefined : bare;
  }
  // dice: whether a blow's rolls are said ("rolled 5, needed 14"): the chronicle's, not a scene's (see blows in
  // ActionFeedbackView: a flight had been told with them); rolls: whether a check's and a save's are (see undiced).
  // Of the one who plays, "you", whoever else is in it by name (BattleState.you, SecondPerson).
  static format(event: CombatEvent, state: BattleState, dice = true, rolls = true): string {
    return SecondPerson.worded(this.formatted(event, state, dice, rolls));
  }
  // A heavy blow lost before it landed: goaded away by another, or broken.
  private static lost(blow: string, actor: string, by?: string): string {
    return by ? `${actor} turns on ${by}, and the ${blow} it was gathering is lost.`
      : `${actor} loses the ${blow} ${actor === SecondPerson.mark ? 'you were' : 'it was'} gathering.`;
  }
  // An act that only readies its own holder's next is told by what it sets going: "gathers to charge", not "uses
  // Prepare Charge" before it.
  private static untold(id: string): boolean {
    if (['melee', 'ranged'].includes(id)) { return true; }
    const effects = Content.ability(id)?.effects ?? [];
    return effects.length > 0 && effects.every(e => e.kind === 'apply' && e.target === 'self'
      && !!Conditions.exact(Conditions.resolve(e.status))?.compel && !!this.told(e.status, 'begins'));
  }
  // What a turn is lost to, and for how long yet.
  private static lostTo({ held, left }: { held?: string; left?: number }): string {
    if (!held) { return ''; }
    const name = Conditions.name(held).toLowerCase();
    return left === 0 ? ` this turn: ${name}` : `: ${name}${left ? `, ${left} more turn${left === 1 ? '' : 's'}` : ''}`;
  }
  // Whom a heavy blow is gathered at; a call, at nobody (Summoning.calls).
  private static poised(event: { actor: string; target: string }, target: string): string {
    return event.actor === event.target ? '' : `, ready to strike ${target} next turn`;
  }
  // One called to the fight, by a foe or by one of the company.
  private static answered(who: string, caller: string, foe: boolean): string {
    return foe ? `${who} comes at ${SecondPerson.whose(caller)} call.` : `${caller} calls ${who}.`;
  }
  // What a condition's end is told as, in its own words where it has them.
  private static ended(id: string, target: string): string {
    const ends = this.told(id, 'ends');
    return ends ? this.of(ends, target) : `${target}'s ${id} expires.`;
  }
  // A thing worn that took a blow for its wearer (Shields).
  private static struck(event: { type: 'wear'; left: number } | { type: 'spared' }, thing: string): string {
    return event.type === 'spared' ? `${thing} takes the blow whole, and flies apart.`
      : event.left ? `The blow bites into ${thing}.` : `${thing} breaks under the blow.`;
  }
  private static formatted(event: CombatEvent, state: BattleState, dice: boolean, rolls: boolean): string {
    const actor = 'actor' in event ? this.called(state, event.actor) : '';
    const target = 'target' in event ? this.called(state, event.target) : '';
    switch (event.type) {
      case 'action': {
        const ability = Content.ability(event.command.ability)?.name ?? event.command.ability;
        if (event.source?.kind === 'trap') { return `${event.source.name ?? ability} triggers.`; }
        // A blow is told by its hit or miss, not as "uses Melee Attack" before it (register M19-121).
        if (!event.source && this.untold(event.command.ability)) { return ''; }
        const carried = event.source?.kind === 'item' && ItemCatalog.carried(event.command.ability);
        return `${this.called(state, event.command.actor)} uses ${carried ? ItemNames.called(event.source!.name ?? ability)
          : event.source?.kind === 'item' ? event.source.name ?? ability : ability}.`;
      }
      case 'damage': return this.damage(event, target, this.foe(event, state));
      case 'heal': return this.healed(event, target, this.foe(event, state));
      case 'death': return `${actor} falls.`;
      case 'defend': return `${actor} guards.`;
      case 'intercept': return event.ward ? `${event.ward} protects ${actor}.` : event.turned ? `${actor} turns the spell back on ${target}.`
        : `${actor} steps in front of ${target}.`;
      case 'wear': case 'spared': return this.struck(event, `${target}'s ${event.detail.toLowerCase()}`);
      case 'resist': return this.resisted(event, actor, target, dice);
      case 'windup': return `${actor} ${event.detail}${this.poised(event, target)}.`;
      case 'interrupt': return this.lost(event.detail.toLowerCase(), actor, event.by && this.called(state, event.by));
      case 'skip': return `${actor} cannot act${this.lostTo(event)}.`;
      case 'random': return `${actor} is not in ${SecondPerson.whose(actor)} right mind, and does whatever comes first.`;
      case 'attack': return `${actor} ${event.success ? event.critical ? 'critically hits' : 'hits' : event.evaded
        ? 'is evaded by' : 'misses'} ${target}${dice ? ` (rolled ${event.die}, needed ${event.need})` : ''}.`;
      case 'flee': return event.success ? `${actor} gets away.` : `${actor} tries to get away, and cannot.`;
      case 'initiative': return `Initiative: ${event.order.map(o => `${this.called(state, o.id)}`
        + ` ${o.roll}`).join(', ')}.`;
      // A foe's death save is nothing to the player ("the rat fails the death save … against 25": the owner, 8
      // November).
      case 'save': return event.kind === 'death' && this.foe(event, state) ? '' : this.save(event, target, rolls);
      case 'check': return this.check(event, actor, rolls);
      case 'status': if (this.told(event.detail, 'begins')) { return this.of(this.told(event.detail, 'begins')!, target); }
        return `${target} gains ${event.detail} `
        + (event.clock === 'until-removed' ? 'until removed.' : event.clock === 'world-time'
          ? `for ${FictionalTime.duration(event.amount ?? 0)}.` : `for ${event.amount ?? 0} turns.`);
      case 'remove': return `${target} loses ${event.detail}.`;
      case 'expire': return this.ended(event.detail, target);
      // One beaten in a bout to yielding gets up again, beaten (see Morale).
      case 'revive': return this.revived(event.detail, target, event.amount ?? 0);
      case 'gain': return this.gained(event, target);
      case 'learn': return this.learnt([event], state);
      case 'summon': return this.answered(event.detail, actor, this.foe(event, state));
      case 'shift': return `${target} ${this.across(event, state) ? 'is thrown back to' : 'appears in'} the ${event.detail}.`;
      case 'dismiss': return `${event.detail} goes back whence it came.`;
      case 'react': return `${actor} answers ${target}.`;
      case 'travel': return `${actor} travels to ${event.detail}.`;
      // In the page's words, not the engine's ("Your company withdraws from the encounter": play 7).
      case 'end': return event.outcome === 'fighters' ? YieldTold.won(FightEnd.over(event, state)) :
        event.outcome === 'goblins' ? event.reason === 'yielded' ? 'You are beaten, and yield.' : 'The fight is lost.' :
          event.outcome !== 'escaped' ? 'The fight ends with neither side the better.'
            : event.fled?.team === 'goblins'
              ? `${this.called(state, event.fled.actor)} flees the fight.`
              : 'You are clear of the fight.';
    }
  }
}
