import { describe, expect, test } from 'bun:test';
import { LandingEvidence } from '../../scripts/landing/evidence';
import { readFileSync } from 'node:fs';
import generated from '../../scripts/generated-outputs.json';

// OR-7780: bun install skips the postinstall bootstrap when nothing changed, so the scripts that make or rebase a
// tree write the generated files themselves.
const read = (path: string) => readFileSync(path, 'utf8');

describe('the landing scripts bootstrap their generated files', () => {
  test('serializes access to the fixed gate checkout before even clearing it', () => {
    const gate = read('scripts/landing/gate.sh');
    const lock = gate.indexOf('flock 7 || exit 9');
    expect(gate).toContain('exec 7>"$W/gate.lock" || exit 9');
    expect(lock).toBeGreaterThan(gate.indexOf('exec 7>'));
    expect(lock).toBeLessThan(gate.indexOf('worktree remove'));
  });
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
  test('every merge driver asked for is named to git, wherever a tree is made, rebased or stacked', () => {
    const drivers = read('scripts/landing/merge-drivers.sh');
    const asked = [...read('.gitattributes').matchAll(/merge=(\w+)/g)].map(m => m[1]!);
    expect(asked).toContain('features');
    expect(asked.filter(name => !drivers.includes(`name ${name} `))).toEqual([]);
    for (const path of ['scripts/machine/worktree.sh', 'scripts/landing/land.sh', 'scripts/landing/stack.sh',
      'scripts/landing/rebase-register.sh']) { expect(read(path)).toContain('/merge-drivers.sh"'); }
  });
});

describe('the install makes only what the code reads as it loads', () => {
  test('makes no report, and every output it does make is the manifest\'s', () => {
    const outputs = generated.outputs.filter(o => o.when === 'install').map(o => o.path);
    expect(outputs.filter(path => /^doc\/|lookbook/.test(path))).toEqual([]);
    const made = [...read('scripts/build-bundles.ts').matchAll(/import\('([^']+)'\)/g)].map(m => m[1]!);
    expect(made.length).toBeGreaterThan(0);
    expect(made.filter(path => /report|lookbook|cli\/handbook|feature-map|manifest/.test(path))).toEqual([]);
  });
});

describe('branch evidence before the landing queue stacks commits', () => {
  test('requires the full lane for rules, gold and content, leaving reports and tests on the fast path', () => {
    for (const path of ['src/presentation/glance.ts', 'src/rules/strike.ts', 'data/sites/inn.kyr',
      'data/openings/yard.scene', 'data/people/priest.persona', 'data/rules/perks.mercy',
      'data/catalog/items/gear.json', 'web/engine/engine-host.ts',
      'src/frame/menu.ts', 'src/fight-end.ts', 'packages/kyr-lang/src/world.ts']) {
      expect(LandingEvidence.gameplay(['doc/STATUS.md', path])).toBe(true);
    }
    expect(LandingEvidence.gameplay(['data/README.md', 'scripts/quality/read.ts', 'test/small/x.test.ts'])).toBe(false);
  });
  test('requires all the suite shards on the submitted revision, even if the run looks green', () => {
    const run = { databaseId: 1, headSha: 'abcd1234', conclusion: 'success' };
    const jobs = ['suite 2/2', 'lint', 'suite 1/2'].map(name => ({ name, conclusion: 'success' }));
    expect(LandingEvidence.complete(run.headSha, run, jobs)).toBe(true);
    expect(LandingEvidence.complete('abcd5678', run, jobs)).toBe(false);
    expect(LandingEvidence.complete(run.headSha, { ...run, conclusion: 'failure' }, jobs)).toBe(false);
    expect(LandingEvidence.complete(run.headSha, run, jobs.slice(1))).toBe(false);
    expect(LandingEvidence.complete(run.headSha, run, [])).toBe(false);
    jobs[0]!.conclusion = 'skipped';
    expect(LandingEvidence.complete(run.headSha, run, jobs)).toBe(false);
  });
});
