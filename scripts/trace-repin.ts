// A kept trace re-pinned: its step checksums written again, after a change that alters what every world is
// underneath (a new shared rule, a new fact kept) while play comes to the same place, watch and words. Its commands
// are played again without their checksums, each step's taken as it comes, and the trace's own record of where it
// came to is checked and said (Traces.verdict), so a change in where play goes is seen, not written over: then
// nothing is written and it exits 1. The checksums written are played again as the trace's spec plays them
// (Traces.transcript) before it says so. The landing gate runs it on a trace both sides of a rebase re-pinned
// (scripts/landing/traces-repin.sh, OR-9561), and stops only where play goes elsewhere.
//   bun scripts/trace-repin.ts <trace>
import '../src/boot/preload';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { KeptRecord } from '../src/session/kept-record';
import { Traces, type Kept } from '../src/cli/traces';

class TraceRepin {
  static async run(name: string): Promise<boolean> {
    const kept = JSON.parse(await readFile(join(Traces.dir, `${name}.json`), 'utf8')) as Kept;
    const file = join(Traces.dir, kept.transcript ?? `${name}.transcript.json`), was = await readFile(file, 'utf8');
    const t = KeptRecord.read(was), s = await Traces.begun(t);
    await s.replay(t.steps.map(({ digest: _digest, ...step }) => step));
    let { same, said } = Traces.verdict(kept, Traces.came(s));
    if (same) {
      const steps = t.steps.map((step, i) => ({ ...step, digest: s.transcript.steps[i]!.digest }));
      await writeFile(file, `${JSON.stringify({ ...t, steps }, null, 1)}\n`);
      ({ same, said } = Traces.verdict(kept, await Traces.transcript(file)));
      if (!same) { await writeFile(file, was); }
    }
    console.log(`${name}: ${said}`);
    return same;
  }
}
const trace = process.argv[2];
if (!trace) { console.error('Usage: bun scripts/trace-repin.ts <trace> (a name under test/fixtures/traces)'); process.exit(2); }
process.exit(await TraceRepin.run(trace) ? 0 : 1);
