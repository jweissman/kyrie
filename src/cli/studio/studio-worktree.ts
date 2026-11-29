import { existsSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';

// Where Studio may save (OR-3820; the owner, 29 November: "we don't want it to mess up worktrees by writing nonsense
// back to them"): a worktree of its own, an authoring branch made by scripts/machine/worktree.sh and named for its
// session (studio-<session>, under KYRIE_WORKTREES, /var/tmp/kyrie by default), and nowhere else. Never the owner's
// checkout, nor another builder's worktree, nor the checkout Studio reads its sources from: a path is the Studio
// worktree only where it is that very directory, a linked worktree (never a repository's own first one) on its own
// branch, and every file written is inside it.
export class StudioWorktree {
  static readonly session = /^[a-z0-9][a-z0-9-]{0,40}$/;
  private constructor(readonly path: string, readonly session: string) {}
  static home(): string { return process.env.KYRIE_WORKTREES ?? '/var/tmp/kyrie'; }
  static named(session: string): string {
    if (!this.session.test(session)) { throw new Error(`a Studio session is named in lower case, digits and -: ${session}`); }
    return `studio-${session}`;
  }
  // The session's worktree, made from a commit of the repository Studio runs in where it is not there yet.
  static made(session: string, base = 'HEAD', repo = process.cwd()): StudioWorktree {
    const name = this.named(session), path = join(this.home(), name);
    if (!existsSync(path)) {
      const made = Bun.spawnSync([join(repo, 'scripts/machine/worktree.sh'), name, base, name],
        { cwd: repo, env: { ...process.env, KYRIE_WORKTREES: this.home() } });
      if (made.exitCode !== 0) { throw new Error(`worktree.sh: ${made.stderr.toString().trim()}`); }
    }
    const why = this.refusal(path, session);
    if (why) { throw new Error(why); }
    return new StudioWorktree(realpathSync(path), session);
  }
  // Why a path is not this session's Studio worktree, or nothing where it is.
  static refusal(path: string, session: string): string | undefined {
    const own = join(this.home(), this.named(session));
    if (!existsSync(path)) { return `${path} is not there`; }
    if (!existsSync(own) || realpathSync(path) !== realpathSync(own)) {
      return `${path} is not the Studio worktree of ${session} (${own}): Studio saves into its own worktree alone`;
    }
    const git = this.git.bind(this, path);
    if (realpathSync(git('rev-parse', '--show-toplevel') || '/') !== realpathSync(path)) {
      return `${path} is not the top of a worktree`;
    }
    const common = resolve(path, git('rev-parse', '--git-common-dir')), dir = resolve(path, git('rev-parse', '--git-dir'));
    if (common === dir) { return `${path} is a repository's own checkout, not a linked worktree`; }
    const branch = git('branch', '--show-current');
    if (branch !== this.named(session)) { return `${path} is on ${branch || 'no branch'}, not ${this.named(session)}`; }
    return undefined;
  }
  private static git(path: string, ...args: string[]): string {
    return Bun.spawnSync(['git', '-C', path, ...args]).stdout.toString().trim();
  }
  // Whether a file's path from the worktree's root stays inside it.
  inside(file: string): boolean {
    const at = resolve(this.path, file);
    return !file.startsWith('/') && !file.split('/').includes('..') && at.startsWith(`${this.path}/`);
  }
  // Taken away, its branch with it (a scratch session's, once its spec has read it).
  remove(repo = process.cwd()): void {
    Bun.spawnSync(['git', '-C', repo, 'worktree', 'remove', '--force', this.path]);
    Bun.spawnSync(['git', '-C', repo, 'branch', '-D', StudioWorktree.named(this.session)]);
  }
}
