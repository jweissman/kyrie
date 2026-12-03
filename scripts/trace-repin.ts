// A kept trace re-pinned: its step checksums written again, after a change that alters what every world is
// underneath (a new shared rule, a new fact kept) while play comes to the same place, watch and words. Its commands
// are played again without their checksums, each step's taken as it comes, and the trace's own record of where it
// came to is checked and said, so a change in where play goes is seen, not written over.
//   bun scripts/trace-repin.ts <trace>
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { KeptRecord } from '../src/session/kept-record';
import { Traces, type Kept } from '../src/cli/traces';

class TraceRepin {
  static async run(name: string) {
    const kept = JSON.parse(await readFile(join(Traces.dir, `${name}.json`), 'utf8')) as Kept;
    const file = join(Traces.dir, kept.transcript ?? `${name}.transcript.json`);
    const t = KeptRecord.read(await readFile(file, 'utf8'));
    const s = await Traces.begun(t);
    await s.replay(t.steps.map(({ digest: _digest, ...step }) => step));
    const steps = t.steps.map((step, i) => ({ ...step, digest: s.transcript.steps[i]!.digest }));
    await writeFile(file, `${JSON.stringify({ ...t, steps }, null, 1)}\n`);
    const came = await Traces.transcript(file);
    const same = came.at === kept.at && came.watch === kept.watch && came.told === kept.told;
    console.log(same ? 're-pinned; it comes where it came' : `rewrote digests, but it comes elsewhere now: ${
      JSON.stringify(came)}`);
  }
}
const trace = process.argv[2];
if (!trace) { console.error('Usage: bun scripts/trace-repin.ts <trace> (a name under test/fixtures/traces)'); process.exit(2); }
await TraceRepin.run(trace);
