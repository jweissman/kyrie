import { KyrDeclarations } from './kyr-declarations';

// A block of World statements raised to a scene's acts (scripts/scene-raise.ts): each the phrase that writes it
// (data/rules/scene.mercy), where one does for whoever acts here (`who`), else World's statement in place. What a
// phrase needs of its act (a cost's purse, a thing spent) is said, so that the act's own condition can leave it out;
// a phrase is used only where its act required that already (`required`), so that nothing is offered that was not.
export interface Raised { acts: string[]; needs: string[]; kyr: number }
export class RaisedActs {
  static raise(block: string, who: string, required: readonly string[]): Raised {
    const out: Raised = { acts: [], needs: [], kyr: 0 };
    const statements = KyrDeclarations.sentences(block);
    for (let i = 0; i < statements.length; i++) {
      const paid = this.payment(statements[i]!, statements[i + 1], who, required);
      if (paid) { out.acts.push(paid.act); out.needs.push(paid.need); i++; continue; }
      const s = statements[i]!;
      const phrase = this.phrase(s.replace(/\.$/, ''), who, required);
      if (phrase) { out.acts.push(phrase.act); if (phrase.need) { out.needs.push(phrase.need); } continue; }
      out.acts.push(`(${s})`); out.kyr++;
    }
    return out;
  }
  private static payment(from: string, to: string | undefined, who: string, required: readonly string[]):
    { act: string; need: string } | undefined {
    if (!to) { return undefined; }
    const w = who.replace(/[()]/g, '');
    const out = new RegExp(String.raw`^Decrease quantity\(${w}, gold\) by (\d+)\.$`).exec(from);
    const got = out && new RegExp(String.raw`^Increase quantity\((\w+), gold\) by ${out[1]}\.$`).exec(to);
    const need = out && `quantity(${w}, gold) >= ${out[1]}`;
    return out && got && need && required.includes(need) ? { act: `(pay ${got[1]} ${out[1]} gold)`, need } : undefined;
  }
  private static phrase(s: string, who: string, required: readonly string[]):
    { act: string; need?: string } | undefined {
    const w = who.replace(/[()]/g, '');
    let m: RegExpExecArray | null;
    // "N gold more", the reading gold alone has: "+N gold" reads as given (+N of a kind) too (OR-7834).
    if ((m = new RegExp(String.raw`^Increase quantity\(${w}, gold\) by (\d+)$`).exec(s))) {
      return { act: `(${m[1]} gold more)` };
    }
    if ((m = new RegExp(String.raw`^Decrease quantity\(${w}, gold\) by (\d+)$`).exec(s))) {
      const need = `quantity(${w}, gold) >= ${m[1]}`;
      // "pay N gold", the reading pay alone has: "-1 gold" reads as one gold spent (-1 of a kind) too.
      return required.includes(need) ? { act: `(pay ${m[1]} gold)`, need } : undefined;
    }
    if ((m = new RegExp(String.raw`^Spend (\w+) from ${w}$`).exec(s))) {
      const need = `holding(${w}, ${m[1]})`;
      return required.includes(need) ? { act: `(-1 ${m[1]})`, need } : undefined;
    }
    if ((m = new RegExp(String.raw`^Give (\w+) to ${w}$`).exec(s))) { return { act: `(+1 ${m[1]})` }; }
    if ((m = new RegExp(String.raw`^Assert knows\(${w}, (\w+)\)$`).exec(s))) { return { act: `(learn ${m[1]})` }; }
    if ((m = new RegExp(String.raw`^Increase standingWith\((\w+), ${w}\) by 1$`).exec(s))) { return { act: `(${m[1]} liked that)` }; }
    if ((m = new RegExp(String.raw`^Assert willing\((\w+), ${w}\)$`).exec(s))) { return { act: `(you can recruit ${m[1]})` }; }
    if ((m = /^Assert state\((\w+), (\w+)\)$/.exec(s))) { return { act: `(${m[1]} is ${m[2]})` }; }
    if ((m = /^Assert at\((\w+), (\w+)\)$/.exec(s))) { return { act: `(${m[1]} to ${m[2]})` }; }
    if (who === 'actor' && (m = /^Retract at\((\w+), site\)$/.exec(s))) { return { act: `(${m[1]} leaves)` }; }
    if ((m = /^Increase (\w+)\(\) by (\d+)$/.exec(s))) { return { act: `(${m[1]} +${m[2]})` }; }
    if ((m = new RegExp(String.raw`^Retract (\w+)\(${w}\)$`).exec(s))) { return { act: `(no longer ${m[1]})` }; }
    if ((m = new RegExp(String.raw`^Assert (\w+)\(${w}\)$`).exec(s))) { return { act: `(${m[1]})` }; }
    return undefined;
  }
}
