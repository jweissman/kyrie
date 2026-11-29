import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AssetCatalog } from '../asset-catalog';
import { ModuleLint } from '../module-lint';
import { StudioDrafts, type Draft } from './studio-drafts';
import { StudioWorktree } from './studio-worktree';
import type { StudioSources } from './studio-sources';

export type GuardStep = 'target' | 'source' | 'parse' | 'lint' | 'fmt' | 'ratchets' | 'commit';
export interface GuardCheck { step: GuardStep; ok: boolean; said: string }
// saved: one commit made; refused: why not; checked: every check passed, and nothing kept (a dry run).
export type Saved = { saved: true; sha: string; files: string[]; checks: GuardCheck[] }
  | { saved: false; refused: string; checks: GuardCheck[] } | { saved: false; checked: true; checks: GuardCheck[] };

// Saving is guarded (Studio, OR-3820, the brief's §2): a draft is written only into the session's own worktree
// (StudioWorktree), only over the words it was drafted from (the source not moved since), and kept only if the files
// it touches still read (parse), `bin/kyrie lint --module` passes on them (ModuleLint), `kyr fmt --check` leaves
// them as they are where the base has the formatter, and the prose ratchets of test/small hold over the whole first
// hour. A draft that fails any is refused, with the reason, and the worktree's files are put back as they were. One
// that passes is one commit on the session's branch, with the page's bundle written again where the bundle holds it.
export class StudioGuard {
  static readonly ratchets = ['test/small/answer-length.test.ts', 'test/small/clause-load.test.ts',
    'test/small/empty-words.test.ts', 'test/small/speech-prose.test.ts', 'test/small/prose-lint.test.ts'];
  constructor(private readonly sources: StudioSources, private readonly worktree: StudioWorktree) {}
  async save(drafts: readonly Draft[], target = this.worktree.path, message = 'Studio: words drafted', dry = false)
    : Promise<Saved> {
    const checks: GuardCheck[] = [];
    const away = StudioWorktree.refusal(target, this.worktree.session);
    if (away) { return StudioGuard.refused(checks, 'target', away); }
    if (!drafts.length) { return StudioGuard.refused(checks, 'source', 'nothing is drafted'); }
    const files = [...new Set(drafts.map(d => d.file))].sort(), outside = files.find(f => !this.worktree.inside(f));
    if (outside) { return StudioGuard.refused(checks, 'target', `${outside} is outside the Studio worktree`); }
    checks.push({ step: 'target', ok: true, said: this.worktree.path });
    const was = Object.fromEntries(files.map(f => [f, this.read(f)]));
    const moved = this.moved(drafts, was);
    if (moved) { return StudioGuard.refused(checks, 'source', moved); }
    checks.push({ step: 'source', ok: true, said: `${files.length} file${files.length === 1 ? '' : 's'}` });
    for (const f of files) {
      writeFileSync(join(this.worktree.path, f), StudioDrafts.applied(was[f]!, drafts.filter(d => d.file === f)));
    }
    const failed = this.checked(files, was, checks);
    if (failed || dry) {
      for (const f of files) { writeFileSync(join(this.worktree.path, f), was[f]!); }
      return failed ? { saved: false, refused: `${failed.step}: ${failed.said}`, checks }
        : { saved: false, checked: true, checks };
    }
    return this.commit(files, message, checks);
  }
  private static refused(checks: GuardCheck[], step: GuardStep, said: string): Saved {
    checks.push({ step, ok: false, said });
    return { saved: false, refused: `${step}: ${said}`, checks };
  }
  private read(file: string): string | undefined {
    try { return readFileSync(join(this.worktree.path, file), 'utf8'); } catch { return undefined; }
  }
  // Why a draft no longer stands over the words it was drafted from, if it does not.
  private moved(drafts: readonly Draft[], was: Record<string, string | undefined>): string | undefined {
    for (const d of drafts) {
      const text = was[d.file], source = this.sources.read(d.file);
      if (text === undefined) { return `${d.file} is not in the Studio worktree`; }
      if (source === undefined || text.slice(d.at, d.end) !== source.slice(d.at, d.end)) {
        return `${d.file}:${d.line} has moved in the Studio worktree since it was drafted`;
      }
    }
    return undefined;
  }
  // The first check the drafted files fail, each check said as it passes.
  private checked(files: string[], was: Record<string, string | undefined>, checks: GuardCheck[])
    : GuardCheck | undefined {
    for (const step of ['parse', 'lint', 'fmt', 'ratchets'] as const) {
      const c = { step, ...this.check(step, files, was) };
      checks.push(c);
      if (!c.ok) { return c; }
    }
    return undefined;
  }
  private check(step: 'parse' | 'lint' | 'fmt' | 'ratchets', files: string[],
    was: Record<string, string | undefined>): { ok: boolean; said: string } {
    switch (step) {
      case 'parse': return this.parse(files, was);
      case 'lint': return this.run(['bun', 'src/cli/kyrie.ts', 'lint', '--module', ...files]);
      case 'fmt': return this.fmt(files);
      case 'ratchets': return this.run(['bun', 'test', '--timeout', '60000', ...StudioGuard.ratchets]);
    }
  }
  private parse(files: string[], was: Record<string, string | undefined>): { ok: boolean; said: string } {
    const errors = files.flatMap(f => ModuleLint.findings(f, was[f]!, this.read(f)!).filter(x => x.check === 'parse'));
    return errors.length ? { ok: false, said: errors.map(e => `${e.where}: ${e.message}`).join('; ') }
      : { ok: true, said: `${files.length} read` };
  }
  // Kyr's formatter where the base has it (bin/kyrie kyr fmt --check); where it has not, the layout is the drafted
  // files' lines outside their strings, which the parse step has held as they were.
  private fmt(files: string[]): { ok: boolean; said: string } {
    const kyr = files.filter(f => f.endsWith('.kyr'));
    if (!kyr.length) { return { ok: true, said: 'no Kyr module to format' }; }
    const r = this.spawn(['bun', 'src/cli/kyrie.ts', 'kyr', 'fmt', '--check', ...kyr]);
    if (r.status === 2) {
      return { ok: true, said: 'kyr fmt is not on this base: the layout held as the parse step read it' };
    }
    return { ok: r.status === 0, said: r.out || 'formatted as written' };
  }
  private run(command: string[]): { ok: boolean; said: string } {
    const r = this.spawn(command);
    return { ok: r.status === 0, said: r.status === 0 ? `${command.slice(0, 3).join(' ')}… passed`
      : r.out.split('\n').filter(l => /error|fail|✗|Expected|Received/i.test(l)).slice(0, 12).join('\n') || r.out.slice(-800) };
  }
  private spawn(command: string[]): { status: number; out: string } {
    const r = Bun.spawnSync(command, { cwd: this.worktree.path, env: { ...process.env, FORCE_COLOR: '0' } });
    return { status: r.exitCode ?? 1, out: `${r.stdout.toString()}${r.stderr.toString()}`.trim() };
  }
  // Git in the worktree, as Studio where the machine names no one (a runner's checkout).
  private git(...args: string[]): { status: number; out: string } {
    const named = this.spawn(['git', '-C', this.worktree.path, 'config', 'user.email']).out !== '';
    return this.spawn(['git', '-C', this.worktree.path,
      ...named ? [] : ['-c', 'user.name=Kyrie Studio', '-c', 'user.email=studio@kyrie.invalid'], ...args]);
  }
  private async commit(files: string[], message: string, checks: GuardCheck[]): Promise<Saved> {
    const bundled = files.some(f => f.startsWith('data/') && AssetCatalog.read.test(f.slice(5))
      && !AssetCatalog.skipped.test(f.slice(5)));
    if (bundled) { await AssetCatalog.write(this.worktree.path); }
    const add = [...files, ...bundled ? ['web/bundles.generated.json'] : []];
    const added = this.git('add', '--', ...add);
    const made = added.status === 0 ? this.git('commit', '-q', '-m', message) : added;
    if (made.status !== 0) {
      checks.push({ step: 'commit', ok: false, said: made.out });
      return { saved: false, refused: `commit: ${made.out}`, checks };
    }
    const sha = this.git('rev-parse', 'HEAD').out;
    checks.push({ step: 'commit', ok: true, said: sha });
    return { saved: true, sha, files: add, checks };
  }
}
