#!/usr/bin/env bun
// Whether two people can be told apart by their words (the owner, 28 December: "specializing voicings for different
// people", "richer variation of quips and responses"). Everything each person says is gathered by speaker
// (VoiceLines: a Topic's answers, a Person's greetings, a spoken act, a scene script's lines), measured (VoiceFeatures:
// sixteen measures of style and a profile of function words) and summed (VoiceStats):
// (a) blind attribution: half of a speaker's lines given to the nearest of the speakers of their own module, against
//     chance; and, as a control, against as many strangers from other modules (if strangers are told apart and
//     neighbours are not, the voice is the adventure's, not the person's);
// (b) the spread of each measure across speakers against its spread within one (1: no voice in that measure);
// (c) the speakers who stand furthest from the others of their module, and the nearest, with three lines each;
// (d) by Manner: whether speakers of different manners differ in their answers;
// (e) the tables of things said, read without playing (VoiceTables): lines by kind and by cell, the cells of one
//     line, the kinds no manner varies, each occupation's talk, and the answers worded once for everybody.
// Only speakers with at least eight sentences said are kept. It changes nothing and holds no ratchet.
//   bun scripts/census/voices.ts [--json] [--min=8]
import '../../src/boot/preload';
import { VoiceFeatures } from './voice-features';
import { VoiceLines, type Speaker } from './voice-lines';
import { type Attribution, type Halved, type MannerTest, type Spread, VoiceStats } from './voice-stats';
import { VoiceTables, type TablesRead } from './voice-tables';
import { VoicesReport } from './voices-report';

export interface Told { within: Attribution; strangers: Attribution }
export interface Standing { key: string; sentences: number; margin: number; manner?: string; lines: string[] }
export interface VoicesRead {
  speakers: { said: number; kept: number; sentences: number; modules: number; pooled: number; firstHour: number;
    withManner: number };
  attribution: Record<string, Told>; firstHour: Record<string, Told>;
  bands: (Told & { band: string; speakers: number })[];
  spread: Spread[]; distinct: Standing[]; alike: Standing[];
  manners: { speakers: number; by: Record<string, number>; tests: MannerTest[]; guess: Attribution };
  tables: TablesRead;
}

export class Voices {
  static readonly both = 'style and function words';
  static readonly sets: Record<string, number[]> = { [this.both]: VoiceStats.all,
    'style alone': VoiceStats.style, 'function words alone': VoiceStats.words };
  static readonly bands: [string, number, number][] = [['8 to 15 sentences', 8, 15], ['16 to 31', 16, 31],
    ['32 to 63', 32, 63], ['64 and more', 64, Infinity]];

  static told(halved: Halved[], probe?: (h: Halved) => boolean): Record<string, Told> {
    return Object.fromEntries(Object.entries(this.sets).map(([name, dims]) => [name, {
      within: VoiceStats.attribution(halved, dims, false, probe),
      strangers: VoiceStats.attribution(halved, dims, true, probe) }]));
  }

  static standing(halved: Halved[], least = 20): Standing[] {
    const modules = new Map<string, Halved[]>();
    for (const h of halved) { modules.set(h.speaker.module, [...modules.get(h.speaker.module) ?? [], h]); }
    return halved.filter(h => h.speaker.sentences >= least && (modules.get(h.speaker.module) ?? []).length >= 2)
      .map(h => ({ key: h.speaker.key, sentences: h.speaker.sentences, manner: h.speaker.manner,
        margin: VoiceStats.margin(h, modules.get(h.speaker.module) ?? []), lines: this.lines(h.speaker) }))
      .sort((a, b) => b.margin - a.margin);
  }

  // Three of a speaker's lines to read them by: the first three of six words or more.
  static lines(speaker: Speaker): string[] {
    return speaker.lines.map(l => l.sentences.join(' ')).filter(t => t.split(/\s+/).length >= 6).slice(0, 3)
      .map(t => t.length > 170 ? `${t.slice(0, 170)}…` : t);
  }

  static manners(speakers: Speaker[], min: number): VoicesRead['manners'] {
    const rows = speakers.flatMap(s => {
      const answers = s.lines.filter(l => l.answer).flatMap(l => l.sentences);
      return s.manner && answers.length >= min
        ? [{ manner: s.manner, module: s.module, values: VoiceFeatures.of(answers) }] : [];
    });
    const by: Record<string, number> = {};
    for (const r of rows) { by[r.manner] = (by[r.manner] ?? 0) + 1; }
    return { speakers: rows.length, by, tests: VoiceStats.manners(rows), guess: VoiceStats.mannerGuess(rows) };
  }

  static read(min = 8): VoicesRead {
    const said = VoiceLines.speakers(1), kept = said.filter(s => s.sentences >= min);
    const halved = VoiceStats.halved(kept), modules = new Map<string, number>();
    for (const s of kept) { modules.set(s.module, (modules.get(s.module) ?? 0) + 1); }
    const standing = this.standing(halved);
    return {
      speakers: { said: said.length, kept: kept.length, sentences: kept.reduce((n, s) => n + s.sentences, 0),
        modules: modules.size, pooled: kept.filter(s => (modules.get(s.module) ?? 0) >= 2).length,
        firstHour: kept.filter(s => s.firstHour).length, withManner: kept.filter(s => s.manner).length },
      attribution: this.told(halved), firstHour: this.told(halved, h => h.speaker.firstHour),
      bands: this.bands.map(([band, from, to]) => ({ band,
        speakers: kept.filter(s => s.sentences >= from && s.sentences <= to).length,
        ...this.told(halved, h => h.speaker.sentences >= from && h.speaker.sentences <= to)[this.both]! })),
      spread: VoiceStats.spread(halved), distinct: standing.slice(0, 10), alike: standing.slice(-10).reverse(),
      manners: this.manners(kept, min), tables: VoiceTables.read() };
  }

  static main(args: string[]): number {
    const min = Number(args.find(a => a.startsWith('--min='))?.slice(6) ?? 8), read = this.read(min);
    console.log(args.includes('--json') ? JSON.stringify(read, null, 2) : VoicesReport.text(read));
    return 0;
  }
}
if (import.meta.main) { process.exit(Voices.main(process.argv.slice(2))); }
