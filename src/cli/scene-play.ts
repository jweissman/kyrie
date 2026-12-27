import { readFileSync, readdirSync, watch, type FSWatcher } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { Glob } from 'bun';
import { SceneModules, SceneScript, SceneSockets } from 'kyr-lang';
import { Journey } from '../session/journey';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import { OverlayBundleSource } from '../campaign/overlay-bundle-source';
import { BrickWorld } from './brick-world';
import { PlayTool } from './play-tool';

// `kyrie scene play <file.scene> [--watch] [--seed s] [step …]` (OR-5636; the studio's first tier,
// doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28)): a scene script played at once in the
// terminal's plain lines, from its
// head. Its folder's scripts are its module, lowered as every reader lowers them: played in the campaign that installs
// the folder's module where one does (an adventure's own); a brick, or any script that asks for a company or is bound
// to somebody, by itself in the small world made for its sockets (BrickWorld; OR-10365), what fills each said first;
// else on their own on the shared rules (a script that writes its own sets and company). The company is put at the
// script's place (its `where:`, or its first page's; a brick is about it already) and what is there is told; each step
// is played by the label a player sees, and what is offered after is listed.
// --watch plays it again from its head on every save of a script in the folder, a fault said at the script's line.
interface Playing { file: string; steps: string[]; seed: string; print: (line: string) => void }
export class ScenePlay {
  static readonly usage = 'usage: bin/kyrie scene play <file.scene> [--watch] [--seed s] [step ...]';
  static async main(args: string[], print: (line: string) => void = console.log): Promise<number> {
    const steps: string[] = [], flags = new Map<string, string>();
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--seed') { flags.set('seed', args[++i] ?? ''); } else if (args[i] === '--watch') {
        flags.set('watch', 'yes');
      } else { steps.push(args[i]!); }
    }
    const file = steps.shift();
    if (!file || !SceneModules.is(file)) { print(this.usage); return 1; }
    const played: Playing = { file: resolve(file), steps, seed: flags.get('seed') ?? 'journey', print };
    const failed = await this.play(played);
    if (!flags.has('watch')) { return failed; }
    this.watch(played);
    return new Promise<number>(() => undefined);
  }
  // Played again from its head whenever a script of its folder is saved (a burst of saves played once).
  static watch(played: Playing): FSWatcher {
    let pending: ReturnType<typeof setTimeout> | undefined;
    played.print(`-- watching ${relative(process.cwd(), dirname(played.file)) || '.'} (ctrl-c to stop)`);
    return watch(dirname(played.file), (_event, name) => {
      if (!name || !SceneModules.is(String(name))) { return; }
      clearTimeout(pending);
      pending = setTimeout(() => {
        played.print(`\n-- ${String(name)} saved: played again from its head`);
        void this.play(played);
      }, 150);
    });
  }
  // One play from the head: 0 where it played, 1 where it did not load or a step was not offered.
  static async play(played: Playing): Promise<number> {
    const { print } = played;
    let j: Journey;
    try { j = await this.start(played); } catch (e) { print(`! ${(e as Error).message}`); return 1; }
    const place = this.place(played.file);
    if (place) {
      try { j.put(j.campaign.playerActor ?? 'party', place); } catch { print(`! no place ${place} to begin at`); }
    }
    print(`-- at ${j.at(j.campaign.playerActor ?? 'party') ?? 'nowhere'}: ${j.seen()}`);
    for (const step of played.steps) {
      const before = j.taken.length;
      try { await j.step(step); } catch (e) { print(`! ${(e as Error).message}`); return 1; }
      for (const t of j.taken.slice(before)) { print(`[${t.label}] ${t.page}`); }
    }
    for (const line of PlayTool.offered(j.choices().map(c => [c.full, c.label]))) { print(`  ${line}`); }
    return 0;
  }
  // The campaign that installs the folder's module; else the world made for a script's sockets; else the folder's
  // scripts as a module of their own. A fresh source each time, so that a save is read again.
  static async start({ file, seed, print }: Playing): Promise<Journey> {
    const dir = dirname(file), own = this.campaign(dir);
    const made = own ? undefined : BrickWorld.played(file, readFileSync(file, 'utf8'));
    if (made) {
      if (made.filled.length) { print(`-- bound: ${made.filled.map(([id, to]) => `${id}: ${to}`).join('; ')}`); }
      // A fault is said of the script played, wherever it is, not of its place in the library.
      return Journey.start(made.campaign, seed, { source: made.source }).catch((e: Error) => {
        throw new Error(e.message.replaceAll(made.as, file).replaceAll(relative(NodeBundleSource.root, made.as), file));
      });
    }
    const source = new OverlayBundleSource(NodeBundleSource.shared, own ? {} : this.scripts(dir));
    return Journey.start(own ?? join(dir, '.scene-play.campaign.json'), seed, { source });
  }
  // A brick, or any script made for sockets or a company, begun in its small world and no more; nothing for another.
  static async alone(file: string): Promise<void> {
    const at = resolve(file);
    if (this.campaign(dirname(at)) || !BrickWorld.played(at, readFileSync(at, 'utf8'))) { return; }
    await this.start({ file: at, steps: [], seed: 'lint', print: this.silent });
  }
  private static silent(): void { return; }
  private static campaign(dir: string): string | undefined {
    const root = NodeBundleSource.root, bundle = readdirSync(dir).find(f => f === 'module.json');
    if (!bundle) { return undefined; }
    return [...new Glob('data/**/*.campaign.json').scanSync(root)].map(f => join(root, f)).find(f => {
      const modules = (JSON.parse(readFileSync(f, 'utf8')) as { modules?: { bundle?: string }[] }).modules ?? [];
      return modules.some(m => m.bundle && resolve(dirname(f), m.bundle) === join(dir, bundle));
    });
  }
  // The folder's scripts on the shared rules, its company its own (the scripts write their sets and company).
  private static scripts(dir: string): Record<string, string> {
    const source = readdirSync(dir).filter(f => SceneModules.is(f)).sort();
    // Its id the scripts' own (`id: wayworn-cult.street-debts` is wayworncult), as the lowering names its module.
    const front = source.length ? SceneScript.read(readFileSync(join(dir, source[0]!), 'utf8')).front : {};
    const id = (front.module ?? front.id ?? basename(dir)).split('.')[0]!.toLowerCase().replace(/[^a-z0-9]/g, '') || 'scene';
    return {
      [join(dir, '.scene-play.module.json')]: JSON.stringify({ version: 1, source, rules: ['world', 'bonds'],
        globals: ['party'], exports: { party: 'party' } }),
      [join(dir, '.scene-play.campaign.json')]: JSON.stringify({ version: 1, name: `${id}, played as a script`,
        modules: [{ id, bundle: '.scene-play.module.json' }],
        party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] }),
    };
  }
  // Where the script happens: its front matter's `where:`, or its first page that names a place, unless that is one it
  // is bound to, where the company stands as it begins.
  private static place(file: string): string | undefined {
    const script = SceneScript.read(readFileSync(file, 'utf8'), file);
    const at = script.front.where ?? script.pages.map(p => /(?:^|\s)at\s+(\w+)/.exec(p.head)?.[1]).find(Boolean);
    return SceneSockets.of(script.front.bound).some(s => s.id === at) ? undefined : at;
  }
}
