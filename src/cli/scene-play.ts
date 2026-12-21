import { readFileSync, readdirSync, watch, type FSWatcher } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { Glob } from 'bun';
import { SceneModules, SceneScript } from 'kyr-lang';
import { Journey } from '../session/journey';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import { OverlayBundleSource } from '../campaign/overlay-bundle-source';
import { PlayTool } from './play-tool';

// `kyrie scene play <file.scene> [--watch] [--seed s] [step …]` (OR-5636; the studio's first tier,
// doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28)): a scene script played at once in the
// terminal's plain lines, from its
// head. Its folder's scripts are its module, lowered as every reader lowers them: played in the campaign that installs
// the folder's module where one does (an adventure's own), else on their own on the shared rules (a script that
// writes its own sets and company). The company is put at the script's place (its `where:`, or its first page's) and
// what is there is told; each step is played by the label a player sees, and what is offered after is listed.
// --watch plays it again from its head on every save of a script in the folder, a fault said at the script's line.
interface Played { file: string; steps: string[]; seed: string; print: (line: string) => void }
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
    const played: Played = { file: resolve(file), steps, seed: flags.get('seed') ?? 'journey', print };
    const failed = await this.play(played);
    if (!flags.has('watch')) { return failed; }
    this.watch(played);
    return new Promise<number>(() => undefined);
  }
  // Played again from its head whenever a script of its folder is saved (a burst of saves played once).
  static watch(played: Played): FSWatcher {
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
  static async play(played: Played): Promise<number> {
    const { print } = played;
    let j: Journey;
    try { j = await this.start(played.file, played.seed); } catch (e) { print(`! ${(e as Error).message}`); return 1; }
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
  // The campaign that installs the folder's module, else the folder's scripts as a module of their own. A fresh
  // source each time, so that a save is read again.
  static async start(file: string, seed: string): Promise<Journey> {
    const dir = dirname(file), own = this.campaign(dir);
    const source = new OverlayBundleSource(NodeBundleSource.shared, own ? {} : this.alone(dir));
    return Journey.start(own ?? join(dir, '.scene-play.campaign.json'), seed, { source });
  }
  private static campaign(dir: string): string | undefined {
    const root = NodeBundleSource.root, bundle = readdirSync(dir).find(f => f === 'module.json');
    if (!bundle) { return undefined; }
    return [...new Glob('data/**/*.campaign.json').scanSync(root)].map(f => join(root, f)).find(f => {
      const modules = (JSON.parse(readFileSync(f, 'utf8')) as { modules?: { bundle?: string }[] }).modules ?? [];
      return modules.some(m => m.bundle && resolve(dirname(f), m.bundle) === join(dir, bundle));
    });
  }
  // The folder's scripts on the shared rules, its company its own (the scripts write their sets and company).
  private static alone(dir: string): Record<string, string> {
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
  // Where the script happens: its front matter's `where:`, or its first page that names a place.
  private static place(file: string): string | undefined {
    const script = SceneScript.read(readFileSync(file, 'utf8'), file);
    return script.front.where ?? script.pages.map(p => /(?:^|\s)at\s+(\w+)/.exec(p.head)?.[1]).find(Boolean);
  }
}
