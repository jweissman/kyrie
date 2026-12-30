// Play kept as a regression test (brief X). A play by `kyrie play … --keep <name>` is kept as the command it was (its
// arguments) and where it came to: the place, the watch, and what the page told at its last step. A game saved from
// the browser, by `kyrie keep <transcript.json> <name>`: its transcript, and where its commands come to. Each is a file
// of test/fixtures/traces, and test/traces.test.ts plays each again and holds it to what was kept.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, isAbsolute, join, relative, resolve } from 'node:path';
import { PlaySession, type Transcript } from '../session/play-session';
import { DrawnWorld } from '../composition/drawn-world';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import { ModuleWriter } from 'kyr-lang';
import { KeptRecord } from '../session/kept-record';

// Where a play came to.
export interface Came { at: string; watch: number; told: string }
// A play kept: the command (a play's arguments) or the transcript (a file beside it) it was, and where it came to.
export interface Kept extends Came { about: string; play?: string[]; transcript?: string }

export class Traces {
  static readonly dir = 'test/fixtures/traces';
  static readonly about = 'Kept by bin/kyrie play --keep, or bin/kyrie keep, and played again by test/traces.test.ts:'
    + ' what it came to must be what it comes to.';
  static async keep(name: string, kept: Omit<Kept, 'about'>, root = process.cwd()): Promise<string> {
    const outside = this.outside(kept.play ?? [], root);
    if (outside) { throw new Error(`not kept: its steps are read from ${outside}, outside the repository, where no one else can play them again; put them under test/fixtures first`); }
    const path = join(this.dir, `${name}.json`);
    await mkdir(join(root, this.dir), { recursive: true });
    await writeFile(join(root, path), `${JSON.stringify({ about: this.about, ...kept }, null, 1)}\n`);
    return path;
  }
  // A steps file a play reads that is not in the repository (AU-43: warmwall-door kept with `--steps /tmp/s5k.json`
  // could be played nowhere else).
  static outside(play: readonly string[], root: string): string | undefined {
    const steps = play[play.indexOf('--steps') + 1];
    if (!play.includes('--steps') || !steps) { return undefined; }
    const at = relative(root, resolve(root, steps));
    return at.startsWith('..') || isAbsolute(at) ? steps : undefined;
  }
  // A transcript saved from the browser, kept beside where its commands come to. A generated world's is drawn again
  // from its seed, and is kept with its world's name, not where it was drawn on the machine that drew it.
  static async keepTranscript(file: string, name: string, root = process.cwd()): Promise<string> {
    const came = await this.transcript(file), copy = `${name}.transcript.json`;
    const t = KeptRecord.read(await readFile(file, 'utf8'));
    await mkdir(join(root, this.dir), { recursive: true });
    await writeFile(join(root, this.dir, copy), `${JSON.stringify(t.drawn ? { ...t, scenario: basename(t.scenario) } : t, null, 1)}\n`);
    return this.keep(name, { transcript: copy, ...came }, root);
  }
  // A transcript's commands played again, as `kyrie replay` plays them, to where they come. seen: shown the session.
  static async transcript(file: string, seen?: { add(s: PlaySession): unknown }): Promise<Came> {
    const t = KeptRecord.read(await readFile(file, 'utf8'));
    const s = await this.begun(t);
    await s.replay(t.steps);
    seen?.add(s);
    return this.came(s);
  }
  // Where a session has come to: the company's place, the watch, and what the page told at its last step.
  static came(s: PlaySession): Came {
    const c = s.campaign, last = c.history.at(-1);
    return { at: c.world.one('at', c.playerActor ?? 'party') ?? '', watch: c.world.number(ModuleWriter.call('watch', 'clock')),
      told: [...(last?.perceptions ?? []).map(p => p.text), last?.response ?? ''].join(' ').trim() };
  }
  // A record begun again where it began: a generated world drawn again from its seed and what it was drawn for, else
  // its world started with its company (the one way every replay tool begins a record).
  static begun(t: Transcript): Promise<PlaySession> {
    return t.drawn ? DrawnWorld.start(t.seed, t.drawn, NodeBundleSource.shared)
      : PlaySession.start(t.scenario, t.seed, NodeBundleSource.shared, t.party);
  }
  static named(file: string): string { return basename(file, '.json'); }
  // A trace played again, against where it was kept to come (scripts/trace-repin.ts): the same place, watch and words,
  // or each that differs, said.
  static verdict(kept: Came, came: Came): { same: boolean; said: string } {
    const differ = (['at', 'watch', 'told'] as const).filter(k => came[k] !== kept[k])
      .map(k => `${k}: kept ${JSON.stringify(kept[k])}, comes ${JSON.stringify(came[k])}`);
    return { same: !differ.length, said: differ.length ? `not re-pinned: it comes elsewhere now (${differ.join('; ')})`
      : 're-pinned; it comes where it came' };
  }
}
