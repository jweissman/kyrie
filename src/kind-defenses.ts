import { RuleConstants } from './ports/rule-constants';
import { Effects, type EffectContext } from './effects';
import { Defenses, type Defense, type Mitigated } from './rules/defenses';
import { Fighting } from './rules/fighting';
import { FighterBody } from './rules/fighter-body';
import { Bestiary } from './ports/bestiary'; import { Conditions } from './ports/conditions';
import { EffectShadows } from './ports/effects';
import type { Fighter } from './model';
import type { Effect } from 'kyr-lang';

// What a kind is, as one who knows it would tell it (FoeLore, OR-1432): its type as it is met (one a variation makes of
// the dead is of the dead), and the word that variation is told by ("risen"); the harm it takes none of, takes half
// of, or is the worse for; whether every blow is halved on it, or some of each turned (and by what not); and its
// mending, with what stops it.
export interface KindTold {
  type?: string; varied?: string; immune: string[]; halved: string[]; blows: boolean; worse: string[];
  turned?: { amount: number | string; unless: string[]; all?: true }; mends?: { stoppedBy: string[] };
}
// A blow as Effects.damage takes it: its amount and kind, what a critical added, and what its weapon carries.
// triggers: false, its kind sets off none of the conditions it triggers (the SRD's harm: see Effect's).
type ResolvedHit = Mitigated & { divine?: number };
export interface Hit {
  amount: number; type: string; critical?: number; tags?: string[]; divineHalf?: true; divine?: number;
  triggers?: false; least?: true; leaveOne?: true }

// A fighter's kind's typed defenses as a fight meets them (the SRD adaptation briefing, §3): what a blow carries to
// them, and its kind's regeneration at the end of its turn. Its kind's fractions are summed into its modifiers with
// every other source's (Effects.modifiers); the rest are read here.
export class KindDefenses {
  // Its kind's fractions (its typed defenses', Canon.defended) and those of what varies it (the frost's proof against
  // cold, what the dead are hurt by), as modifiers to be summed with every other source's.
  static fractions(fighter: Fighter): { resistances: Record<string, number> }[] {
    const body = FighterBody.of(fighter), kind = body ? Defenses.fractions(body.defenses) : {};
    const varied = (fighter.variations ?? []).flatMap(id => {
      const r = (Bestiary.variations as Record<string, { resistances?: Record<string, number> }>)[id]?.resistances;
      return r ? [{ resistances: r }] : [];
    });
    return [...Object.keys(kind).length ? [{ resistances: kind }] : [], ...varied];
  }
  static told(fighter: Fighter): KindTold {
    const fractions = Effects.modifiers(fighter).resistances ?? {}, defenses = this.of(fighter);
    const physical = RuleConstants.physicalDamage.filter(k => k !== 'physical');
    const immune = defenses.flatMap(d => d.kind === 'immunity' ? d.to : []);
    const halved = Object.entries(fractions).filter(([k, v]) => v >= 0.5 && k !== 'all' && !immune.includes(k))
      .map(([k]) => k);
    const blows = halved.includes('physical') || physical.every(k => halved.includes(k));
    const turned = blows ? undefined : defenses.find(d => d.kind === 'reduction'
      && (d.to ?? ['physical']).some(k => k === 'physical' || physical.includes(k)));
    const mends = defenses.find(d => d.kind === 'regeneration' || d.kind === 'fastHealing');
    const { type, word } = (fighter.variations ?? []).map(id => (Bestiary.variations as Record<string,
      { type?: string; word?: string }>)[id]).find(v => v?.type) ?? {};
    return { ...type ? { type } : {}, ...type && word ? { varied: word } : {}, immune, blows,
      halved: halved.filter(k => k !== 'physical' && !physical.includes(k)),
      worse: Object.entries(fractions).filter(([k, v]) => v < 0 && k !== 'all').map(([k]) => k),
      ...turned?.kind === 'reduction' ? { turned: { amount: turned.amount,
        unless: turned.unless ?? [], ...turned.all ? { all: true as const } : {} } } : {},
      ...mends ? { mends: { stoppedBy: mends.kind === 'regeneration' ? mends.stoppedBy ?? [] : [] } } : {} };
  }
  // A harm's blow: its amount and kind, and whether its kind sets off what it triggers (see Effect's triggers).
  static blow(e: Extract<Effect, { kind: 'damage' | 'drain' }> & { leaveOne?: true },
    amount: number, otherwise = 'physical'): Hit {
    return { amount, type: e.damageType ?? otherwise,
      ...e.kind === 'damage' && e.divineHalf ? { divineHalf: true as const } : {}, triggers: e.triggers, leaveOne: e.leaveOne };
  }
  static shares(target: Fighter, type: string, mitigated: ResolvedHit, context: EffectContext) {
    const actor = context.actor;
    // Orsino's reflect: a share of the blow goes back on whoever dealt it, through its own defences, and the holder
    // takes the rest; never true damage, nor a blow itself reflected.
    const share = actor && actor.id !== target.id && type !== 'true' && !context.reflected
      ? Effects.modifiers(target).reflectDamagePercent ?? 0 : 0;
    const back = Math.floor(mitigated.amount * share);
    const through = KindDefenses.braced(target, Math.floor(mitigated.amount * (1 - share)), context);
    // Reflect each share in proportion to the harm that passed the target's defenses.
    const divine = mitigated.divine ?? 0, returned = back ? Math.floor(back * divine / mitigated.amount) : 0;
    return { through, untyped: Math.min(through, divine - returned),
      back: back > 0 ? { amount: back, type, divine: returned } : undefined };
  }
  // A heavy blow met by a guard is turned (HeavyBlow).
  static braced(target: Fighter, amount: number, context: EffectContext): number {
    return context.gathered && target.statuses.some(s => Conditions.of(s.id)?.braces) ? 0 : amount;
  }
  // What its defenses did to a blow, for the event's account: what held, and what a tag passed.
  static account(m: Mitigated): Pick<Mitigated, 'guarded' | 'bypassed'> {
    return { ...m.guarded ? { guarded: m.guarded } : {}, ...m.bypassed ? { bypassed: m.bypassed } : {} };
  }
  // Its kind's defenses beside those fractions: immunity, flat resistance, reduction, regeneration.
  static of(fighter: Fighter): Defense[] { return FighterBody.defenses(fighter); }
  // A kind of harm as a defense names it: the element it is, where the vocabulary calls the two differently (electric
  // is lightning, thunder sonic), so that a Lightning Bolt meets what is proof against lightning or the worse for it.
  static met(type: string): string { return EffectShadows.element(type) ?? type; }
  // A blow, after the attacker's bonus, through the defender's defenses: it carries its damage type, the weapon's
  // tags, and a spell's (spell, magic). Harm of a kind its regeneration cannot mend stops it at the turn's end.
  static mitigate(target: Fighter, hit: Hit & { bonus: number },
    context: EffectContext): ResolvedHit {
    const expressions = context.expressions, type = KindDefenses.met(hit.type);
    const mitigated = KindDefenses.through(target, hit, !!context.spell, expressions?.number.bind(expressions));
    if (mitigated.amount > (mitigated.divine ?? 0)
      && Defenses.stops(KindDefenses.of(target), type, RuleConstants.physicalDamage)) {
      target.unmended = type;
    }
    if (mitigated.guarded) { this.spendReduction(target, hit, mitigated, context); }
    return mitigated;
  }
  private static missile(tags: string[] | undefined, spell: boolean) {
    return !spell && tags?.includes('missile') && !tags.includes('magic');
  }
  private static arrows(target: Fighter, tags: string[] | undefined, spell: boolean): Defense[] {
    if (!this.missile(tags, spell)) { return []; }
    return target.statuses.flatMap(s => {
      const ward = Conditions.of(s.id)?.missileWard;
      return ward && s.amount ? [{ kind: 'reduction' as const, amount: Math.min(ward, s.amount) }] : [];
    });
  }
  // A limited ward pays only for damage actually stopped, by the point or by the harm (LaidReduction.spentBy). A lesser
  // ward or a bypass costs nothing.
  private static spendReduction(target: Fighter, hit: Hit, result: Mitigated, context: EffectContext) {
    const prevented = result.guarded?.find(g => g.defense === 'reduction')?.amount;
    if (!prevented) { return; }
    const missile = this.missile(hit.tags, !!context.spell);
    for (const s of target.statuses) {
      if (!s.amount) { continue; }
      const status = Conditions.of(s.id), ward = status?.modifiers.reduces;
      const limit = missile && status?.missileWard ? status.missileWard : ward?.amount;
      const each = ward?.spentBy === 'harm', most = limit && (each ? limit : Math.min(limit, s.amount));
      if (!most || Defenses.taken(most, ward?.least, result.amount + prevented) !== result.reduction
        || (each && !Defenses.selects(ward.to, KindDefenses.met(hit.type), RuleConstants.physicalDamage))
        || ward?.unless?.some(tag => hit.tags?.includes(tag) || (context.spell && tag === 'magic'))) { continue; }
      s.amount -= each ? 1 : Math.min(prevented, s.amount);
      if (s.amount === 0) {
        s.remaining = 0;
        Effects.expire(target, x => x === s, context);
      }
      break;
    }
  }
  // The same reckoned alone, nothing written on whoever it is aimed at (HarmAhead asks it of a blow not yet struck).
  static through(target: Fighter, hit: Hit & { bonus: number }, spell: boolean,
    evaluate?: (amount: string) => number): ResolvedHit {
    // One roll and one save precede the split. Only the fire share meets fire defences.
    if (hit.divineHalf || hit.divine) {
      const total = Math.max(0, hit.amount + hit.bonus), divine = hit.divine ?? Math.floor(total / 2);
      const base = { amount: divine, type: 'untyped', bonus: 0 };
      const holy = this.through(target, base, spell, evaluate);
      const fire = this.through(target, { ...base, amount: total - divine, type: hit.type }, spell, evaluate);
      return { ...fire, bonus: hit.bonus, divine: holy.amount, amount: holy.amount + fire.amount,
        reduction: holy.reduction + fire.reduction,
        ...holy.guarded ? { guarded: [...fire.guarded ?? [], ...holy.guarded] } : {} };
    }
    // Met as the kind every defense names it by (electric as lightning: KindDefenses.met), struck or only reckoned.
    const type = KindDefenses.met(hit.type);
    return Fighting.mitigate(hit.amount, type, { bonus: hit.bonus, defender: Effects.modifiers(target),
      physical: RuleConstants.physicalDamage,
      defenses: [...KindDefenses.of(target), ...this.arrows(target, hit.tags, spell)],
      tags: [type, ...hit.tags ?? [], ...spell ? ['spell', 'magic'] : []],
      ...hit.least ? { least: true } : {}, ...evaluate ? { evaluate } : {} });
  }
  // Fast healing applies before the creature acts, even on a lost turn. It cannot raise the dead.
  static fastHeal(actor: Fighter, context: EffectContext) {
    if (actor.hp <= 0 || actor.hp >= actor.maxHp) { return; }
    for (const d of KindDefenses.of(actor)) {
      if (d.kind === 'fastHealing') { Effects.hp(actor, d.amount, { ...context, actor }, { healing: true }); }
    }
  }
  // It mends at the end of its turn, unless harm of a kind it cannot mend struck it since the last, which is said
  // (the briefing's "fire stopped regeneration"): a heal of nothing, naming what stopped it.
  static regenerate(actor: Fighter, context: EffectContext) {
    const stopped = actor.unmended;
    delete actor.unmended;
    for (const d of KindDefenses.of(actor)) {
      if (d.kind !== 'regeneration' || actor.hp === 0) { continue; }
      if (stopped && Defenses.selects(d.stoppedBy ?? [], stopped, RuleConstants.physicalDamage)) {
        context.events.push({ type: 'heal', turn: context.turn, actor: actor.id, target: actor.id, rolled: 0, amount: 0,
          hp: actor.hp, stoppedBy: stopped });
        continue;
      }
      Effects.periodicOf(actor, [{ kind: 'heal', amount: String(d.amount) }], 'regeneration', context);
    }
  }
}
