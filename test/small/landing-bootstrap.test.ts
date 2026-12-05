import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

// OR-7780: bun install skips the postinstall bootstrap when nothing changed, so the scripts that make or rebase a
// tree write the generated files themselves.
const read = (path: string) => readFileSync(path, 'utf8');

describe('the landing scripts bootstrap their generated files', () => {
  test('worktree.sh runs the bootstrap after bun install', () => {
    const text = read('scripts/machine/worktree.sh');
    expect(text.indexOf('bootstrap-artifacts.sh')).toBeGreaterThan(text.indexOf('bun install'));
  });
  test('land.sh runs it after its rebase, before check:fast', () => {
    const text = read('scripts/landing/land.sh');
    const at = text.indexOf('bash scripts/bootstrap-artifacts.sh');
    expect(at).toBeGreaterThan(text.indexOf('rebase -q origin/main'));
    expect(at).toBeLessThan(text.indexOf('bun run check:fast'));
  });
  test('the merge driver is declared and passed wherever a tree is rebased or stacked', () => {
    expect(read('.gitattributes')).toContain('doc/architecture/features.json merge=features');
    for (const path of ['scripts/machine/worktree.sh', 'scripts/landing/land.sh', 'scripts/landing/stack.sh',
      'scripts/landing/rebase-register.sh']) { expect(read(path)).toContain('merge.features.driver'); }
  });
});
