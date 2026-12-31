import { dirname } from 'node:path';
import { AsWritten, type Written } from './as-written';
import { StandingWords, type Finding } from '../standing-words';

// The census printed: what is held, by file and shape; --rest, the count of every other work under data/; --world,
// a world as it is drawn, its findings said once for each template that made them (its places' ids taken out).
export class StandingReport {
  private static value(args: string[], name: string): string | undefined {
    return args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
  }
  static async main(args: string[]): Promise<number> {
    const world = this.value(args, '--world'), paths = args.filter((a, i) => !a.startsWith('--') && !/^--(?:world|opening)$/.test(args[i - 1] ?? ''));
    if (world) { this.print(await this.drawn(world, this.value(args, '--opening')), true); return 0; }
    const written = paths.length ? paths.flatMap(p => p.endsWith('.kyrt') ? AsWritten.template(p) : [AsWritten.folder(p)])
      : args.includes('--rest') ? this.rest() : StandingWords.held();
    const found = StandingWords.census(written);
    this.print(found, args.includes('--list'));
    const unread = new Set(written.flatMap(w => w.unread.map(u => `${w.file}: ${u}`)));
    console.log(`${found.size} works read; ${unread.size} declarations not read alone`);
    if (args.includes('--unread')) { for (const u of unread) { console.log(`  ${u}`); } }
    if (args.includes('--write') && !paths.length && !args.includes('--rest')) { StandingWords.write(StandingWords.counts(found)); }
    return 0;
  }
  private static print(found: Map<string, Finding[]>, list: boolean): void {
    for (const [file, fs] of found) {
      if (!fs.length) { continue; }
      console.log(`${file}: ${JSON.stringify(StandingWords.counts(new Map([[file, fs]])))}`);
      if (list) { for (const f of fs) { console.log(`  ${f.shape} ${f.id}${f.who ? ` (${f.who})` : ''}: ${f.text}\n      by ${f.by.join(', ') || '-'}`); } }
    }
    console.log(`standing words: ${JSON.stringify(StandingWords.counts(found))}`);
  }
  // Every other folder of data/ that holds Kyr or a scene script, each one work.
  private static rest(): Written[] {
    const dirs = new Set(AsWritten.files('data', /\.(?:kyr|scene|persona)$/).filter(f => !/^data\/(?:openings|generation|rules)\//.test(f)
      && !f.split('/').includes('specs')).map(f => dirname(f)));
    return [...dirs].flatMap(d => {
      try { return [AsWritten.folder(d)]; } catch (error) { console.log(`${d}: not read (${(error as Error).message.slice(0, 120)})`); return []; }
    });
  }
  private static async drawn(seed: string, opening?: string): Promise<Map<string, Finding[]>> {
    await import('../../../src/boot/preload');
    const { PlayTool } = await import('../../../src/cli/play-tool');
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Aled',
      ...opening ? ['--opening', opening] : [], '--whole']));
    const out = new Map<string, Finding[]>(), seen = new Set<string>();
    for (const f of StandingWords.of({ module: journey.campaign.module })) {
      const key = `${f.shape}|${f.id.replace(/\d+/g, '#')}`, of = f.id.includes('__') ? f.id.split('__')[0]! : '-';
      if (!seen.has(key)) { seen.add(key); out.set(of, [...out.get(of) ?? [], f]); }
    }
    return out;
  }
}
