import { Installed } from './installed';
import type { ArenaAbility, Change, Effect, VerbResolver, World } from 'kyr-lang';

// What an ability's effects mean for the world they land in, through the rules domain a setting installs (the world
// shadow: doc/design/research-abilities-and-the-world-2026-11-26.md (archived: docs-prune-2026-12-28) §3.1, §3.4;
// OR-1100): the kernel's element a kind
// of harm lets loose where it lands. The kernel owns the elements and what they do to things (data/rules/elements.kyr);
// the domain owns its kinds of harm. From the campaign's installation in scope (src/ports/installed.ts), never a
// process-wide current domain; one that installs no shadow lets nothing loose.
export interface EffectDomain {
  element(damageType: string): string | undefined;
  // What an ability's effects would write to the world, lowered to Kyr's changes before it is used (OR-1101): a thing
  // put to an element's try, a capability its condition grants the company. Read by the forecast (Outcome), so that a
  // spell's row is marked for what it would do, as any act's is by its success.
  lower?(ability: string, at: { world: World; actor: string; target: string }): Change[];
  verb?: VerbResolver;
}
export class EffectShadows {
  static element(damageType: string, spell?: ArenaAbility['spell']): string | undefined {
    if (spell?.creaturesOnly) { return undefined; }
    return Installed.current().effects?.element(damageType);
  }
  static lower(ability: string, at: { world: World; actor: string; target: string }): Change[] {
    return Installed.current().effects?.lower?.(ability, at) ?? [];
  }
  static verb(): VerbResolver | undefined { return Installed.current().effects?.verb; }
  // What an effect said by a declared verb writes of the world (its lowering: OR-1332), its target role bound to what
  // the role denotes where it is read: `tried(it, opening)` cast at the linen is `tried(linen, opening)`. Nothing
  // where the role denotes nothing there, or no declared verb said it: a reader reads the change, never the word.
  static lowered(effect: Effect, roles: Partial<Record<Effect['target'], string>>): Change | undefined {
    const change = effect.lowering, bound = roles[effect.target];
    if (!change || bound === undefined) { return undefined; }
    return { ...change, call: { ...change.call, args: change.call.args.map(a => a === effect.target ? bound : a) } };
  }
}
