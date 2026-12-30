import type { EffectContext } from '../effect-context';
import type { Fighter } from '../model';
import type { ArenaAbility } from 'kyr-lang';
import { Lasting } from './lasting';
import { CastingLevel } from './casting-level';
import { ActorValues } from './actor-values';
import { SpellMemory, type Memory } from './spell-memory';
import { SpellModes } from './spell-modes';
import { Metamagic } from './metamagic';
import { Creation } from './creation';
import { Fighting } from './fighting';
import { AbilityIndex } from './ability-index';
import { Repertoire } from './repertoire';
import type { Attribute } from '../creature';
import { DailyUses, type Daily, type InnateSpells } from './daily-uses';

// What a caster carries for spells: slots by spell level, the spell prepared in each, and which are still ready.
// innate: a creature's own powers by its kind (a ghoul's paralysing touch, a vampire's drain), cast without slots.
interface Caster extends Memory { experience?: number;
  slots?: number[]; mana: number; prepared?: string[][]; ready?: string[][]; innate?: string[];
  innateSpells?: InnateSpells;
  level?: number; daily?: Daily; channel?: { spell: string; remaining: number; holding?: string } }
interface Spell { id?: string; cost?: number; spell?: { level: number }; uses?: number }

// Spellcasting by slots, as the SRD has it. A caster has slots for each spell level, from its class table and level.
// Casting a spell it knows spends a ready slot of the spell's level or higher, the lowest that is ready; a cantrip
// spends none. Rest makes every slot ready again. Each slot still names a spell (its preparation), kept for the sheet
// and for preparing; it no longer binds what the slot can cast: a first-level mage of the warding school, its two
// slots prepared with the first spells it learned, knew Magic Missile and Mage Armor and could cast neither, and the
// owner died to the rats trying (15 November, P0). A spell known is a spell that can be cast while a slot is ready.
export class Spellcasting {
  static table(classId: string | undefined, level: number, scores: Partial<Record<Attribute, number>>): number[] {
    const casting = Creation.classOf(classId)?.spellcasting;
    if (!casting) { return []; }
    const row = casting.slots[Math.min(Math.max(level, 1), casting.slots.length) - 1] ?? [];
    const mod = Fighting.statMod(scores[casting.attribute] ?? 10);
    return row.map((n, i) => n + this.bonus(mod, i + 1));
  }
  // The SRD's bonus spells for a high casting score: one of each spell level up to the modifier, and one more for each
  // four the modifier is above that level (12 gives a first-level slot, 14 a second-level one too, 20 two first-level).
  static bonus(modifier: number, spellLevel: number): number {
    return modifier < spellLevel ? 0 : 1 + Math.floor((modifier - spellLevel) / 4);
  }
  // A psion's power points (the calling's powers): the table's at its level, its key attribute's modifier added, never
  // less than the table's; none for a calling without powers. The one pool (mana) its powers spend (see spend).
  static points(classId: string | undefined, level: number, scores: Partial<Record<Attribute, number>>): number {
    const powers = Creation.classOf(classId)?.powers;
    if (!powers) { return 0; }
    const row = powers.points[Math.min(Math.max(level, 1), powers.points.length) - 1] ?? 0;
    return row + Math.max(0, Fighting.statMod(scores[powers.attribute] ?? 10));
  }
  static levelOf(id: string): number { return AbilityIndex.find(Repertoire.given.abilities(), id)?.spell?.level ?? 0; }
  // The levelled spells a creature knows, in the order it learned them.
  static known(creature: { base: { abilities: string[] }; state: { learnedAbilities?: string[] } }): string[] {
    return [...new Set([...creature.base.abilities, ...creature.state.learnedAbilities ?? []])]
      .filter(id => this.levelOf(id) > 0);
  }
  // A first preparation: each slot takes a known spell of its own level if there is one, else of a lower level,
  // in turn, so that a caster starts the day with a spread of what it knows.
  static fill(slots: number[], known: string[], prior: string[][] = []): string[][] {
    return slots.map((count, i) => {
      const own = known.filter(id => this.levelOf(id) === i + 1), lower = known.filter(id => this.levelOf(id) <= i + 1);
      const pool = own.length ? own : lower, kept = (prior[i] ?? []).filter(id => lower.includes(id)).slice(0, count);
      return [...kept, ...Array.from({ length: count - kept.length }, (_, k) => pool[(kept.length + k) % pool.length]!)]
        .filter(Boolean);
    });
  }
  // Gives a creature the slots its class and level allow, prepared and ready; one that has them keeps them, and one
  // whose slots grew (a level gained) prepares the new ones.
  static equip<T extends { classId?: string; state: Caster & { learnedAbilities?: string[] };
    base: { level: number; maxSlots?: number[]; abilities: string[] } & Partial<Record<Attribute, number>> }>(
    creature: T): T {
    if (!creature.base.maxSlots) {
      const slots = this.table(creature.classId, creature.base.level, creature.base);
      if (!slots.length) { return creature; }
      creature.base.maxSlots = slots; creature.state.slots = [...slots];
    }
    // Its own spells first, and what every one of its calling knows besides after them: a cleric's two prayers of
    // letters and of fog had taken both her slots, her cure in neither (OR-11120).
    const shared = new Set(Creation.classOf(creature.classId)?.besides);
    const all = this.known(creature);
    const known = [...all.filter(id => !shared.has(id)), ...all.filter(id => shared.has(id))];
    const most = creature.base.maxSlots;
    const prepared = this.fill(most, known, creature.state.prepared);
    if (!creature.state.prepared || prepared.some((p, i) => p.length !== (creature.state.prepared![i]?.length ?? 0))) {
      // Ready spells are the prepared ones not yet spent: as many of each level as the slots still unspent.
      const left = creature.state.slots ?? most;
      creature.state.ready = prepared.map((p, i) => p.slice(0, Math.min(p.length, left[i] ?? 0)));
      creature.state.prepared = prepared;
      creature.state.slots = creature.state.ready.map(r => r.length);
    }
    return creature;
  }
  static withinLevel(actor: Fighter, ability: ArenaAbility): boolean {
    return !!actor.innateSpells?.[ability.id]
      || (ability.spell ? Metamagic.slot(ability) : ability.level ?? 0) <= Fighting.maxSpellLevel(actor.level);
  }
  static needsSlot(ability: Spell): boolean { return Metamagic.slot(ability) > 0; }
  // The level index of the ready slot a spell would spend, if any: the lowest of its level or higher that is ready.
  static slotFor(caster: Caster, ability: Spell): number | undefined {
    if (SpellMemory.reserve(caster, ability.id, Metamagic.slot(ability))) { return; }
    const ready = caster.ready ?? [], minimum = Math.max(0, Metamagic.slot(ability) - 1);
    for (let i = minimum; i < ready.length; i++) { if (ready[i]!.length) { return i; } }
    return undefined;
  }
  // A spell draws on ready slots or the innate pool. A daily limit can further restrict either.
  static casts(caster: Caster, ability: Spell): number {
    const { channel } = caster;
    if (channel && !channel.holding && channel.spell === ability.id) { return channel.remaining; }
    if (!SpellMemory.available(caster, ability.id)) { return 0; }
    const reserve = SpellMemory.reserve(caster, ability.id, Metamagic.slot(ability));
    const extra = reserve?.recalled ? 1 : Math.floor((reserve?.amount ?? 0) / Math.max(1, Metamagic.slot(ability)));
    const slots = (caster.ready ?? []).slice(Math.max(0, Metamagic.slot(ability) - 1));
    const ready = DailyUses.innate(caster, ability) ? Infinity : slots.reduce((n, r) => n + r.length, 0);
    return Math.max(0, Math.min(SpellModes.available(caster, ability.id), DailyUses.left(caster, ability) ?? Infinity,
      ready + extra));
  }
  // Whether it can be used now: what it costs is there, and what it can do only so often a day is not used up (an
  // innate spell draws on its kind's spells a day: see DailyUses).
  static affordable(caster: Caster, ability: Spell & { effects?: ArenaAbility['effects'] }): boolean {
    const change = SpellModes.change(ability.id);
    if (change) {
      const effect = ability.effects?.[0];
      return effect?.kind === 'apply' && !!(caster.conditions ?? caster.statuses)
        ?.some(s => s.shapechange === change && s.remaining > 0 && s.id !== effect.status);
    }
    if ((caster.conditions ?? caster.statuses)?.some(s => s.id === 'mist_body')
      && !['wait', 'flee'].includes(ability.id ?? '')) { return false; }
    if (caster.channel && !caster.channel.holding && caster.channel.spell === ability.id) { return true; }
    if (!SpellMemory.available(caster, ability.id) || !SpellModes.available(caster, ability.id)) { return false; }
    if (!DailyUses.ready(caster, ability)) { return false; }
    if (ability.spell && caster.innate?.includes(ability.id ?? '')) { return true; }
    if (ability.spell) {
      const slot = Metamagic.slot(ability);
      return slot <= 0 || !!SpellMemory.reserve(caster, ability.id, slot)
        || !!caster.ready?.some((r, i) => i >= slot - 1 && r.length);
    }
    return (ability.cost ?? 0) <= caster.mana;
  }
  static readonly maintain = 'maintain_concentration';
  static readonly maintenance: ArenaAbility = { id: Spellcasting.maintain, name: 'Maintain Concentration',
    effects: [], description: 'Keep the spell on its original subjects without spending another slot. Taking another action releases it.' };
  static channel(ability: ArenaAbility, context: EffectContext) {
    const { actor } = context;
    if (!context.free && actor && ability.spell?.concentrate && context.spellCastId
      && (context.areas?.contains(context.spellCastId)
        || context.fighters.some(f => f.statuses.some(s => s.dispelGroup === context.spellCastId)))) {
      actor.channel = { spell: ability.id, level: ability.spell.level, targets: [], remaining: 0,
        holding: context.spellCastId };
    } else if (!context.free && actor?.channel?.spell === ability.id && context.resisting) {
      actor.channel.resistance = Object.fromEntries(context.resisting);
    }
  }
  static holding(actor: Fighter, fighters: readonly Fighter[]): boolean {
    const cast = actor.channel?.holding;
    return !!cast && fighters.some(f => f.hp > 0 && f.statuses.some(s => s.dispelGroup === cast));
  }
  static readonly weapon = ['melee', 'ranged'];
  // A sustained sequence reuses its audience. Other channels exclude each earlier target.
  static sequence(actor: Fighter | undefined, ability: ArenaAbility) {
    if (!ability.spell?.sustain || !ability.effects.some(e => e.during)) { return ability.effects; }
    const total = ability.spell?.sustain;
    if (typeof total !== 'number' || !total || ability.effects.some(({ during: d }) => !d || !Number.isInteger(d[0])
      || !Number.isInteger(d[1]) || d[0] < 1 || d[1] > total || d[1] < d[0])) {
      throw new Error('Invalid sustained effect interval');
    }
    const prior = actor?.channel;
    const step = prior?.spell === ability.id ? total - prior.remaining + 1 : 1;
    return ability.effects.filter(e => e.during![0] <= step && step <= e.during![1]);
  }
  // Spend the action and its resources once, even if concentration subsequently fails.
  static commit(actor: Fighter, ability: ArenaAbility, target: string) {
    if (ability.id === this.maintain) {
      if (!actor.channel?.holding) { throw new Error('No spell to maintain'); }
      actor.cooldowns[ability.id] = 1;
      return;
    }
    const prior = actor.channel?.spell === ability.id && !actor.channel.holding ? actor.channel : undefined;
    if (prior?.targets.includes(target)) { throw new Error('Already targeted in this casting'); }
    if (!prior) { Spellcasting.spend(actor, ability); }
    delete actor.channel;
    const duration = ability.spell?.sustain ?? 1;
    const turns = typeof duration === 'number' ? duration
      : Lasting.at(duration, actor.innateSpells?.[ability.id]?.castingLevel
        ?? CastingLevel.of(actor, ActorValues.hitDice(actor)));
    const remaining = (prior?.remaining ?? turns) - 1;
    if (remaining > 0) {
      actor.channel = { spell: ability.id, level: ability.spell!.level,
        targets: ability.spell?.repeatTarget || ability.effects.some(e => e.during)
          ? [] : [...prior?.targets ?? [], target], remaining };
    }
    // Not again this turn, or for its cooldown after; but a weapon strikes as often as its bearer has actions.
    if (ability.cooldown || !this.weapon.includes(ability.id)) {
      // Only spells sharing the creature's pool have the extra wait between casts.
      const pooled = actor.innate?.includes(ability.id) && !actor.innateSpells?.[ability.id];
      const rests = ability.spell && pooled ? ability.spell.level * 2 : 0;
      actor.cooldowns[Metamagic.original(ability.id)] = Math.max(ability.cooldown ?? 0, rests) + 1;
    }
  }
  static spend(caster: Caster, ability: Spell) {
    if (!SpellModes.available(caster, ability.id)) { throw new Error('Insufficient experience or caster level'); }
    if (!DailyUses.ready(caster, ability)) { throw new Error(`No daily uses for ${ability.id}`); }
    const slot = ability.spell && this.needsSlot(ability) && !DailyUses.innate(caster, ability);
    if (!SpellMemory.available(caster, ability.id)) { throw new Error('No spell to recall'); }
    if (slot && SpellMemory.use(caster, ability.id, Metamagic.slot(ability))) {
      DailyUses.spend(caster, ability);
      return;
    }
    const i = slot ? this.slotFor(caster, ability) : undefined;
    if (slot && i === undefined) { throw new Error(`No ready slot for ${ability.id}`); }
    DailyUses.spend(caster, ability);
    if (!ability.spell) { caster.mana -= ability.cost ?? 0; return; }
    if (i === undefined) { return; }
    const xp = SpellModes.price(ability.id);
    if (xp) { caster.experience! -= xp; }
    // The slot that named it, where one of that level did. Otherwise take the first ready.
    const ready = caster.ready![i]!, named = ready.indexOf(Metamagic.original(ability.id!));
    ready.splice(named < 0 ? 0 : named, 1);
    caster.slots![i] = caster.ready![i]!.length;
  }
  // Makes up to `count` spent slots ready again, lowest level first; how many came back.
  static restore(caster: { maxSlots?: number[] } & Caster, count: number): number {
    let restored = 0;
    (caster.prepared ?? []).forEach((prepared, i) => {
      const spent = [...prepared];
      for (const id of caster.ready![i]!) { spent.splice(spent.indexOf(id), 1); }
      const back = spent.slice(0, Math.max(0, count - restored));
      restored += back.length;
      // Ready spells keep the order they were prepared in.
      const left = [...caster.ready![i]!, ...back];
      caster.ready![i] = prepared.filter(id => left.includes(id) && left.splice(left.indexOf(id), 1).length > 0);
      caster.slots![i] = caster.ready![i]!.length;
    });
    return restored;
  }
  // Prepares `incoming` in a slot of level `index + 1` that held `outgoing`; ready at once if that slot was.
  static prepare(caster: Caster, index: number, outgoing: string, incoming: string): boolean {
    const prepared = caster.prepared?.[index], ready = caster.ready?.[index];
    if (!prepared?.includes(outgoing) || this.levelOf(incoming) > index + 1 || this.levelOf(incoming) < 1) {
      throw new Error(`Cannot prepare ${incoming} in place of ${outgoing}`);
    }
    prepared[prepared.indexOf(outgoing)] = incoming;
    const now = !!ready?.includes(outgoing);
    if (now) { ready![ready!.indexOf(outgoing)] = incoming; }
    return now;
  }
  static ordinal(level: number): string {
    return ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'][level - 1] ?? `level ${level}`;
  }
}
