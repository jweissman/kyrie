import type { Module, Signature } from './module';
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
    const of = module.entities.filter(e => e.type === kind).map(e => e.id);
    return of.length && of.length <= (kind === 'capability' ? 60 : 12) ? `: no ${kind} of that name; the ${kind === 'capability' ? 'capabilities' : `${kind}s`} are ${of.join(', ')}` : '';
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
