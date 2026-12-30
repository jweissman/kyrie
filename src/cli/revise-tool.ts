// `kyrie revise`: a line met in play, its source, the edit, and the same moment again (OR-13784; the owner, 30
// December: "Inspect a rendered line and locate its source. Edit the source. Replay the same circumstances. Observe
// the effect of the revision."). A moment is a play as `kyrie play` is asked it, or one kept by --keep; it is kept
// beside the tree's other caches, and never written over unless asked. The edit is made in the author's own editor.
//   bin/kyrie revise keep <name> [--force] <campaign.json> | --world <seed> | <kept play.json> [options] [step ...]
//   bin/kyrie revise where <name> ["words of the line"]
//   bin/kyrie revise again <name>
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import type { Journey } from '../session/journey';
import { EditFaults } from './edit-faults';
import { KeptMoment, type Moment } from './kept-moment';
import { MomentAgain } from './moment-again';
import { PlayTool } from './play-tool';
import { ReviseReport } from './revise-report';
import { TemplatePlaces } from './template-places';
import type { Kept } from './traces';
import { WhySources } from './why-sources';

type Print = (line: string) => void;
export class ReviseTool {
  static readonly usage = 'usage: kyrie revise keep <name> [--force] <campaign.json> | --world <seed> | <kept play.json>'
    + ' [play options] [step ...]\n       kyrie revise where <name> ["words of the line"]\n       kyrie revise again <name>';
  static async main(args: string[], print: Print = console.log): Promise<number> {
    const [verb, name, ...rest] = args;
    if (!verb || !name || !['keep', 'where', 'again'].includes(verb)) { print(this.usage); return 2; }
    if (verb === 'keep') { return this.keep(name, rest, print); }
    if (!existsSync(this.path(name))) { print(`no moment is kept as ${name}: kyrie revise keep ${name} …`); return 2; }
    const kept = JSON.parse(readFileSync(this.path(name), 'utf8')) as Moment;
    if (verb === 'where') {
      for (const line of ReviseReport.where(kept, rest.join(' '))) { print(line); }
      return 0;
    }
    return this.again(kept, print);
  }
  static path(name: string): string {
    return name.endsWith('.json') ? name : join(NodeBundleSource.root, 'node_modules/.cache/kyrie-moments', `${name}.json`);
  }
  private static async keep(name: string, rest: string[], print: Print): Promise<number> {
    const force = rest.includes('--force'), path = this.path(name);
    if (existsSync(path) && !force) { print(`${name} is kept already (--force to keep it anew)`); return 2; }
    const asked = rest.filter(a => a !== '--force'), [first] = asked;
    // A play kept as a test (Traces: `kyrie play --keep`) is asked as it was.
    const play = first?.endsWith('.json') && existsSync(first)
      ? (JSON.parse(readFileSync(first, 'utf8')) as Partial<Kept>).play : undefined;
    const args = play ? [...play, ...asked.slice(1)] : asked, o = PlayTool.parse(args);
    if (!o.campaign && !o.world && !o.part) { print(this.usage); return 2; }
    const { journey, lead, source } = await this.begun(args);
    const steps = [...lead, ...await PlayTool.steps(o.file), ...o.steps];
    const sources = source && new WhySources(journey.session.scenario, source, journey.session.seed);
    const kept = await KeptMoment.keep(journey, { args, steps, ...sources ? { sources } : {} });
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify(kept));
    for (const line of ReviseReport.where(kept, '')) { print(line); }
    print(`kept as ${name}, ${kept.steps.length} steps; edit, then: bin/kyrie revise again ${name}`);
    return 0;
  }
  // A process of its own, begun after the edit: the templates are read as the engine's code is.
  private static async again(kept: Moment, print: Print): Promise<number> {
    const faults = EditFaults.since(kept.files), wrong = faults.templates();
    print(faults.saved.length ? `changed since it was kept: ${faults.said}` : 'no script or template under data is changed since it was kept');
    if (wrong.length) { print(['it does not compile:', ...wrong].join('\n')); return 1; }
    let started: Awaited<ReturnType<typeof ReviseTool.begun>>;
    try { started = await this.begun(kept.args); } catch (e) {
      print(`it does not compile:\n${faults.placed((e as Error).message)}`);
      return 1;
    }
    const played = await MomentAgain.play(started.journey, kept);
    for (const line of ReviseReport.again(kept, played)) { print(line); }
    return played.parted ? 1 : 0;
  }
  private static async begun(args: string[]): Promise<{ journey: Journey; lead: string[]; source?: WhySources['source'] }> {
    const o = PlayTool.parse(args), started = await TemplatePlaces.during(() =>
      PlayTool.start({ ...o, source: new NodeBundleSource() }));
    started.journey.roll(o.roll);
    return started;
  }
}
