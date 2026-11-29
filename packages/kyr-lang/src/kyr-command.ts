import { KyrInterpreter, type KyrTrace } from './kyr-interpreter';
import { GrammarPage, type GrammarSources } from './grammar-page';

// Kyr's own command line (bin/kyrie kyr; the package's own `kyr` to come), on the reference interpreter alone: what it
// reads is given it (the file's text), so the language touches no file system.
//   kyr check <file.kyr>               read and check it: "ok", or what is wrong at its line
//   kyr run <file.kyr> [<act> …]       begin it, take each act given (by its id or its words) and show what each
//                                      changed and why, then the acts offered
//   kyr grammar <the package's src>    the language's reference, written from its grammars and their examples
export class KyrCommand {
  static readonly usage = 'kyr check <file.kyr> | kyr run <file.kyr> [<act> …] | kyr grammar <dir>';
  // The lines said, and the exit status (0 ok, 1 refused, 2 misused).
  static main(args: readonly string[], read: (file: string) => string): { lines: string[]; status: number } {
    const [verb, file, ...acts] = args;
    if (verb === 'grammar' && file) { return this.grammar(file, read); }
    if (!file || (verb !== 'check' && verb !== 'run')) { return { lines: [this.usage], status: 2 }; }
    const checked = KyrInterpreter.check(read(file));
    if ('error' in checked) {
      return { lines: [`${file}${checked.line ? `:${checked.line}:${checked.column}` : ''}: ${checked.error}`], status: 1 };
    }
    if (verb === 'check') { return { lines: [`${file}: ok`, ...checked.notes.map(n => `  ${n}`)], status: 0 }; }
    let run = KyrInterpreter.start(checked.module);
    const lines: string[] = [];
    for (const act of acts) {
      try {
        const { next, trace } = run.take(act);
        lines.push(...this.told(trace)); run = next;
      } catch (e) { return { lines: [...lines, (e as Error).message], status: 1 }; }
    }
    if (run.reached) { return { lines: [...lines, 'The goal is reached.'], status: 0 }; }
    const offered = run.offered();
    return { lines: [...lines, ...offered.length ? ['Offered:', ...offered.map(a => `  ${a.id}  ${a.label}`)]
      : ['Nothing is offered.']], status: 0 };
  }
  // The reference (GrammarPage), from the grammars and the examples in a folder (the package's src).
  static grammar(dir: string, read: (file: string) => string): { lines: string[]; status: number } {
    const sources = Object.fromEntries(Object.entries(GrammarPage.files).map(([k, f]) => [k, read(`${dir}/${f}`)]));
    try { return { lines: GrammarPage.write(sources as GrammarSources).replace(/\n$/, '').split('\n'), status: 0 }; }
    catch (e) { return { lines: [(e as Error).message], status: 1 }; }
  }
  // What one act did: its words, its changes, and each rule after it with why.
  static told(trace: KyrTrace): string[] {
    return [`> ${trace.act}`, ...trace.said ? [`  ${trace.said}`] : [], ...trace.changed.map(c => `  ${c}`),
      ...trace.fired.flatMap(f => [`  ${f.rule} fired, because ${f.because.join(' and ')}`,
        ...f.said ? [`    ${f.said}`] : [], ...f.changed.map(c => `    ${c}`)])];
  }
}
