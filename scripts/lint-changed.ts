// The inner loop's lint (OR-9508; the owner, 21 December: "the perf work is intended to improve inner loop before
// anything else"): eslint over the files changed against origin/main, not the tree. Over the tree, cold, it took
// 115 s and ran out of heap at node's default in a fresh worktree (its cache is keyed by the worktree's absolute
// paths, so a new one never reuses another's); one file costs the typed rule's program, about 9 s and 1.7 GB, and
// each file after it about 10 ms. The whole tree is still linted where the rules or the types' setting change (the
// config, a tsconfig, the packages), where there is no origin/main to compare with, or by KYRIE_LINT_ALL=1; and
// always in CI (`bun run lint`, the check job), so what a gate lints does not shrink.
// Since 30 December the program is of the changed files and what they import, and not of the tree (OR-13821): nine
// files took 2.1 GB and 12.5 s, and take 1.2 GB and 7.6 s; one took 2 GB, and takes 0.9.
//   bun scripts/lint-changed.ts          (run by `bun run lint:fast`, a part of check:fast)
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

export class LintChanged {
  static readonly lintable = /\.(?:[cm]?[jt]s|tsx)$/;
  static readonly ignored = /^(?:out|site|coverage|node_modules|doc)\//;
  // A change to any of these can move a verdict on a file that did not change, so the whole tree is linted (bun.lock
  // for a dependency's version: package.json's scripts alone move none).
  static readonly wholeTree = /^(?:eslint\.config\.mts|bun\.lock|(?:.*\/)?tsconfig[^/]*\.json)$/;
  static readonly heap = '--max-old-space-size=4096';
  static readonly eslint = ['bunx', 'eslint', '--max-warnings=0', '--no-warn-ignored', '--cache', '--cache-strategy',
    'content', '--cache-location', 'node_modules/.cache/eslint/cache.json'];

  // The changed files' own program: they, what they import, and the shapes of what is imported as text.
  static readonly program = 'node_modules/.cache/eslint/changed.json';
  static readonly config = ['--config', 'scripts/lint-changed.config.mts'];
  static readonly ambient = ['src/types-eslint-plugin-no-comments.d.ts', 'packages/kyr-lang/src/ohm.d.ts'];
  static programOf(files: string[]): object {
    return { extends: '../../../tsconfig.json', compilerOptions: { lib: ['ESNext', 'DOM', 'DOM.Iterable'] },
      files: [...new Set([...files, ...LintChanged.ambient])].map(f => `../../../${f}`), include: [], exclude: [] };
  }

  // What to lint, given the paths changed against the base (null: there is no base): the lintable ones, or the tree.
  static choose(changed: string[] | null): string[] | 'all' {
    if (changed === null || changed.some(f => LintChanged.wholeTree.test(f))) { return 'all'; }
    return [...new Set(changed)].filter(f => LintChanged.lintable.test(f) && !LintChanged.ignored.test(f)).sort();
  }

  static async main(): Promise<number> {
    const files = process.env['KYRIE_LINT_ALL'] ? 'all' : LintChanged.choose(await LintChanged.changed());
    if (files !== 'all' && files.length === 0) {
      console.log('lint: no file changed against origin/main');
      return 0;
    }
    const existing = files === 'all' ? ['.'] : files.filter(f => existsSync(f));
    console.log(files === 'all' ? 'lint: the whole tree' : `lint: ${existing.length} files changed against origin/main`);
    const env = { ...process.env, NODE_OPTIONS: `${process.env['NODE_OPTIONS'] ?? ''} ${LintChanged.heap}`.trim() };
    if (files !== 'all') {
      mkdirSync('node_modules/.cache/eslint', { recursive: true });
      writeFileSync(LintChanged.program, JSON.stringify(LintChanged.programOf(existing)));
    }
    const child = Bun.spawn([...LintChanged.eslint, ...files === 'all' ? [] : LintChanged.config, ...existing], { stdout: 'inherit', stderr: 'inherit', env });
    return await child.exited;
  }

  // The paths changed since the merge base with origin/main, committed or not, and the untracked ones not ignored.
  private static async changed(): Promise<string[] | null> {
    const base = await LintChanged.git(['merge-base', 'HEAD', 'origin/main']);
    if (base === null || base.trim() === '') { return null; }
    const diff = await LintChanged.git(['diff', '--name-only', '--diff-filter=ACMR', base.trim()]);
    const untracked = await LintChanged.git(['ls-files', '--others', '--exclude-standard']);
    if (diff === null || untracked === null) { return null; }
    return `${diff}\n${untracked}`.split('\n').filter(f => f !== '');
  }

  private static async git(args: string[]): Promise<string | null> {
    const child = Bun.spawn(['git', ...args], { stdout: 'pipe', stderr: 'ignore' });
    const [out, status] = await Promise.all([new Response(child.stdout).text(), child.exited]);
    return status === 0 ? out : null;
  }
}
if (import.meta.main) { process.exitCode = await LintChanged.main(); }
