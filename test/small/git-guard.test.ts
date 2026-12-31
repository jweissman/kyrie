import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// The git put before the real one in a helper's shell (scripts/machine/bin/git): it refuses what would change the main
// worktree, the owner's checkout, and nothing else. A helper whose `cd` had failed switched the owner's branch
// (31 December). Tried on a repository of its own, with one worktree beside it.
describe('git in a helper\'s shell', () => {
  const guard = resolve(import.meta.dir, '../../scripts/machine/bin');
  let at: string, owners: string, own: string;
  const run = (cwd: string, args: string[], helper = true) => {
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== 'CLAUDECODE' && !k.startsWith('GIT_')));
    const p = Bun.spawnSync(['git', ...args], { cwd, stdout: 'pipe', stderr: 'pipe',
      env: { ...env, PATH: `${guard}:${process.env['PATH'] ?? ''}`, ...helper ? { CLAUDECODE: '1' } : {} } });
    return { code: p.exitCode, said: `${p.stdout.toString()}${p.stderr.toString()}`.trim() };
  };
  const branch = (cwd: string) => run(cwd, ['branch', '--show-current']).said;
  beforeAll(() => {
    at = realpathSync(mkdtempSync(join(tmpdir(), 'git-guard-')));
    owners = join(at, 'owners'); own = join(at, 'own');
    const made = [[at, 'init', '-q', '-b', 'main', owners], [owners, '-c', 'user.name=t', '-c', 'user.email=t@example.com',
      'commit', '-q', '--allow-empty', '-m', 'one'], [owners, 'branch', 'other'], [owners, 'worktree', 'add', '-q', '-b', 'mine', own]];
    for (const [cwd, ...args] of made) { expect(run(cwd!, args, false)).toEqual({ code: 0, said: '' }); }
  });
  afterAll(() => rmSync(at, { recursive: true, force: true }));
  it('refuses what would change the owner\'s checkout, from in it or by its path', () => {
    for (const args of [['checkout', '-q', 'other'], ['switch', '-q', 'other'], ['stash'], ['add', '-A'], ['reset', '--hard'],
      ['merge', 'other']]) {
      for (const [cwd, all] of [[owners, args], [own, ['-C', owners, ...args]]] as const) {
        const r = run(cwd, [...all]);
        expect([r.code, r.said]).toEqual([9, expect.stringContaining(`REFUSED: git ${args[0]} in the owner's checkout`)]);
      }
    }
    expect(branch(owners)).toBe('main');
  });
  it('lets it be read, and brought up to main', () => {
    for (const args of [['status', '--short'], ['log', '--oneline', '-1'], ['merge', '-q', '--ff-only', 'other']]) {
      expect(run(owners, args).code).toBe(0);
    }
  });
  it('passes everything in a worktree of the helper\'s own, and all that the owner does', () => {
    expect(run(owners, ['-C', own, 'checkout', '-q', '-b', 'next']).code).toBe(0);
    expect(branch(own)).toBe('next');
    expect(run(owners, ['checkout', '-q', 'other'], false).code).toBe(0);
    expect(branch(owners)).toBe('other');
  });
});
