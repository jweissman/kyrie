import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { Canon } from '../../src/canon/canon';
import { Ratchets } from '../ratchet-ledger';
import type { RatchetLedger } from '../ratchet-merge';
import { ItemPipeline } from './item-pipeline';
import { Met, type Life } from './met';

// What led lives meet, read every night (OR-11102, DR-395): scripts/census/met.ts over sixteen lives (four countries,
// four callings), a country to a process, and what they came upon held by ratchets (ratchets.json: met.<reading>). A
// reading may stand a tenth short of the one kept: a life's road turns on the least change, and a country's worth of
// lives is few. What the catalogue places and none of them met is named, for whoever adds the next of it.
//   bun scripts/census/met-night.ts [--moves=100] [--from=met.jsonl] [--update]
export class MetNight {
  static readonly seeds = ['s0', 's4', 'talirawe', 'kite'];
  static readonly slack = 0.1;
  static readonly rising = ['foes', 'foes all', 'things', 'things all', 'sites', 'spells known', 'spells cast',
    'spells cast all'];
  static readonly falling = ['walked', 'crossed again', 'unled', 'aimless', 'ran out', 'fell'];
  static median(xs: readonly number[]): number {
    const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
    return s.length % 2 ? s[m]! : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2;
  }
  static all(lives: readonly Life[], of: (l: Life) => readonly string[]): string[] {
    return [...new Set(lives.flatMap(of))].sort();
  }
  static casts(l: Life): string[] { return [...new Set([...l.cast, ...l.fieldCast])]; }
  static share(n: number, l: Life): number { return Math.round((100 * n) / Math.max(1, l.moves)); }
  static middling(lives: readonly Life[], of: (l: Life) => number): number { return this.median(lives.map(of)); }
  private static total(of: Record<string, number>): number { return Object.values(of).reduce((a, b) => a + b, 0); }
  // Kinds a middling life meets, and the kinds any of them did; walking, crossing again, an aim held with nothing
  // leading toward it (unled) and no aim held (aimless) as shares of its acts (%);
  // and the lives that came to a page leading nowhere, or fell, before their moves were done (OR-11106, OR-11107).
  static read(lives: readonly Life[]): Record<string, number> {
    return { foes: this.middling(lives, l => l.foes.length), 'foes all': this.all(lives, l => l.foes).length,
      things: this.middling(lives, l => l.things.length), 'things all': this.all(lives, l => l.things).length,
      sites: this.middling(lives, l => l.sites.length), 'spells known': this.middling(lives, l => l.known.length),
      'spells cast': this.middling(lives, l => this.casts(l).length),
      'spells cast all': this.all(lives, l => this.casts(l)).length,
      walked: this.middling(lives, l => this.share(l.deeds.go ?? 0, l)),
      'crossed again': this.middling(lives, l => this.share(l.back, l)),
      unled: this.middling(lives, l => this.share(this.total(l.unled), l)),
      aimless: this.middling(lives, l => this.share(l.aimless, l)),
      'ran out': lives.filter(l => l.stopped).length, fell: lives.filter(l => l.fell).length };
  }
  static ledger(now: Record<string, number>): RatchetLedger {
    return Object.fromEntries(Object.entries(now).map(([k, value]) =>
      [`met.${k}`, { direction: this.falling.includes(k) ? 'min' as const : 'max' as const, value }]));
  }
  // The readings further from the kept than a tenth, in words.
  static short(now: Record<string, number>, kept: Record<string, number>): string[] {
    const out = this.rising.filter(k => now[k]! < (kept[k] ?? 0) * (1 - this.slack));
    const over = this.falling.filter(k => now[k]! > (kept[k] ?? Infinity) * (1 + this.slack));
    return [...out, ...over].map(k => `${k}: ${now[k]}, kept ${kept[k]}`);
  }
  // What the skills asked for in vain were, by how many places asked; and what led lives back over their own ground,
  // by the reason the page gave, by how many moves.
  static asked(lives: readonly Life[]): [string, number][] { return this.summed(lives.map(l => l.asked)); }
  static crossed(lives: readonly Life[]): [string, number][] { return this.summed(lives.map(l => l.crossed)); }
  static unled(lives: readonly Life[]): [string, number][] { return this.summed(lives.map(l => l.unled)); }
  private static summed(of: readonly Record<string, number>[]): [string, number][] {
    const sum = new Map<string, number>();
    for (const [k, n] of of.flatMap(r => Object.entries(r))) { sum.set(k, (sum.get(k) ?? 0) + n); }
    return [...sum].sort((a, b) => b[1] - a[1]);
  }
  // Placed in the world by the catalogue's own reading, and met by none of these lives.
  static unmet(lives: readonly Life[]): { things: string[]; spells: string[] } {
    const things = new Set(this.all(lives, l => l.things)), spells = new Set(this.all(lives, l => l.known));
    return { things: ItemPipeline.read().filter(r => r.stages.includes('placed') && !things.has(r.id)).map(r => r.id),
      spells: Object.entries(Canon.abilities).filter(([id, a]) => !!a.spell && !spells.has(id)).map(([id]) => id) };
  }
  // A kind counts once per stage across all measured lives. A screen can offer a thing nobody picks up.
  static gear(lives: readonly Life[]): string[] {
    const measured = lives.filter(l => l.carried && l.equipped && l.usedInCombat);
    if (!measured.length) { return []; }
    const packed = this.all(measured, l => l.carried!), worn = this.all(measured, l => l.equipped!);
    const used = this.all(measured, l => l.usedInCombat!);
    return [`In ${measured.length} measured ${measured.length === 1 ? 'life' : 'lives'}, `
      + `companies carried ${packed.length} kinds of gear, equipped ${worn.length} and used ${used.length} in combat (${used.join(', ') || 'none'}).`, ''];
  }
  static table(lives: readonly Life[], now: Record<string, number>, kept: Record<string, number>): string {
    const { things, spells } = this.unmet(lives);
    return [`### What ${lives.length} led lives met`, '', '| Reading | Now | Kept |', '|---|---|---|',
      ...Object.entries(now).map(([k, n]) => `| ${k} | ${n} | ${kept[k] ?? 'none'} |`), '',
      `Led back over their own ground by: ${this.crossed(lives).map(([k, n]) => `${k} ${n}`).join(', ')}.`, '',
      `An aim held and nothing leading toward it: ${this.unled(lives).map(([k, n]) => `${k} ${n}`).join(', ') || 'never'}.`, '',
      ...lives.map(l => `- ${l.life}: ${l.moves} moves, ${this.share(l.back, l)} in a hundred of them back${l.stopped
        ? `, stopped (${l.stopped.slice(0, 60)})` : ''}${l.fell ? ', fell' : ''}`), '',
      `Asked for in vain: ${this.asked(lives).map(([k, n]) => `${k} ${n}`).join(', ') || 'nothing'}.`, '',
      `Foes met: ${this.all(lives, l => l.foes).join(', ')}.`, '',
      ...this.gear(lives),
      `Placed and met by none: ${things.length} things (${things.join(', ')}).`, '',
      `Known to none: ${spells.length} spells.`, ''].join('\n');
  }
  static async walked(moves: string): Promise<string> {
    const runs = this.seeds.map(seed => Bun.spawn(['bun', 'scripts/census/met.ts', `--moves=${moves}`, seed],
      { stdout: 'pipe', stderr: 'inherit' }));
    const said = await Promise.all(runs.map(r => new Response(r.stdout).text()));
    const failed = await Promise.all(runs.map(r => r.exited));
    if (failed.some(code => code)) { throw new Error(`A country's lives were not read: exits ${failed.join(', ')}`); }
    return said.join('');
  }
  static lives(text: string): Life[] {
    return text.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l) as Life);
  }
  static async main(args: string[]): Promise<number> {
    const from = Met.asked(args, 'from');
    const text = from ? readFileSync(from, 'utf8') : await this.walked(Met.asked(args, 'moves') ?? '100');
    if (!from) { writeFileSync('met.jsonl', text); }
    const lives = this.lives(text), now = this.read(lives), kept = Ratchets.group('met'), short = this.short(now, kept);
    const said = this.table(lives, now, kept);
    console.log(said);
    if (process.env.GITHUB_STEP_SUMMARY) { appendFileSync(process.env.GITHUB_STEP_SUMMARY, said); }
    if (args.includes('--update')) { Ratchets.update(this.ledger(now)); return 0; }
    if (short.length) { console.error(`Led lives meet less than they did:\n  ${short.join('\n  ')}`); }
    return short.length ? 1 : 0;
  }
}
if (import.meta.main) { process.exit(await MetNight.main(process.argv.slice(2))); }
