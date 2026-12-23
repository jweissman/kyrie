import { AbilityParser } from './parse';
import { ModuleSource } from './module-source';
import { SceneNames } from './scene-names';
import { SceneValues } from './scene-values';

// A choice that puts one of the company in harm's way, the player choosing whom (OR-9162; the adit's grope and its
// heaves, as the rules' `risk` and the caught-below's heave do it in Kyr): an item of its bracket,
//   * Feel along the wall in the dark [5 minutes; whoever goes first risks a knock in the dark: 1d4 unless a dexterity
//     save against 11]
// read as the general transition the rules already hold: the act takes a member of the company the player picks
// (offered once for each, `Feel along the wall in the dark; Wenna goes first`), and resolves the hazard on them
// (`Resolve expose(risk_knock_in_the_dark, whoever)`), the hazard declared where it is first written, its effect the
// effect language's own sentence (`Deal (1d4) physical damage to ally unless dexterity save against (11).`), checked
// there.
export interface Risk { member: string; role: string; hazard: string }
export class SceneRisks {
  // The member the act takes: whoever the row names, as its label says them.
  static readonly member = 'whoever';
  private static readonly item = /^whoever\s+(.+?)\s+risks\s+(.+?):\s*(.+)$/;
  private static readonly harm = new RegExp(String.raw`^(\d+d\d+(?:\s*[+-]\s*\d+)?)(?:\s+(\w+))?`
    + String.raw`\s+unless\s+an?\s+(\w+)\s+save\s+against\s+(\d+)$`);
  static is(item: string): boolean { return this.item.test(item); }
  // The risk an item says, its hazard declared among the module's own (declared) where it is first written.
  static read(item: string, at: { file: string; line: number; declared: Map<string, string> }): Risk {
    const m = this.item.exec(item)!, harm = this.harm.exec(m[3]!.trim());
    if (!harm) {
      throw new Error(`${at.file}:${at.line}: [${item}]: what the risk does is <dice> [<kind>] unless a <ability> save `
        + 'against <n> (whoever goes first risks a knock in the dark: 1d4 unless a dexterity save against 11)');
    }
    // Named as a check's difficulty is (dc_<name>), by what a page's choice declares: risk_<its words>.
    const words = m[2]!.trim();
    const id = `risk_${SceneNames.ident(words.replace(/['’]/g, '').replace(/^(an?|the)\s+/i, ''))}`;
    const effect = `Deal (${harm[1]!.replace(/\s+/g, '')}) ${harm[2] ?? 'physical'} damage to ally unless ${harm[3]} `
      + `save against (${harm[4]}).`;
    try { AbilityParser.syntax(id, effect); } catch (error) {
      throw new Error(`${at.file}:${at.line}: [${item}]: ${(error as Error).message}`, { cause: error });
    }
    const name = words.charAt(0).toUpperCase() + words.slice(1);
    if (!at.declared.has(id)) { at.declared.set(id, this.hazard(id, name, effect)); }
    return { member: this.member, role: m[1]!.trim(), hazard: id };
  }
  // The hazard, the parser's own field for its line (ModuleGrammar.HazardDecl); its Kyr its twin's words.
  private static hazard(id: string, name: string, effect: string): string {
    return ModuleSource.field({ field: 'hazard', value: { id, type: 'hazard', name, effect } },
      `Hazard ${id} ${JSON.stringify(name)} means { ${effect} }`, { generator: 'scene', construct: 'Hazard' });
  }
  // What the act asks of whoever it puts at risk (one of the company, awake), and how it resolves.
  static requires(r: Risk): string[] { return [`memberOf(${r.member}, actor)`, `awake(${r.member})`]; }
  static resolve(r: Risk): string { return SceneValues.resolved('expose', r.hazard, r.member); }
  // The row's words: the act's, and whom it puts at risk (`Heave the fallen prop up alone; {whoever} takes the
  // weight`).
  static label(label: string, r: Risk): string { return `${label}; {${r.member}} ${r.role}`; }
}
