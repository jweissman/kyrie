import { describe, expect, it } from 'bun:test';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { Kyrie } from '../../src/Kyrie';
import { MadeFirst } from '../../src/boot/made-first';
import { Config } from '../../src/ports/config';

// Kyrie, the one composition root (OR-8326; doc/design/kyrie-front-door-2026-12-12.md (archived: docs-prune-2026-12-28)
// §1–3): its boot gives each part
// once, in order, however many times it is asked (the configuration, the setting, the paintings, the realiser the
// root gives, the installation carried, the parse store); a part asked for before it names itself and the boot; and
// nothing under src, packages or web/engine imports Kyrie but the boots of the roots themselves.
const root = resolve(import.meta.dir, '../..');
// A bun run outside the repository (no bunfig.toml, so nothing preloaded), importing the files by their paths.
const bare = (code: string) => {
  const dir = mkdtempSync(join(tmpdir(), 'kyrie-boot-'));
  try {
    const p = Bun.spawnSync(['bun', '-e', code], { cwd: dir, env: { ...process.env } });
    return p.stdout.toString().trim();
  } finally { rmSync(dir, { recursive: true, force: true }); }
};
const at = (path: string) => JSON.stringify(`${root}/${path}`);
describe('Kyrie booted', () => {
  it('is booted here by the preload, each part once and in order, a second boot the same', () => {
    expect(Kyrie.booted).toBe(true);
    expect(Kyrie.parts).toEqual(['config', 'setting', 'paintings', 'realiser', 'readings', 'lives', 'carrier', 'store']);
    expect(Kyrie.boot()).toBe(Kyrie);
    expect(Kyrie.parts).toEqual(['config', 'setting', 'paintings', 'realiser', 'readings', 'lives', 'carrier', 'store']);
    expect(Kyrie.config).toBe(Config.current);
    expect(Kyrie.config.env).toBe('test');
  });
  it('gives each part once though booted twice, and a part asked for before says so by name', () => {
    const out = bare(`const { Repertoire } = await import(${at('src/rules/repertoire.ts')});
      try { Repertoire.given; } catch (e) { console.log(String(e)); }
      const { Kyrie } = await import(${at('src/Kyrie.ts')});
      Kyrie.boot({ store: false, env: { JOURNEY_TRACE: '1' } }); Kyrie.boot({ env: {} });
      console.log(JSON.stringify([Kyrie.parts, Kyrie.config.journeyTrace]));
      const { Realiser } = await import(${at('src/ports/realiser.ts')});
      try { Realiser.given; } catch (e) { console.log(String(e)); }`).split('\n');
    expect(out[0]).toMatch(/the setting's repertoire before it was given: boot Kyrie at the composition root/);
    expect(JSON.parse(out[1]!)).toEqual([['config', 'setting', 'paintings'], true]);
    // A root that gives no realiser (OR-8593): a campaign that asks for kits says what it was not given, and by whom.
    expect(out[2]).toMatch(/the setting's realiser \(a campaign that asks for kits\) before it was given: boot Kyrie/);
  }, 30000);
  it('is imported by no shared code: only the roots\' boots import it', () => {
    const roots = new Set(['src/Kyrie.ts', 'src/boot/node-boot.ts', 'web/engine/worker-boot.ts']);
    const walk = (dir: string): string[] => readdirSync(dir).flatMap(n => {
      const p = join(dir, n);
      return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(n) ? [p] : [];
    });
    const importing = ['src', 'packages/kyr-lang/src', 'web/engine'].flatMap(d => walk(join(root, d)))
      .map(f => relative(root, f)).filter(f => !roots.has(f))
      .filter(f => /from\s+['"][./]*(?:src\/)?Kyrie['"]|import\(['"][./]*(?:src\/)?Kyrie['"]\)/.test(readFileSync(join(root, f), 'utf8')));
    expect(importing).toEqual([]);
  });
});
// A checkout whose generated files are not made yet says so, and how they are made, before anything of the engine is
// asked for (Lot Forty-One's friction, OR-13250): it had ended in a module not found, whatever was run.
describe('a checkout without its generated files', () => {
  it('is told the one command that makes them, and one that has them nothing', () => {
    const [script] = /scripts\/\S+/.exec(MadeFirst.wanting(import.meta.dir) ?? '') ?? [];
    expect(existsSync(join(root, script!))).toBe(true);
    expect(MadeFirst.wanting(root)).toBeUndefined();
  });
  it('is told so first, by a tool or by a spec', () => {
    const preloads = [...readFileSync(join(root, 'bunfig.toml'), 'utf8').matchAll(/^preload = \["([^"]+)"/gm)].map(m => m[1]);
    expect(preloads).toEqual(['./src/boot/made-first.ts', './src/boot/made-first.ts']);
  });
});
