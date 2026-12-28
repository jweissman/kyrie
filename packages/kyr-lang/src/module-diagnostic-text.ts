import type { Call, Module, Signature } from './module';
import type { VocabularyContext } from './vocabulary';
import type { SiteSpan } from './declaration-sites';
import { ModulePositions } from './module-positions';

export class ModuleDiagnosticText {
  static kind(module: Module, kind: string, span?: SiteSpan): void {
    if (kind !== 'entity' && !module.kinds.includes(kind)) {
      throw new Error(ModulePositions.message(span, `Unknown kind ${kind}`));
    }
  }
  static shape(s: Signature): string {
    return `${s.name}(${s.types.map((t, i) => s.roles?.[i] ? `${s.roles[i]}: ${t}` : t).join(', ')})`;
  }
  // The names there are of a kind, where they are few; for something learned (knows), how it is declared, which an
  // Inference's author was told nowhere (OR-11862).
  static known(module: Module, kind: string | undefined, arg = ''): string {
    if (kind === 'place' && arg === 'nowhere') { return `: ${ModuleDiagnosticText.nowhere}`; }
    if (kind === 'fact') { return `: nothing is learned by that name; declare it (Discovery ${arg} "…"), its words as noted`; }
    // Written as a property (`Manner gentle.`, for manner_gentle), they are named as they are written there.
    const under = `${kind}_`, bare = arg.startsWith(under);
    const of = module.entities.filter(e => e.type === kind)
      .map(e => bare && e.id.startsWith(under) ? e.id.slice(under.length) : e.id);
    const many = kind === 'capability' ? { of: 'capabilities', most: 60 } : { of: `${kind}s`, most: 12 };
    return of.length && of.length <= many.most ? `: no ${kind} of that name; the ${many.of} are ${of.join(', ')}` : '';
  }
  // One thing asked for where a kind of thing is named, or the other way about: `carries` of a kind was never so, with
  // nothing said (The Last Note's whistle, and a hint in Thrume that nobody could be told: OR-13241).
  static other(call: Call, type: string): string {
    const [who, what] = call.args;
    return call.name === 'carries' && type === 'itemkind' ? `; ${what} is a kind of thing: holding(${who}, ${what}) asks for one of `
      + 'a kind, and carries for one thing declared (Item …)'
      : call.name === 'holding' && type === 'item' ? `; ${what} is one thing: carries(${who}, ${what}) asks for it, and `
        + 'holding for any of a kind' : '';
  }
  // To be nowhere is to be taken from where one is, not a place to be put at (OR-12291).
  private static readonly nowhere = 'no place is called nowhere; who is to be nowhere is taken from where they are '
    + '(their `at` retracted; in a scene, `(Aled is taken from the cellar)`)';
  static unrun(vocabulary: VocabularyContext, arg: string, kind: string | undefined): string | undefined {
    const ability = kind === 'ability' ? vocabulary.ability(arg) : undefined;
    return ability?.unsupported ? `: ${ability.name} is Orsino's, and Kyr cannot run it (${Object.values(ability.unsupported)
      .join(' ')})` : undefined;
  }
}
