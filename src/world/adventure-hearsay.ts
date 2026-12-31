import type { BundleRequest } from '../campaign/module-bundle';
import { AfarWord, type Afar } from './afar-word';
import type { Country } from './countries';
import { Draw } from './land/draw';
import { ModuleSource } from './kyr-values';
import { Provinces, type Province } from './provinces';
import { ReferenceSettlement } from './reference-settlement';
import { RegionGates } from './region-gates';
import { RegionKey } from './region-key';
import { RegionWriter, type Region, type Settlement } from './region-writer';
import { ScenarioWord } from './scenario-word';

// What the first town's three have heard of the adventures whose heads stand in the country (OR-8125: a life had met
// almost none of them). Each has heard of two on the day a life begins, and of two more each day after, until every one
// has come to town: asked for news, as anyone who carries hearsay is, they tell one of them, by the place its head has
// there and the one thing everyone says of it (countries.json's far). It is told as hearsay and kept as that (DR-045).
// What it gives is a place to go: the way in within the town's own hex, on the map as heard of, and the way there from
// the green (RegionGates.course), so that a company may go and see; it comes to the adventure itself there, as by the
// town's own lead (Frontier.province). It gives no aim: six in a day would be six errands, where the town leads to one
// at a time. But one the company asked for is kept, under "What you asked after" and below what it means to do, and is
// an aim once the player chooses it (DR-541; Undertakings): the champion's dog in the dale, asked for and looked for in
// the notes, was nowhere to be found. Which come first, and to whom, is the world's own.
interface Telling { country: Country; id: string; who: string; way: string; gate: string; course: string[];
  host: string }
export class AdventureHearsay {
  static readonly tellers = ['innkeeper', 'merchant', 'priest'] as const;
  // How many words are said in one breath (test/small/town-leads holds each to ClauseLoad's bound), and how many each
  // hears of in a day.
  static readonly breath = 20;
  static readonly each = 2;
  static readonly id = 'hearsay';
  // The module that tells it set among a world's requests, after the heads it names; none where the first town is not
  // the reference game's (whoever keeps travellers in any other tells of each province already: RegionBorders.rumour).
  // afar: what the people outside the town have heard of the stories past its hex (AfarWord).
  static into(requests: BundleRequest[], region: Region, files: Record<string, string>, afar: readonly Afar[] = []) {
    const town = ReferenceSettlement.of(region), heads = new Set(requests.filter(r => r.head).map(r => r.id));
    const told = town ? RegionGates.led(region, town).filter(p => heads.has(Provinces.install(p.country))) : [];
    if (!town || !told.length) { return; }
    const dir = requests[0]!.bundle.replace(/region\/module\.json$/, this.id), imports: Record<string, string> = {};
    const { text: kyr, ir } = ModuleSource.filed('hearsay.kyr', ModuleSource.written(() =>
      this.lines(town.id, this.order(region, told), imports, AfarWord.lines(region, afar))));
    files[`${dir}/hearsay.kyr`] = kyr.join('\n');
    if (ir) { files[`${dir}/hearsay.kyr.ir.json`] = ir; }
    files[`${dir}/module.json`] = JSON.stringify({ version: 1, source: 'hearsay.kyr', rules: ['world'],
      globals: ['party'], imports: Object.keys(imports), ...ir ? { ir: { 'hearsay.kyr': 'hearsay.kyr.ir.json' } } : {},
      roles: Object.fromEntries(Object.keys(imports).map(n => [n, { type: this.kind(n) }])) });
    requests.push({ id: this.id, bundle: `${dir}/module.json`, imports });
  }
  // Each by a draw of its own, so that an adventure more or fewer moves none of the others.
  private static order(region: Region, told: Province[]): Province[] {
    const key = `${RegionKey.of(region)}:hearsay`, at = new Map(told.map(p => [p, Draw.race(`${key}:${p.country}`)]));
    return [...told].sort((a, b) => at.get(a)! - at.get(b)!);
  }
  // Its Kyr, for all a town leads to: one text whole, to be read (a spec's, an author's look).
  static source(region: Region, town: Settlement): string {
    return ModuleSource.text(this.lines(town.id, this.order(region, RegionGates.led(region, town)), {})).join('\n');
  }
  private static lines(town: string, told: Province[], imports: Record<string, string>,
    afar: { lines: string[]; names: string[] } = { lines: [], names: [] }): string[] {
    const tellings = told.map((p, i) => this.telling(Provinces.country(p.country), town,
      this.tellers[i % this.tellers.length]!));
    imports.party = `${RegionWriter.id}.party`;
    // (Every source is somewhere: the town's green, as a kit's word is, KitWord.)
    imports.square = `${RegionWriter.id}.${town}_green`;
    const country = [...this.tellers.map(t => `${town}_${t}`),
      ...tellings.flatMap(t => [...t.course, t.host, t.way, t.gate]), ...afar.names];
    for (const id of country) { imports[id] = `${RegionWriter.id}.${id}`; }
    for (const t of tellings) {
      if (!t.country.eponym) { imports[`${t.id}_seat`] = `${Provinces.install(t.id)}.seat`; }
    }
    return [...ScenarioWord.word('head', { instance: 'country', name: JSON.stringify('Word of the country round') }),
      ...ScenarioWord.word('turns', {}),
      ...Object.keys(imports).filter(id => id !== 'party').flatMap(id => this.named(id)),
      ...tellings.flatMap((t, i) => this.told(t, i, tellings[i - this.tellers.length * this.each]?.id)),
      ...afar.lines,
      ...ScenarioWord.word('end', {})];
  }
  // One telling: what is told and kept, who tells it, where it leads and by what ways, and when it comes to town.
  // before: what the same one told of the day before, first in its day as this is in its own.
  private static told(t: Telling, i: number, before?: string): string[] {
    const day = Math.floor(i / (this.tellers.length * this.each)) + 1, said = this.said(t.country, t.host);
    const fact = `${t.id}_told`, topic = `${t.id}_word`, of = { fact, topic, carrier: t.who }, q = JSON.stringify;
    return [...ScenarioWord.word('heard', { ...of, said: q(said), local: t.course.at(-1)! }),
      ...ScenarioWord.word('told', { ...of, said: q(t.country.name), room: 'square', ...day > 1 ? { late: 'late' } : {} }),
      ...ScenarioWord.word('leads', { fact, place: t.way, until: `been(party, ${t.way}) or been(party, ${t.gate})`,
        go: q(`Go to ${t.country.name}, by the ${t.country.side} track off {${t.host}}.`) }),
      // Old news once the company has stood at either way in, however it came there (OR-10720): told by nobody.
      ...ScenarioWord.word('visited', { fact, place: t.way, gate: t.gate }),
      ...t.course.slice(0, -1).flatMap(local => ScenarioWord.word('via', { fact, local })),
      ...day > 1 ? ScenarioWord.word('fresh', { topic, day: `${day}` }) : [],
      ...i % (this.tellers.length * this.each) < this.tellers.length
        ? this.unasked(of, this.by(said, t.who), before) : []];
  }
  // The first of each one's day they tell unasked to a company they know; a later day's in its turn, a visit after the
  // day before's: a company three days below had come home to two of them in one breath, nineteen clauses on the page.
  private static unasked(of: { fact: string; topic: string; carrier: string }, said: string,
    before?: string): string[] {
    return [...before ? ScenarioWord.word('in_turn', { ...of, before: `${before}_told` }) : [],
      ...ScenarioWord.word('volunteered', { ...of, said: JSON.stringify(said),
        after: before ? ` and inTurn(${of.fact})` : '' })];
  }
  // As one of them says it unasked, and who does, before the words (OR-10822): as the company took its leave it was
  // "‘They say…’", said by no one.
  static by(said: string, who: string): string { return `{${who}} has news for you: '${said}'`; }
  // A thing of the country's or of a head's it names, as what kind of thing it is.
  private static named(id: string): string[] {
    const kind = this.kind(id);
    return kind === 'passage' ? ScenarioWord.word('by', { local: id })
      : kind === 'place' ? ScenarioWord.word('place', { local: id }) : ScenarioWord.word('carrier', { carrier: id });
  }
  private static kind(name: string): string {
    return /_track$|_wood_(path|into|burnway)$/.test(name) ? 'passage'
      : /^way_|^gate_|_seat$|_wood_|^square$|^w\d+$/.test(name) ? 'place' : 'group';
  }
  private static telling(country: Country, town: string, who: string): Telling {
    const { id } = country;
    return { country, id, who: `${town}_${who}`, way: Provinces.way(id), gate: Provinces.room(id), course: RegionGates.course(town, country),
      host: `${town}_wood_${RegionGates.host(country)}` };
  }
  // As it is said, and as it is kept: what they say of it, then where it is, by its first settlement, by the name its
  // way in has on the map, and by the track there from the town's wild.
  static said(c: Country, host: string): string {
    const at = c.eponym ? `in ${c.name}` : `at {${c.id}_seat}, in ${c.name}`, far = c.far!.replace(/;.*$/, '');
    // A long thing said is said in two breaths.
    const what = far.split(' ').length > this.breath ? far.replace(', and ', '. And ') : far;
    return `They say ${what}. That is ${at}, by the ${c.side} track off {${host}}.`;
  }
}
