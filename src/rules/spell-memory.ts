import type { ConditionInstance } from '../creature';
import type { Fighter } from '../model';
import { Metamagic } from './metamagic';

export interface Memory {
  statuses?: ConditionInstance[]; conditions?: ConditionInstance[];
  spellHistory?: Record<string, number>;
}

// A prepared slot in Kyr may pay for any spell known. Remember the actual spell, never the slot label.
export class SpellMemory {
  static record(actor: Fighter, id: string, level: number) {
    if (!actor.abilities.includes('mages_lucubration') || actor.innate?.includes(id)
      || level < 1 || level > 5 || actor.stock?.[id] || actor.abilitySources?.[id]) { return; }
    (actor.spellHistory ??= {})[Metamagic.original(id)] = 144;
  }
  static advance(actor: Fighter) {
    const past = actor.spellHistory;
    if (!past) { return; }
    for (const id of Object.keys(past)) {
      if (--past[id]! <= 0) { delete past[id]; }
    }
    if (!Object.keys(past).length) { delete actor.spellHistory; }
  }
  static available(actor: Memory, id?: string) {
    return !id || Metamagic.original(id) !== 'mages_lucubration'
      || !!Object.keys(actor.spellHistory ?? {}).length;
  }
  // Pick the recalled spell at its next use. Later castings cannot change this set.
  static held(actor: Memory, status: string) {
    return status === 'recalled_spell' ? { recalled: Object.keys(actor.spellHistory ?? {}) } : {};
  }
  static reserve(actor: Memory, id: string | undefined, level: number) {
    if (!id || level < 1 || level > 5) { return; }
    const held = actor.statuses ?? actor.conditions;
    if (!held?.length) { return; }
    return held.find(s => s.id === 'recalled_spell' && s.recalled?.includes(Metamagic.original(id)))
      ?? held.find(s => s.id === 'extra_preparation' && (s.amount ?? 0) >= level);
  }
  static use(actor: Memory, id: string | undefined, level: number): boolean {
    const reserve = this.reserve(actor, id, level);
    if (!reserve) { return false; }
    if (reserve.id === 'extra_preparation' && (reserve.amount! -= level) > 0) { return true; }
    const held = (actor.statuses ?? actor.conditions)!;
    held.splice(held.indexOf(reserve), 1);
    return true;
  }
}
