// The sound census told (scripts/sound/sound-census.ts): the game's readings beside the reference prose's, the
// worklists by fault, and any other books read the same way (--against).
import { HeardProse, type Heard } from './heard';
import { Measures, type Measure } from './measures';
import { SoundCensus, type Fault } from './sound-census';

export class SoundReport {
  private static readonly said: Record<Measure | 'breath', string> = {
    dense: 'beats to the syllable', clash: 'beats that fall one on the next', heavy: 'beats shut by two consonants',
    hard: 'consonants stopped without voice', hiss: 'hissing consonants', short: 'beats on a short vowel',
    dull: 'consonants that do not sound', shut: 'beats on a shut syllable', breath: 'syllables to the sentence' };
  static flag(args: string[], name: string): string | undefined {
    return args.find(a => a.startsWith(`--${name}=`))?.split('=')[1];
  }
  static run(args: string[]): void {
    const books = args.includes('--against') ? args.slice(args.indexOf('--against') + 1).filter(a => !a.startsWith('--'))
      : [];
    const heard = HeardProse.corpus(!args.includes('--all')), top = Number(this.flag(args, 'top') ?? 30);
    if (books.length) { this.against(heard, books); return; }
    if (args.includes('--json')) { console.log(JSON.stringify(this.json(heard), null, 1)); return; }
    const show = this.flag(args, 'show') as Fault | undefined;
    if (show) { this.worklist(heard, show, top); return; }
    this.table(heard);
  }
  private static parts(heard: Heard[]): [string, Heard[]][] {
    return [['told', heard.filter(h => h.kind === 'told')], ['said', heard.filter(h => h.kind === 'said')]];
  }
  private static json(heard: Heard[]) {
    return Object.fromEntries(this.parts(heard).map(([k, v]) => [k, { sentences: v.length,
      readings: SoundCensus.readings(v), rates: SoundCensus.rates(v) }]));
  }
  private static figure(v: number): string { return v.toFixed(v >= 10 ? 1 : 3).padStart(8); }
  private static table(heard: Heard[]): void {
    const ref = SoundCensus.reference, parts = this.parts(heard);
    console.log(`${heard.length} sentences: ${parts.map(([k, v]) => `${v.length} ${k}`).join(', ')}\n`);
    console.log(`${''.padEnd(34)}${'told'.padStart(8)}${'said'.padStart(8)}${'books'.padStart(8)}`);
    for (const m of [...Measures.names, 'breath' as const]) {
      const read = parts.map(([, v]) => this.figure(SoundCensus.readings(v)[m])).join('');
      console.log(`${this.said[m].padEnd(34)}${read}${this.figure(ref[m])}`);
    }
    console.log('\nin a hundred sentences');
    for (const f of ['leaden', 'jingles', 'staccato'] as const) {
      const read = parts.map(([, v]) => this.figure(SoundCensus.rates(v)[f])).join('');
      console.log(`${f.padEnd(34)}${read}${this.figure(ref[f])}   (the most in any one book ${ref.most[f]})`);
    }
    const s = SoundCensus.of(heard);
    console.log(`\nheld: ${s.leaden.length} leaden, ${s.jingles.length} jingles, ${s.staccato.length} staccato`);
  }
  // The longest of the leaden first, by the beats it has past one in two; the shortest of the jingles.
  private static worst(fault: Fault, h: Heard): number {
    return fault === 'leaden' ? h.sounded.beats - h.sounded.syllables / 2 + h.sounded.clashes : -h.sounded.syllables;
  }
  private static at(h: Heard): string { return `${h.file}:${h.line}`; }
  private static worklist(heard: Heard[], fault: Fault, top: number): void {
    const s = SoundCensus.of(heard);
    if (fault === 'staccato') {
      s.staccato.sort((a, b) => b.length - a.length).slice(0, top)
        .forEach(run => { console.log(`${this.at(run[0]!)}  ${run.map(h => h.sentence).join(' ')}`); });
      return;
    }
    [...s[fault]].sort((a, b) => this.worst(fault, b) - this.worst(fault, a)).slice(0, top).forEach(h => {
      const why = fault === 'leaden' ? `${h.sounded.beats} beats in ${h.sounded.syllables}`
        : h.sounded.chimes.map(c => c.join('/')).join(', ');
      console.log(`${this.at(h)}  [${why}]  ${h.sentence}`);
    });
  }
  private static values(heard: Heard[], m: Measure): number[] {
    return heard.filter(h => Measures.fit(h.sounded)).map(h => Measures.value(m, h.sounded));
  }
  // Other prose read the same way, book by book: its readings, and how far the game's sentences stand from its own on
  // each measure (a half: no further than its own from each other).
  private static against(heard: Heard[], books: string[]): void {
    const read = books.map(b => [b, HeardProse.book(b)] as const), all = read.flatMap(([, v]) => v);
    const apart = Object.fromEntries(this.parts(heard).map(([k, v]) => [k, Object.fromEntries(Measures.names.map(m =>
      [m, Measures.apart(this.values(v, m), this.values(all, m))]))]));
    console.log(JSON.stringify({ sentences: all.length, readings: SoundCensus.readings(all),
      rates: SoundCensus.rates(all), books: Object.fromEntries(read.map(([b, v]) => [b, SoundCensus.rates(v)])),
      apart }, null, 1));
  }
}
