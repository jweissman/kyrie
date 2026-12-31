#!/usr/bin/env bun
// The codemod for an act's price (OR-8483): an Action whose own Requires ends by asking that the company can pay
// (`… and quantity(actor, gold) >= 12`) and which pays it first of all on success (`Decrease quantity(actor, gold) by
// 12.`, and `Increase quantity(merrow, gold) by 12.` to the one it is with) says so once, `… for 12 gold`, which the
// parser lowers to the same guard and the same changes (ActPrice). An act that hands the gold to anyone but the one
// it is with, or is with someone and hands it to no one, is left as it was: the form says where the gold goes. Each
// file converted is proved as the presences' codemod proves it (KyrWith.made). And the hand-written price guards
// counted, by the census the ratchet holds (prices: Requires clauses asking quantity(actor, gold) >= n).
//   bun scripts/kyr-price.ts <file.kyr|dir>… [--write]
//   bun scripts/kyr-price.ts --count
import '../src/boot/preload';
import { writeFileSync } from 'node:fs';
import { KyrWith } from './kyr-with';
import { Texts } from './texts';

export class KyrPrice {
  private static readonly action = new RegExp('^( {2}Action \\w+(?:\\([^)]*\\))? "(?:[^"\\\\]|\\\\.)*"(?: once)?'
    + '(?: at \\w+)?(?: with (\\w+))?) \\{$');
  static readonly guard = /quantity\(actor, gold\) >= \d+/;
  static count(root = 'data'): number {
    return KyrWith.files([root]).reduce((n, f) => n + Texts.read(f).split('\n')
      .filter(l => /^\s*Requires /.test(l) && this.guard.test(l)).length, 0);
  }
  // What Kyr makes of a text (KyrWith.made), or what refused it.
  static made(text: string): string {
    try { return KyrWith.made(text); } catch (e) { return `refused ${(e as Error).message}`; }
  }
  static converted(text: string): { text: string; acts: string[] } {
    const lines = text.split('\n'), out: string[] = [], acts: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      const head = this.action.exec(lines[i]!), end = head ? lines.indexOf('  }', i) : -1;
      const made = head && end > i ? this.act(lines.slice(i + 1, end), head[2]) : undefined;
      if (!head || !made) { out.push(lines[i]!); continue; }
      out.push(`${head[1]} for ${made.gold} gold {`, ...made.body, '  }');
      acts.push(/Action (\w+)/.exec(head[1]!)![1]!); i = end;
    }
    return { text: out.join('\n'), acts };
  }
  private static act(body: string[], payee: string | undefined): { gold: string; body: string[] } | undefined {
    const r = body.findIndex(l => l.startsWith('    Requires ')), s = body.findIndex(l => l.startsWith('    On success { '));
    const m = r >= 0 ? /^ {4}Requires (?:(.*) and )?quantity\(actor, gold\) >= (\d+)\.$/.exec(body[r]!) : null;
    if (!m || s < 0) { return undefined; }
    const n = m[2]!, paid = `Decrease quantity(actor, gold) by ${n}.${payee ? ` Increase quantity(${payee}, gold) by ${n}.` : ''}`;
    const success = /^ {4}On success \{ (.*) \}$/.exec(body[s]!)?.[1];
    if (!success?.startsWith(paid)) { return undefined; }
    const rest = success.slice(paid.length).trim();
    // Spent where it is with no one: the gold handed on to someone at once is that someone's, which the form says by
    // `with`, so such an act is left.
    if (!payee && /^Increase quantity\(\w+, gold\)/.test(rest)) { return undefined; }
    const out = body.flatMap((l, i) => i === r ? m[1] ? [`    Requires ${m[1]}.`] : []
      : i === s ? rest ? [`    On success { ${rest} }`] : [] : [l]);
    return { gold: n, body: out };
  }
}
if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.includes('--count')) { console.log(KyrPrice.count()); process.exit(0); }
  for (const file of KyrWith.files(args.filter(a => !a.startsWith('--')))) {
    const text = Texts.read(file), { text: after, acts } = KyrPrice.converted(text);
    if (!acts.length) { continue; }
    const was = KyrPrice.made(text), same = !was.startsWith('refused') && was === KyrPrice.made(after);
    console.log(`${same ? 'same' : 'DIFFERS'}  ${file}: ${acts.join(', ')}`);
    if (same && args.includes('--write')) { writeFileSync(file, after); }
  }
}
