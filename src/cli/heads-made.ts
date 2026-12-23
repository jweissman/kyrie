import { join } from 'node:path';
import { HeadsFile } from '../campaign/heads-file';

// The adventures' heads made for a tree, if they are not (scripts/heads-build.ts), asked by whatever has a world drawn
// by the page's own engine or takes its start's time: the engine's build (SiteBuild), the worlds made ahead for the
// site (scripts/site-snapshots.ts) and the experience gate (scripts/quality). Drawn with none made, the first world
// makes them itself, some seventeen seconds inside its start; and the gate's first night with heads, whose job had
// made none, stopped there (OR-9541). In a process of its own, which keeps nothing of what it read in this one.
export class HeadsMade {
  static async sure(root = process.cwd()): Promise<void> {
    if (new HeadsFile(root).read()) { return; }
    // Its lines among the errors: what asks may be read by its own output.
    const run = Bun.spawn(['bun', join(root, 'scripts/heads-build.ts')], { cwd: root, stdout: Bun.stderr, stderr: 'inherit' });
    if (await run.exited) { throw new Error('The adventures\' heads were not made (bun scripts/heads-build.ts)'); }
  }
}
