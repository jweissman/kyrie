// The second descent tried over many seeds (the combat builder's OR-4291: on s0 the reference loop's second trip met
// the newcomers in the back-stone, and two warriors were wiped 29% of the time): the reference life played once to
// the eve of its second trip (its first descent, the return met, the preparation taken, a night at the shrine), then
// the second trip played again under each seed (TwoExpeditions.fork): down by the way chalked on the board, whatever
// has come in fought where it bars the way (gone by, by the blessed), the delver got up and brought out. Said: how
// often the company came home (out of the deep and into the town), how often it was wiped, and what it met.
//   bun scripts/second-descent-trials.ts [none|hand|bless] [trials]
import '../src/boot/preload';
import { TwoExpeditions } from '../test/support/two-expeditions';

export class SecondDescentTrials {
  static async main(args: string[]): Promise<number> {
    const kit = (args[0] ?? 'hand') as 'none' | 'hand' | 'bless', n = Number(args[1] ?? 20);
    const w = await TwoExpeditions.start({});
    await w.first(); await w.back(kit === 'none' ? 'main' : kit); await w.night();
    const met = new Map<string, number>();
    let home = 0, wiped = 0, stuck = 0;
    for (let i = 0; i < n; i++) {
      const t = w.fork(`trial${i}`);
      try {
        await t.second(kit === 'none' ? 'hand' : kit);
        if (t.wiped()) { wiped++; } else { home++; }
      } catch (e) {
        // Out of the deep and back in the town, the trip is over, whatever the walk asked after.
        if (t.wiped()) { wiped++; } else if (t.trip === 'town3') { home++; } else {
          stuck++; console.error(`trial${i}: ${String(e).slice(0, 300)}`);
        }
      }
      for (const x of t.steps.filter(s => s.kind === 'fight')) { met.set(x.label, (met.get(x.label) ?? 0) + 1); }
    }
    console.log(`${kit}: ${n} trials, home ${home}, wiped ${wiped}, stuck ${stuck}`);
    for (const [k, v] of met) { console.log(`  fought ${v}: ${k}`); }
    return 0;
  }
}
if (import.meta.main) { process.exit(await SecondDescentTrials.main(process.argv.slice(2))); }
