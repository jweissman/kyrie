// The inner loop's lint (OR-9508; the owner, 21 December: "the perf work is intended to improve inner loop before
// anything else"): eslint over the files changed against origin/main, not the tree. Over the tree, cold, it took
// 115 s and ran out of heap at node's default in a fresh worktree (its cache is keyed by the worktree's absolute
// paths, so a new one never reuses another's); one file costs the typed rule's program, about 9 s and 1.7 GB, and
// each file after it about 10 ms. The whole tree is still linted where the rules or the types' setting change (the
// config, a tsconfig, the packages), where there is no origin/main to compare with, or by KYRIE_LINT_ALL=1; and
// always in CI (`bun run lint`, the check job), so what a gate lints does not shrink.
// Since 30 December the program is of the changed files and what they import, and not of the tree (OR-13821): nine
// files took 2.1 GB and 12.5 s, and take 1.2 GB and 7.6 s; one took 2 GB, and takes 0.9.
// And since 2 January the whole tree is linted so too, a share of its files at a time, each share's program its own:
// eslint over `.` held one program of some 9,000 files, and had run out of node's 4 GB every night from 31 December.
//   bun scripts/lint-changed.ts [--all]  (run by `bun run lint:fast`, a part of check:fast; --all by `bun run lint`)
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

  // The whole tree's files in shares, those that lie together in one, for they import much the same.
  static readonly share = 1200;
  static shares(files: string[]): string[][] {
    const all = [...new Set(files)].filter(f => LintChanged.lintable.test(f) && !LintChanged.ignored.test(f)).sort();
    return Array.from({ length: Math.ceil(all.length / LintChanged.share) },
      (_, i) => all.slice(i * LintChanged.share, (i + 1) * LintChanged.share));
  }

  static async main(whole = false): Promise<number> {
    const files = whole || process.env['KYRIE_LINT_ALL'] ? 'all' : LintChanged.choose(await LintChanged.changed());
    if (files !== 'all' && files.length === 0) {
      console.log('lint: no file changed against origin/main');
      return 0;
    }
    const named = files === 'all' ? LintChanged.shares(await LintChanged.tree()) : [files];
    console.log(files === 'all' ? `lint: the whole tree, ${named.flat().length} files in ${named.length} shares`
      : `lint: ${files.length} files changed against origin/main`);
    let status = 0;
    for (const share of named) {
      // Each is linted, whatever the one before had to say.
      const told = await LintChanged.lint(share.filter(f => existsSync(f)));
      status ||= told;
    }
    return status;
  }

  private static async lint(files: string[]): Promise<number> {
    mkdirSync('node_modules/.cache/eslint', { recursive: true });
    writeFileSync(LintChanged.program, JSON.stringify(LintChanged.programOf(files)));
    const env = { ...process.env, NODE_OPTIONS: `${process.env['NODE_OPTIONS'] ?? ''} ${LintChanged.heap}`.trim() };
    return Bun.spawn([...LintChanged.eslint, ...LintChanged.config, ...files],
      { stdout: 'inherit', stderr: 'inherit', env }).exited;
  }

  // Every file there is, kept or not yet kept.
  private static async tree(): Promise<string[]> {
    const listed = await LintChanged.git(['ls-files', '--cached', '--others', '--exclude-standard']);
    if (!listed) { throw new Error('lint: the tree could not be listed'); }
    return listed.split('\n');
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
if (import.meta.main) { process.exitCode = await LintChanged.main(process.argv.includes('--all')); }
