// The sentences of the first village's templates, each with whether it claims anything and what holds it (OR-13583;
// scripts/census/said-held.ts prints it): a template's Kyr, a table's rows by the Kyr that says them, and a scene
// script's own blocks.
import { readFileSync } from 'node:fs';
import { type Channel, type Carried, type Part, ProseChannels } from './prose-channels';
import { type About, type Claim, Claims } from './claims';
import { ClaimGround, type Ground, type Stated } from './claim-ground';

export interface Judged { file: string; line: number; channel: Channel; text: string; claim?: Claim; ground?: Ground;
  about?: About }
interface Said { rows: string[]; at: number }
type Holes = Map<string, Said[]>;
interface Table { file: string; text: string; holes: Holes; out: Judged[] }
export class ClaimsRead {
  // What a life's old acquaintance did (OldTies): of a background, those words alone, said to whoever has come. They
  // are held where they are the words of an act that the record keeps, with who did it and whom it was done to.
  static readonly ties = 'data/catalog/backgrounds.json';
  private static readonly kept = 'data/career/first-aims.kyrt';
  private static acted(): Ground {
    const kyr = readFileSync(this.kept, 'utf8');
    return ['doneBy(old_act, keeper)', 'doneTo(old_act, party)'].every(x => kyr.includes(`Assert ${x}`)) ? 'held' : 'bare';
  }
  static judged(files: readonly string[]): Judged[] {
    const holes = this.holes(files.filter(f => f.endsWith('.kyrt')));
    return files.flatMap(f => f.endsWith('.kyrt') ? this.template(f, holes) : f.endsWith('.json') ? this.table(f, holes)
      : this.scene(f));
  }
  private static judge(at: Omit<Carried, 'words' | 'keyword'>, ground: (deed: boolean) => Ground): Judged {
    const { file, line, channel, text } = at, claim = Claims.of(channel, text);
    return { file, line, channel, text, claim, ...claim && claim !== 'told'
      ? { ground: ground(claim === 'did'), about: Claims.about(channel, text) } : {} };
  }
  // Where each hole that is a sentence is said: {!met} by the row `says {!met}`, with what that is said under. A word
  // used for many things says nothing of any one of them: past a few places, a table's own row is all there is.
  private static readonly few = 6;
  private static holes(files: readonly string[]): Holes {
    const out: Holes = new Map();
    for (const { rows } of files.flatMap(f => ClaimGround.statements(f))) {
      rows.forEach((row, at) => {
        for (const m of row.matchAll(/\{!?([a-z]{2,})\}/g)) {
          const said = out.get(m[1]!);
          if (!said) { out.set(m[1]!, [{ rows, at }]); } else if (said.length <= this.few) { said.push({ rows, at }); }
        }
      });
    }
    return out;
  }
  private static readonly order: readonly Ground[] = ['held', 'noted', 'bare'];
  // A table's word that is itself an occasion: said once that has come about.
  private static readonly occasions = /^(?:healed|won|fell|right|still|touched|brought|sold|lifted|opened|well)$/;
  private static placed(key: string, holes: Holes, own: Stated): Ground {
    if (this.occasions.test(key)) { return 'held'; }
    const said = holes.get(key) ?? [], at = said.length > this.few ? [] : said;
    const all = [own, ...at.map(s => ClaimGround.stated(s.rows, s.at))].map(s => ClaimGround.of(s));
    return this.order.find(g => all.includes(g))!;
  }
  private static readonly nothing: Stated = { own: '', whole: '' };
  // A way described for the generator to join into a sentence, which is of the map it draws.
  private static readonly route = /^\s*>>\s*(?:route|up|whither|along)\b/;
  private static template(file: string, holes: Holes): Judged[] {
    const all = ClaimGround.statements(file), rows = readFileSync(file, 'utf8').split('\n');
    return ProseChannels.read(file).map(c => this.judge(c, deed => {
      const row = rows[c.line - 1] ?? '', said = /^\s*(?:>>|::)\s*(\w+)/.exec(row)?.[1];
      if (this.route.test(row) || row.includes('{old}')) { return 'held'; }
      if (said) { return this.placed(said, holes, this.nothing); }
      const s = all.findLast(x => x.from <= c.line);
      return s ? ClaimGround.of(ClaimGround.stated(s.rows, c.line - s.from), deed) : 'bare';
    }));
  }
  private static table(file: string, holes: Holes): Judged[] {
    const text = readFileSync(file, 'utf8'), at: Table = { file, text, holes, out: [] };
    this.walk(JSON.parse(text), '', '', at);
    return at.out;
  }
  private static readonly notes = /^(?:about|note|notes|why|label|_.*)$/;
  private static readonly kyr = /^[\w{}]+\([^)]*\)|^(?:not|Assert|Set) /;
  private static walk(v: unknown, key: string, own: string, at: Table) {
    if (typeof v === 'string') { this.row(v, key, own, at); return; }
    if (Array.isArray(v)) { v.forEach(x => { this.walk(x, key, own, at); }); return; }
    if (!v || typeof v !== 'object') { return; }
    const kyr = Object.values(v).filter(x => typeof x === 'string' && this.kyr.test(x)).join('\n');
    for (const [k, x] of Object.entries(v)) { if (!this.notes.test(k)) { this.walk(x, k, kyr, at); } }
  }
  // A letter's, a tablet's or a carving's own words are told, whatever they say.
  private static readonly writings = /^(?:news|text|cut|inscription|letter)$/;
  private static row(raw: string, key: string, own: string, { file, text, holes, out }: Table) {
    const tie = file === this.ties;
    if (tie && !/^(?:contacts?|alone)$/.test(key)) { return; }
    const said = (tie ? `${raw}.` : raw).replaceAll('{member}\'s', 'your').replaceAll('{member}', 'you').replaceAll('{old}', 'the makers');
    if (!ProseChannels.sentence(said)) { return; }
    for (const p of ProseChannels.parted(said)) {
      const part: Part = tie ? { ...p, channel: 'speech' } : p;
      const judged = this.writings.test(key) ? { file, line: 0, ...part, claim: 'told' as const }
        : this.judge({ file, line: 0, ...part }, () => tie ? this.acted()
          : this.placed(key, holes, { own: '', whole: own }));
      if (judged.ground === 'bare') {
        judged.line = text.slice(0, text.indexOf(JSON.stringify(raw).slice(1, 41))).split('\n').length;
      }
      out.push(judged);
    }
  }
  // A scene script's: a choice's or an event's own block, and what its glossary's phrases stand for.
  private static scene(file: string): Judged[] {
    const rows = readFileSync(file, 'utf8').split('\n');
    const glossary = rows.flatMap(r => {
      const m = /^([^:\n[(*>]+): (.+)$/.exec(r);
      return m ? [[m[1]!, m[2]!] as const] : [];
    }).sort((a, b) => b[0].length - a[0].length);
    return ProseChannels.read(file).map(c => this.judge(c, () => ClaimGround.of({ own: '',
      whole: glossary.reduce((t, [k, v]) => t.replaceAll(k, v), this.block(rows, c.line)) })));
  }
  private static block(rows: readonly string[], line: number): string {
    let from = line - 1, to = line - 1;
    while (from > 0 && !/^(?:[*>[]|EVENT|SCENE)/.test(rows[from]!)) { from--; }
    while (to + 1 < rows.length && /^\s/.test(rows[to + 1]!)) { to++; }
    return rows.slice(from, to + 1).flatMap(r =>
      [...r.matchAll(/\[([^\]]*)\]|\(([^()]*)\)|^EVENT \w+ when (.*)$/g)].map(m => m[1] ?? m[2] ?? m[3]!)).join('\n');
  }
}
