#!/usr/bin/env bun
// How often the painting someone is met in goes against what is said of them (DR-379, OR-10940; cold plays had met "a
// girl of eight" as a grown woman and "an old man with a stick" as a youth). Several worlds are drawn, and every person
// painted in each is read against what their painting was seen to show (data/paintings/seen.json):
//   sex       their pronoun, against the sitter's
//   years     the years their words give them (LikenessWords), against the sitter's
//   standing  hands' work painted as a lord, a saint, a soldier or a player, and the like (standings)
//   tools     another trade's tools in the sitter's hands: a ferryman with a gun and a dog
//   looks     a look their words give them, where the painting shows the contrary (LikenessWords.against)
//   folk      one of another people painted as a human (counted apart: the owner's sheets do not reach every calling)
//   bun scripts/likeness-census.ts [--without] [--list] [seed …]
// --without draws the same worlds with no sitter chosen (the old masters alone, as before DR-379), to compare with.
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { Portraits } from '../src/ui/portraits';
import { Likeness } from '../src/paintings/likeness';
import { Sitters } from '../src/paintings/sitters';
import { LikenessWords, type Said } from '../src/paintings/likeness-words';
import { PaintingConcepts } from '../src/paintings/painting-concepts';
import seen from '../data/paintings/seen.json';

interface Shown { shows: string; sex?: string; age?: string; station?: string }
interface Met extends Said { id: string; sex?: string; folk: string; works: string[]; town?: string }
type Against = 'sex' | 'years' | 'standing' | 'tools' | 'looks' | 'folk';
interface Row { seed: string; met: Met; painting: string; against: Against[] }

export class LikenessCensus {
  static readonly seeds = ['a1', 'thorn', 'kite', 'mere', 'cov11', 'wren'];
  static readonly shown = (seen as unknown as { paintings: Record<string, Shown> }).paintings;
  // The stations that say another life than a work of each family.
  static readonly standings: Record<string, string[]> = Object.fromEntries([
    ...['trade', 'wild', 'water', 'earth', 'mechanisms', 'margins', 'roads', 'healing'].map(f =>
      [f, ['high', 'religious', 'martial', 'player']]),
    ['faith', ['martial', 'player', 'labouring']], ['court', ['labouring', 'player']], ['arms', ['religious', 'player']],
    ['stage', ['religious', 'martial']], ['learning', ['martial', 'player', 'labouring']]]);
  // What a trade is painted holding, and the families it belongs to.
  static readonly tools: [RegExp, string[]][] = [
    [/\b(?:lute|violin|fiddle|pipe|guitar|flute|drum|trumpet|mandolin|palette|easel|theorbo|playing)\b/i, ['stage']],
    [/\b(?:gun|bow, game|game bag|falcon|hawk|spaniel)\b/i, ['wild', 'arms']],
    [/\b(?:armou?r|helmet|spear|foil|sword|halberd|musket)\b/i, ['arms', 'court']],
    [/\b(?:rod and creel|fish|oilskin|ship)\b/i, ['water', 'trade']],
    [/\b(?:crucifix|haloed|skull|hermit|wimple|habit)\b/i, ['faith', 'learning', 'healing']],
    [/\b(?:machine|cigarette|photograph|suit|telephone|computer)\b/i, []]];
  static against(met: Met, painting: string): Against[] {
    const by = this.shown[painting];
    if (!by) { return []; }
    const families = [...new Set(met.works.map(w => PaintingConcepts.of(w).family).filter((f): f is string => !!f))];
    const years = LikenessWords.years(met), out: Against[] = [];
    if (met.sex && by.sex && met.sex !== by.sex) { out.push('sex'); }
    if (this.aged(years, by.age) || (LikenessWords.parent(met) && by.age === 'young')) { out.push('years'); }
    if (families.length && by.station && families.every(f => this.standings[f]?.includes(by.station!))) {
      out.push('standing');
    }
    if (families.length
      && this.tools.some(([held, of]) => held.test(by.shows) && !families.some(f => of.includes(f)))) {
      out.push('tools');
    }
    if (LikenessWords.against(met, by.shows)) { out.push('looks'); }
    if (met.folk !== 'human') { out.push('folk'); }
    return out;
  }
  // Said old and painted not old; said young and painted grown; said a child and painted as none.
  private static aged(said: string | undefined, painted: string | undefined): boolean {
    if (!said || !painted) { return false; }
    return said === 'old' ? painted !== 'old' : said === 'child' ? painted !== 'child'
      : said === 'young' ? painted === 'adult' || painted === 'old' : painted === 'young';
  }
  static async world(seed: string): Promise<Row[]> {
    const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared, { origin: 'wanderer' });
    const c = (await PlaySession.start(w.path, seed, w.source)).campaign, rows: Row[] = [];
    const at = new Map(c.module.initial.flatMap(x => x.kind === 'assert' && x.call.name === 'at'
      ? [[x.call.args[0]!, x.call.args[1]!] as const] : []).reverse());
    const seenOf = new Map<string, string[]>();
    for (const o of c.module.observations ?? []) {
      if (o.about) { seenOf.set(o.about, [...seenOf.get(o.about) ?? [], o.text]); }
    }
    for (const e of c.module.entities) {
      const members = c.readout.inhabitants[e.id], body = members?.length === 1 ? members[0] : undefined;
      const creature = body && c.readout.creatures.find(x => x.id === body);
      if (!creature || e.id === c.playerActor) { continue; }
      const painting = /^paintings\/([\w-]+)\.webp$/.exec(Portraits.of(c, e.id)?.src ?? '')?.[1];
      const [name, ...rest] = e.name.split(', '), role = rest.join(', ');
      const pronoun = c.world.relates('pronouns') ? c.world.one('pronouns', e.id) ?? '' : '';
      const met: Met = { id: e.id, ...name ? { name } : {}, role, seen: seenOf.get(e.id) ?? [], folk: creature.raceId,
        ...pronoun.endsWith('pron_he') ? { sex: 'man' } : pronoun.endsWith('pron_she') ? { sex: 'woman' } : {},
        works: [creature.professionId, creature.backgroundId, Likeness.work({ role, ...name ? { name } : {} })]
          .filter((x): x is string => !!x).map(x => x.replace(/_/g, '-')) };
      const town = /^region__(s\d+)/.exec(at.get(e.id) ?? '')?.[1];
      // A person of a sheet of their own people (paintings/pcs) is of their people, their sex and their calling.
      const sheet = /^paintings\/pcs\//.test(Portraits.of(c, e.id)?.src ?? '');
      if (painting || sheet) {
        rows.push({ seed, met: { ...met, ...town ? { town } : {} }, painting: painting ?? 'pcs',
          against: painting ? this.against(met, painting) : [] });
      }
    }
    return rows;
  }
  static readonly kinds: Against[] = ['sex', 'years', 'standing', 'tools', 'looks'];
  private static line(name: string, of: Row[]): string {
    const n = of.filter(r => r.against.some(a => a !== 'folk')).length, by = of.filter(r => Sitters.is(r.painting));
    return `| ${[name, of.length, by.length, `${n} (${(100 * n / Math.max(1, of.length)).toFixed(1)}%)`,
      ...[...this.kinds, 'folk' as const].map(k => of.filter(r => r.against.includes(k)).length)].join(' | ')} |`;
  }
  static table(rows: Row[]): string {
    return [`| Who | Painted | By a sitter | Against their words | ${
      this.kinds.join(' | ')} | Another people as human |`,
      `|---|${[...this.kinds, 0, 0, 0, 0].map(() => '---:|').join('')}`,
      ...[...new Set(rows.map(r => r.seed))].map(s =>
        this.line(`${s}: its towns`, rows.filter(r => r.seed === s && r.met.town))),
      this.line('**The towns**', rows.filter(r => r.met.town)), this.line('**Everyone**', rows)].join('\n');
  }
  static async main(args: string[]): Promise<void> {
    const seeds = args.filter(a => !a.startsWith('--')), rows: Row[] = [];
    if (args.includes('--without')) { Sitters.folk.clear(); }
    for (const seed of seeds.length ? seeds : this.seeds) { rows.push(...await this.world(seed)); }
    if (args.includes('--list')) {
      for (const r of rows.filter(x => x.against.some(a => a !== 'folk') || args.includes('--all'))) {
        const by = this.shown[r.painting];
        console.log(`${r.seed} ${r.met.id} · ${r.met.name}, ${r.met.role} · ${r.painting}: ${by?.age ?? ''} ${
          by?.station ?? ''} ${by?.shows ?? ''} · ${r.against.join(', ')}`);
      }
    }
    console.log(this.table(rows));
  }
}

if (import.meta.main) { await LikenessCensus.main(process.argv.slice(2)); }
