#!/usr/bin/env bun
import '../../src/boot/preload';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';

// Every frame of the golden walk, as the runner told it and the question its host asked of it, written out turn by
// turn and hashed: a change meant to cost less and show the same gives the same digest before and after.
//   bun scripts/performance/walk-digest.ts [out.jsonl]
class WalkDigest {
  static async frames(): Promise<string[]> {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session), out: string[] = [];
    out.push(JSON.stringify({ said: r.said(), question: journey.session.told?.question }, WalkDigest.plain));
    for (const line of GoldenWalk.lines()) {
      const said = await AsMeant.ask(r, line);
      out.push(JSON.stringify({ line, said, question: journey.session.told?.question }, WalkDigest.plain));
    }
    return out;
  }
  private static plain(this: void, _k: string, x: unknown): unknown {
    return x instanceof Map || x instanceof Set ? [...x] : x;
  }
  static async main(file?: string): Promise<number> {
    const out = await this.frames();
    if (file) { writeFileSync(file, `${out.join('\n')}\n`); }
    console.log(`${out.length} frames ${createHash('sha256').update(out.join('\n')).digest('hex')}`);
    return 0;
  }
}

if (import.meta.main) { process.exit(await WalkDigest.main(process.argv[2])); }
