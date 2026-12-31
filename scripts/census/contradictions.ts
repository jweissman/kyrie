// The world's contradictions over walked lives (trust; Contradictions): lives begun on the reference seeds and played
// by the game's own tempers, every step's world read for facts that cannot all be so, each met once and counted by
// its family. What the census finds is a defect of the world, told faithfully or not.
//   scripts/machine/heavy.sh bun scripts/census/contradictions.ts [--steps 60] [--seeds s0,kite]
//     [--policies gold,wander] [--opening oubliette]
import '../../src/boot/preload';
import { AutoplayRun, type RunSpec } from '../../src/autoplay/run';
import type { PolicyName } from '../../src/autoplay/player';

export class ContradictionCensus {
  static readonly seeds = ['s0', 'kite', 'tazegoze', 'fresh1'];
  static readonly policies: PolicyName[] = ['gold', 'mixed'];
  private static value(argv: string[], name: string, fallback: string): string {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1]! : fallback;
  }
  static async main(argv: string[]): Promise<number> {
    const steps = Number(this.value(argv, '--steps', '60'));
    const seeds = this.value(argv, '--seeds', this.seeds.join(',')).split(',');
    const policies = this.value(argv, '--policies', this.policies.join(',')).split(',') as PolicyName[];
    const opening = this.value(argv, '--opening', '');
    const counts: Record<string, number> = {};
    for (const seed of seeds) {
      for (const policy of policies) {
        const spec: RunSpec = { seed, origin: 'wanderer', policy, steps, contradictions: true, ...opening ? { opening } : {},
          protagonist: { name: 'Wenna', raceId: 'human', classId: 'warrior' } };
        const r = await AutoplayRun.run(spec).catch((error: unknown) => {
          console.log(`${seed} ${policy}: ${(error as Error).message}`);
        });
        if (!r) { continue; }
        for (const x of r.contradictions ?? []) {
          counts[x.kind] = (counts[x.kind] ?? 0) + 1;
          console.log(`${seed} ${policy} step ${x.step} ${x.kind}: ${x.message}`);
        }
        console.log(`${seed} ${policy}: ${r.metrics.steps} steps, ${r.contradictions?.length ?? 0} contradictions`
          + `${r.failure ? ` (stopped: ${r.failure.kind} ${r.failure.message})` : ''}`);
      }
    }
    console.log(`contradictions: ${JSON.stringify(counts)}`);
    return 0;
  }
}
if (import.meta.main) { process.exitCode = await ContradictionCensus.main(process.argv.slice(2)); }
