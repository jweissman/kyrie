import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { loadavg, tmpdir } from 'node:os';
import { join } from 'node:path';
import { heapStats } from 'bun:jsc';
import { CountryCache } from '../../src/campaign/country-cache';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { PlayRecord } from '../../src/cli/service/play-record';
import { PlayService } from '../../src/cli/service/play-service';
import { StageLedger, type Part } from './stage-ledger';

// One opening of one country read once: milliseconds by stage, each moment in one stage alone, and whole; and the heap
// it kept (after a collection), in MB.
export interface Opening { stages: Record<string, number>; whole: number; heap: number; load: number }
type Read = Record<string, Opening>;

// Opening a country already determined timed apart from making it (OR-11899): on one build and the same seeds, the four
// ways a country is opened, each by its parts, the parts adding up to the whole (StageLedger). Each run is three
// processes, so that nothing of one is warm for another but what is kept on disk between processes (the parses, as on
// any machine that has played once: one run of each seed first, uncounted):
//   fresh     a room of the play service opened in a country nobody has made
//   second    another room opened in it, in the same process
//   again     the process begun again, and the first room taken up from its file
//   pressed   a life begun as the page begins one (what lies near held back through the first frame), its first frame
//             told and an hour waited at once, before anything held back is made
// The `first frame` of each is what the runner tells; the browser's own is CI's to read (test/play-first-act-browser).
export class Openings {
  static readonly ways = ['fresh', 'second', 'again', 'pressed'] as const;
  static readonly seeds = ['s0', 'a1', 'kite', 'iscoed'];
  // In the order a moment is given to them: what is held back made is one part, whatever it is made of, and a source
  // read or bound is one wherever it is asked for. Within a part, the inner stage before the one that holds it.
  static readonly parts: Part[] = [
    { name: 'held back, made', stages: ['taken up'] },
    { name: 'legal acts', stages: ['legal'] },
    { name: 'first frame', stages: ['observe', 'itinerary', 'rows', 'glance', 'leaf', 'menu', 'screen', 'frame'] },
    { name: 'the act', stages: ['act', 'resolve', 'expand', 'digest', 'tell', 'aims'] },
    { name: 'sources read, bound', stages: ['read', 'parse', 'parse kept', 'bind'] },
    { name: 'written', stages: ['written'] },
    { name: 'placed', stages: ['kits', 'placed'] },
    { name: 'drawn', stages: ['region', 'drawing'] },
    { name: 'installed', stages: ['creature', 'project', 'rules settled', 'joined', 'settle', 'populate', 'prepare', 'join',
      'made', 'install', 'company'] },
    { name: 'room read, restored', stages: ['restored', 'room read'] },
    { name: 'room kept', stages: ['saved', 'room kept'] },
    { name: 'module digested', stages: ['module digest'] },
    { name: 'country copied', stages: ['country'] },
    { name: 'composed, the rest', stages: ['world', 'campaign', 'session'] },
  ];
  private static readonly each: Part[] = this.parts.flatMap(p => p.stages.map(s => ({ name: s, stages: [s] })));
  private static readonly wren = { name: 'Wren', calling: 'warrior' };
  private static heap(): number { Bun.gc(true); Bun.gc(true); return heapStats().heapSize / 1048576; }
  private static async read(work: () => Promise<unknown>): Promise<Opening> {
    const before = this.heap(), load = loadavg()[0]!, ledger = await StageLedger.of(work);
    return { stages: ledger.by(this.each), whole: ledger.whole, heap: this.heap() - before, load };
  }
  // What each process does: the rooms opened, one taken up again, a life begun and pressed. Whatever was opened is
  // held until its heap is read.
  static async rooms(directory: string, world: string): Promise<Read> {
    const service = PlayService.files(directory), open = this.open.bind(this, service, world);
    return { fresh: await this.read(() => open('a')), second: await this.read(() => open('b')) };
  }
  private static open(service: PlayService, world: string, sessionId: string): Promise<unknown> {
    return service.call({ operation: 'start_session', input: { sessionId, world, character: this.wren } }, { role: 'dm' });
  }
  static async again(directory: string): Promise<Read> {
    const service = PlayService.files(directory);
    return { again: await this.read(() => service.call({ operation: 'resume_session', input: { sessionId: 'a' } },
      { role: 'dm' })) };
  }
  static async pressed(world: string): Promise<Read> {
    const held: Runner[] = [], pressed = await this.read(async () => {
      const { journey } = await PlayTool.start({ ...PlayTool.parse(['--world', world, '--as', 'human/warrior/Wren',
        '--frame']), countries: new CountryCache() });
      const runner = new Runner(journey.session);
      held.push(runner);
      runner.said();
      const answer = await runner.ask(JSON.stringify({ act: 'wait_hour' }));
      if ('error' in answer) { throw new Error(answer.error); }
    });
    if (!held.length) { throw new Error('Nothing was begun'); }
    return { pressed };
  }
  private static process(...how: string[]): Read {
    const p = spawnSync('bun', [join(import.meta.dir, 'rooms.ts'), '--opening', ...how],
      { encoding: 'utf8', maxBuffer: 1 << 26 });
    const line = p.stdout.split('\n').reverse().find(l => l.startsWith('{'));
    if (!line) { throw new Error(`An opening printed nothing: ${p.stderr.slice(-2000)}`); }
    return JSON.parse(line) as Read;
  }
  static async once([how, ...given]: string[]): Promise<void> {
    PlayRecord.build();
    const read = how === 'rooms' ? await this.rooms(given[0]!, given[1]!) : how === 'again' ? await this.again(given[0]!)
      : await this.pressed(given[0]!);
    console.log(JSON.stringify(read));
  }
  static run(world: string): Read {
    const directory = mkdtempSync(join(tmpdir(), 'kyrie-openings-'));
    try {
      return { ...this.process('rooms', directory, world), ...this.process('again', directory),
        ...this.process('pressed', world) };
    } finally { rmSync(directory, { recursive: true, force: true }); }
  }
}
