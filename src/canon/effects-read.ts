import { SpellModes } from '../rules/spell-modes';
import { Canon } from './canon';
import { CanonRuntime } from './canon-runtime';
import type { Effect } from 'kyr-lang';

// The catalog's abilities' effects as the runtime reads them, once each, for the effects port's lowering (OR-1101).
export class EffectsRead {
  private static readonly read = new Map<string, readonly Effect[]>();
  static effects(id: string): readonly Effect[] {
    const had = this.read.get(id);
    if (had) { return had; }
    const base = SpellModes.fieldBase(id), a = Canon.abilities[Canon.resolve('abilities', base)];
    const spell = a && !a.unsupported ? CanonRuntime.ability(base, a) : undefined;
    const effects = !spell ? [] : base === id ? spell.effects : SpellModes.find([spell], id)?.effects ?? [];
    this.read.set(id, effects);
    return effects;
  }
}
