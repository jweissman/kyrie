// The reference life's two expeditions measured (test/support/two-expeditions.ts): every act by trip and kind, the
// routine presses of each descent, and each trust breach at any turn. SCENES=<dir> keeps the checkpoints the
// expedition's contact sheets are made from (scripts/expedition-sheets.ts).
//   bun scripts/two-expeditions.ts [hand|bless|main] [--steps]
import '../src/boot/preload';
import { TwoExpeditions, type Choice } from '../test/support/two-expeditions';

export class TwoExpeditionsReport {
  static async main(args: string[]): Promise<number> {
    const choice = (args.find(a => !a.startsWith('--')) ?? 'hand') as Choice;
    const w = await TwoExpeditions.start({ follow: true, census: true, ...process.env.SCENES
      ? { scenes: process.env.SCENES } : {} });
    await w.first(); await w.back(choice);
    if (choice === 'main') { await w.next(); } else { await w.second(choice); }
    if (args.includes('--steps')) {
      for (const x of w.steps) {
        console.log([x.trip, x.kind, x.label, `wrote ${x.wrote}`, `${x.minutes}m`, `gold ${x.gold.join(' / ')}`,
          x.told.join(' ').slice(0, 160)].join('\t'));
      }
    }
    for (const trip of [...new Set(w.steps.map(x => x.trip))]) {
      const of = w.steps.filter(x => x.trip === trip), kinds: Record<string, number> = {};
      for (const x of of) { kinds[x.kind] = (kinds[x.kind] ?? 0) + 1; }
      console.log(`${trip}: ${of.length} presses, ${w.count(trip)} routine, ${JSON.stringify(kinds)}`);
    }
    console.log(`breaches: ${w.breaches.length}`);
    for (const b of w.breaches) { console.log(`  ${b}`); }
    return 0;
  }
}
if (import.meta.main) { process.exit(await TwoExpeditionsReport.main(process.argv.slice(2))); }
