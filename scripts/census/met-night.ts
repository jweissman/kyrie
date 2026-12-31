import '../../src/boot/preload';
import { readFileSync, writeFileSync } from 'node:fs';
import { Canon } from '../../src/canon/canon';
import { Ratchets } from '../ratchet-ledger';
import type { RatchetLedger } from '../ratchet-merge';
import type { Crossed } from '../../test/support/crossings';
import { ItemPipeline } from './item-pipeline';
import { Met, type Life } from './met';
import type { Lack } from './page-lacks';
import { Shortfall } from './shortfall';
import { SituationsMet, stages, type Stage } from './situations-met';

// What led lives meet, read every night (OR-11102, DR-395): scripts/census/met.ts over sixteen lives (four countries,
// four callings), a life to a process, and what they came upon held by ratchets (ratchets.json: met.<reading>). A
// reading may stand a tenth short of the one kept: a life's road turns on the least change, and a country's worth of
// lives is few. What the catalogue places and none of them met is named, for whoever adds the next of it.
//   bun scripts/census/met-night.ts [--moves=100] [--from=met.jsonl] [--update]
export class MetNight {
  static readonly seeds = ['s0', 's4', 'talirawe', 'kite'];
  static readonly slack = 0.1;
  static readonly rising = ['foes', 'foes all', 'things', 'things all', 'towns and sites', 'spells known', 'spells cast',
    'spells cast all', 'situations', 'stories', 'stories all'];
  static readonly falling = ['walked', 'ground lost', 'unled', 'aimless', 'ran out', 'fell'];
  // How the company came back to a place, in words.
  static readonly kinds: Record<Crossed, string> = { got: 'with something got or an aim taken up', changed: 'the place changed',
    rest: 'for a bed or a cure', way: 'by a new way', empty: 'ground lost' };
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
  // ground lost: of the moves back, those with nothing got, nothing changed there, no rest wanted and no new way
  // (Crossings, OR-11283; 'crossed again', every move back, is said beside it till 26 January, and holds nothing);
  // the lives that came to a page leading nowhere, or fell, before their moves were done (OR-11106, OR-11107);
  // and of all their pages, those that lack a way never taken, or work for a company whose aim is beyond it
  // (PageLacks), said and holding nothing.
  // situations: of the library's (data/situations), those the middle life did an act of, by whichever row it took;
  // stories, those that are no favour and no pastime (SituationsMet, OR-13850).
  // towns and sites: by the map (Met.site), of the middle life, its floor 3 from the first night it was read so. The
  // lives of 25 to 29 December had 4, 4, 4, 3 and 3 of them. The fall is the country's: the wood lay on the way down of
  // twelve lives, and of six since the way is by the village's own church; and the owner asked for a first country
  // with "the First Town and the Big Dungeon and not much else around at all" (DR-037, DR-510). The count it replaces
  // said 14.5, 16, 17, 7.5 and 2 of the same lives, each room of a story's own a site, and was kept at 4.5.
  // deepest floor: the furthest down any dungeon the life came, of the middle life and of the one that came furthest
  // (OR-13727). In a hundred moves it and the towns and sites pull against each other: a life that stayed below and
  // went deeper met fewer sites, and the night had said no more of it than that. It is said and holds nothing till a
  // few nights have read it.
  static read(lives: readonly Life[]): Record<string, number> {
    return { foes: this.middling(lives, l => l.foes.length), 'foes all': this.all(lives, l => l.foes).length,
      things: this.middling(lives, l => l.things.length), 'things all': this.all(lives, l => l.things).length,
      'towns and sites': this.middling(lives, l => l.sites.length),
      'deepest floor': this.middling(lives, l => this.deepest(l)),
      'deepest floor of any': Math.max(0, ...lives.map(l => this.deepest(l))),
      'spells known': this.middling(lives, l => l.known.length),
      'spells cast': this.middling(lives, l => this.casts(l).length),
      'spells cast all': this.all(lives, l => this.casts(l)).length,
      situations: this.middling(lives, l => SituationsMet.done(l.situations).length),
      stories: this.middling(lives, l => SituationsMet.stories(l.situations).length),
      'stories all': this.all(lives, l => SituationsMet.stories(l.situations)).length,
      walked: this.middling(lives, l => this.share(l.walked ?? 0, l)),
      'crossed again': this.middling(lives, l => this.share(l.back, l)),
      'ground lost': this.middling(lives, l => this.share(l.came?.empty ?? 0, l)),
      unled: this.middling(lives, l => this.share(this.total(l.unled), l)),
      aimless: this.middling(lives, l => this.share(l.aimless, l)),
      'ran out': lives.filter(l => l.stopped).length, fell: lives.filter(l => l.fell).length,
      'ways unshown': this.lacking(lives, 'unshown'), 'no work shown': this.lacking(lives, 'workless') };
  }
  static deepest(l: Pick<Life, 'floors'>): number { return Math.max(0, ...Object.keys(l.floors ?? {}).map(Number)); }
  private static down(l: Life): string {
    const floors = Object.entries(l.floors ?? {}).map(([n, move]) => `${n} at move ${move}`);
    return floors.length ? `, on floor ${floors.join(', ')}` : '';
  }
  private static lacking(lives: readonly Life[], what: Lack): number {
    return lives.flatMap(l => l.lacks ?? []).filter(l => l.startsWith(what)).length;
  }
  static ledger(now: Record<string, number>): RatchetLedger {
    const held = Object.entries(now).filter(([k]) => [...this.rising, ...this.falling].includes(k));
    return Object.fromEntries(held.map(([k, value]) => [`met.${k}`,
      { direction: this.falling.includes(k) ? 'min' as const : 'max' as const, value }]));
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
  static came(lives: readonly Life[]): [string, number][] { return this.summed(lives.map(l => l.came ?? {})); }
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
  // How many stories the middle life came so far with.
  static reached(lives: readonly Life[], stage: Stage): number {
    return this.middling(lives, l => Object.entries(l.situations ?? {})
      .filter(([id, at]) => !SituationsMet.favours.has(id) && at[stage] !== undefined).length);
  }
  // Each story that is no favour, by how far any life came with it, and how many came so far.
  static stories(lives: readonly Life[]): string[] {
    const by = this.all(lives, l => Object.keys(l.situations ?? {})).filter(id => !SituationsMet.favours.has(id));
    return by.map(id => `${id}: ${stages.flatMap(stage => {
      const n = lives.filter(l => l.situations?.[id]?.[stage] !== undefined).length;
      return n ? [`${stage} ${n}`] : [];
    }).join(', ')}`);
  }
  static table(lives: readonly Life[], now: Record<string, number>, kept: Record<string, number>): string {
    const { things, spells } = this.unmet(lives);
    return [`### What ${lives.length} led lives met`, '', '| Reading | Now | Kept |', '|---|---|---|',
      ...Object.entries(now).map(([k, n]) => `| ${k} | ${n} | ${kept[k] ?? 'none'} |`), '',
      `Led back over their own ground by: ${this.crossed(lives).map(([k, n]) => `${k} ${n}`).join(', ')}.`, '',
      `Come back to it: ${this.came(lives).map(([k, n]) => `${this.kinds[k as Crossed]} ${n}`).join(', ') || 'never'}.`, '',
      `Pages that lack something: ${lives.flatMap(l => (l.lacks ?? []).map(x => `${l.life} ${x}`)).join(', ') || 'none'}.`, '',
      `An aim held and nothing leading toward it: ${this.unled(lives).map(([k, n]) => `${k} ${n}`).join(', ') || 'never'}.`, '',
      ...lives.map(l => `- ${l.life}: ${l.moves} moves, ${this.share(l.back, l)} in a hundred of them back, ${l.came?.empty ?? 0} for nothing${this.down(l)}${l.stopped
        ? `, stopped (${l.stopped.slice(0, 60)})` : ''}${l.fell ? ', fell' : ''}`), '',
      `Asked for in vain: ${this.asked(lives).map(([k, n]) => `${k} ${n}`).join(', ') || 'nothing'}.`, '',
      `Foes met: ${this.all(lives, l => l.foes).join(', ')}.`, '',
      `Stories, by how many lives each was in the world of, near to, said to, shown to, led to and acted in by: ${
        this.stories(lives).join('; ') || 'none'}.`, '',
      ...this.gear(lives),
      `Placed and met by none: ${things.length} things (${things.join(', ')}).`, '',
      `Known to none: ${spells.length} spells.`, ''].join('\n');
  }
  // Every life of the sixteen by a census (script), its lines in the lives' order: a process to a life, four at a time.
  // A country's four in one process held what each had drawn till the last was done, some 4 GB by the second of them,
  // and four such at once came to more than a runner has: twice on 30 December the lane of what is undertaken was shut
  // down with nothing said of any life (OR-13695).
  static readonly together = 4;
  static async walked(script: string, moves: string, seeds: readonly string[] = this.seeds): Promise<string> {
    const lives = seeds.flatMap(seed => Met.callings.map(calling => `${seed} ${calling}`));
    const left = [...lives], said = new Map<string, string>();
    // Those begun beside one that fails are waited out, and none is left running behind it.
    const four = Array.from({ length: this.together }, () => this.each(script, moves, { left, said }));
    const read = await Promise.allSettled(four);
    for (const r of read) { if (r.status === 'rejected') { throw r.reason; } }
    return lives.map(life => said.get(life)!).join('');
  }
  // The next life left, till none is.
  private static async each(script: string, moves: string, at: { left: string[]; said: Map<string, string> }) {
    for (let life = at.left.shift(); life; life = at.left.shift()) {
      const [seed, calling] = life.split(' ') as [string, string];
      const run = Bun.spawn(['bun', script, `--moves=${moves}`, `--callings=${calling}`, seed],
        { stdout: 'pipe', stderr: 'inherit' });
      const said = await new Response(run.stdout).text(), code = await run.exited;
      if (code || !said.trim()) {
        at.left.length = 0; // No more are begun: the reading is over with the first that fails.
        throw new Error(`${life}'s life was not read: exit ${code}`);
      }
      at.said.set(life, said);
    }
  }
  static lives(text: string): Life[] {
    return text.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l) as Life);
  }
  // Lives of more moves than a night's (--moves=250, and --seeds=s0,s4 for some of the countries) are read and held to
  // nothing: what is kept is of a hundred moves.
  static async main(args: string[]): Promise<number> {
    const [from, moves, seeds] = ['from', 'moves', 'seeds'].map(of => Met.asked(args, of));
    const text = from ? readFileSync(from, 'utf8')
      : await this.walked('scripts/census/met.ts', moves ?? '100', seeds?.split(','));
    if (!from) { writeFileSync('met.jsonl', text); }
    const lives = this.lives(text), now = this.read(lives), kept = Ratchets.group('met'), short = this.short(now, kept);
    const said = this.table(lives, now, moves || seeds ? {} : kept);
    if (moves || seeds) { return Shortfall.told(said, '', []); }
    if (args.includes('--update')) { Ratchets.update(this.ledger(now)); return Shortfall.told(said, '', []); }
    return Shortfall.told(said, 'Led lives meet less than they did', short);
  }
}
if (import.meta.main) { process.exit(await MetNight.main(process.argv.slice(2))); }
