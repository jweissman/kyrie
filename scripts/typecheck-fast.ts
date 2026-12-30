#!/usr/bin/env bun
// The inner loop's typecheck, of what changed (OR-13820; the owner, 30 December: "working out how we can make
// typechecking take less mem"). The whole program was checked afresh each time, 3.4 GB and 11 to 19 s for the root and
// 1.5 GB for the page, whatever had been touched. tsgo keeps what it found (node_modules/.cache/tsc) and checks again
// a file that changed and those that read a declaration of it that changed: a body edited, in a spec or in Campaign
// itself, is 1.6 GB and 2.5 s. The declarations are written out beside what is kept, and read by nobody: without them
// the first edit of each file goes to everything that imports it, since tsgo knows only that its text is another. An
// error stands in what is kept, and is said again until it is mended. A declaration many files read changed is dear
// still (3.4 GB), and so is a tree with nothing kept (4 GB): two checkers and not four, which take half a gigabyte more
// for three seconds less, and are no quicker on an edit. Nothing is left unchecked: a tree with nothing kept (CI's, on
// every push) checks the whole, and the night does by tsc itself.
//   bun scripts/typecheck-fast.ts [root] [web]      (run by `bun run typecheck:fast`, and a part each of check:fast)
export class TypecheckFast {
  static readonly projects = { root: '.', web: 'web' } as const;
  static readonly kept = 'node_modules/.cache/tsc';
  static command(project: keyof typeof TypecheckFast.projects): string[] {
    const kept = `${TypecheckFast.kept}/${project}`;
    return ['bunx', 'tsgo', '-p', TypecheckFast.projects[project], '--noEmit', 'false', '--declaration',
      '--emitDeclarationOnly', '--rootDir', '.', '--outDir', kept, '--incremental', '--tsBuildInfoFile',
      `${kept}.tsbuildinfo`, '--checkers', '2'];
  }
  static main(argv: string[]): number {
    const asked = Object.keys(TypecheckFast.projects) as (keyof typeof TypecheckFast.projects)[];
    for (const project of argv.length ? asked.filter(p => argv.includes(p)) : asked) {
      const { exitCode } = Bun.spawnSync(TypecheckFast.command(project), { stdout: 'inherit', stderr: 'inherit' });
      if (exitCode !== 0) { return exitCode; }
    }
    return 0;
  }
}
if (import.meta.main) { process.exitCode = TypecheckFast.main(process.argv.slice(2)); }
