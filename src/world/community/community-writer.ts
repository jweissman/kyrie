import { VoiceWords } from 'kyr-lang';
import { Overlays } from '../../overlays';
import { Canon } from '../../canon/canon';
import { RegionGrowth } from '../region-growth';
import trades from '../../../data/generation/scenes/occupations.json';
import text from '../../../data/generation/town/errands.kyrt' with { type: 'text' };
import community from '../../../data/generation/town/community.kyrt' with { type: 'text' };
import { KyrTemplates } from '../kyr-template';
import { RegionGeography } from '../region-geography';
import { RegionNews } from '../region-news';
import type { Region } from '../region-writer';
import type { Animal, Community, Resident, Workplace } from './community';
import { Features } from '../features';
import { Foundings } from '../founding';
import { Held } from '../held';
import { Likeness } from '../../paintings/likeness';
import { Portraits } from '../../paintings/portraits';
import type { Sought } from '../../paintings/sitters';
import { RegionKey } from '../region-key';

// A community written as Kyr: its workplaces off the green; each of its people at their work by day, at the inn or
// at home of an evening, and indoors at night, seen at what they do and ready to say something of it; its animals,
// which can be made much of; and its one small trouble.
export class CommunityWriter {
  static readonly q = JSON.stringify;
  // The townspeople's small troubles and knowledge: the author's, in data/generation/town/errands.kyrt.
  static readonly template = KyrTemplates.parse(text);
  private static section(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.declared(this.template.sections.filter(t => t.group === group).flatMap(t => t.lines), values,
      `errands ${group}`);
  }
  // A community's places: the author's, in data/generation/town/community.kyrt.
  static readonly places = KyrTemplates.parse(community);
  private static placed(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.places, group, values, 'community');
  }
  static lines(region: Region, c: Community): string[] {
    const s = c.settlement, q = this.q;
    return [
      ...this.placed('houses', { t: s.id, name: q(`the houses of ${s.name}`) }),
      ...c.workplaces.flatMap(w => [...this.placed('workplace', { t: s.id, w: w.id, name: q(w.name),
        indoors: w.indoors ? ' indoors' : '', way: q(w.indoors ? `the door of ${w.name}` : `the way to ${w.name}`),
        kind: w.indoors ? 'door' : 'path', time: w.indoors ? '' : ' taking 2 minutes', scene: q(w.scene) }),
      ...w.place ? this.depth(s.id, w) : []]),
      ...c.residents.flatMap(r => this.resident(region, c, r)),
      ...c.animals.filter(a => a.at).flatMap(a => this.animal(a)),
      ...this.concern(region, c),
    ];
  }
  // What there is at a founding's own place besides its work (see FoundingPlace): the stair down to what lies below
  // it, the things there to look at closely (and what one with the lore of the old script makes of them), and the climb
  // to its top to see the country from (see RegionSights).
  private static depth(town: string, w: Workplace): string[] {
    const p = w.place!, q = this.q, below = p.below && `${w.id}_${p.below.id}`, lines: string[] = [];
    if (p.below && below) {
      lines.push(...this.placed('below', { t: town, w: w.id, b: below, name: q(p.below.name),
        under: p.below.underground ? ' underground' : '', way: q(p.below.way), scene: q(p.below.scene) }));
    }
    for (const t of p.things ?? []) { lines.push(...Features.lines(`${w.id}_${t.id}`, t.below && below ? below : w.id, t)); }
    if (p.view) {
      const v = `${w.id}_view`;
      lines.push(...this.placed('view', { w: w.id, v, name: q(p.view.name), unseen: q(p.view.unseen),
        down: q('The way down is the ladder you came up.'), change: q(p.view.change), seen: q(p.view.seen) }));
    }
    return lines;
  }
  // Seen before they are spoken to, someone is said by their work beside their name ("Hild the carter is backing a
  // cart"): a name alone was nobody the ear had met (OR-11198). A line that says it itself is left as it is.
  private static met(text: string, r: Resident, place: string): string {
    return this.said(text, /\{name\} the /i.test(text) ? r : { ...r, name: `${r.name} the ${r.work.name}` }, place);
  }
  private static said(text: string, r: { name: string; pronoun: string }, place: string): string {
    return VoiceWords.render(text.replace(/\{Name\}/g, r.name).replace(/\{place\}/g, place), { pronoun: r.pronoun });
  }
  // A painting of someone who could be them: of their sex, and of their work or its station; each one's own in the
  // country (see Portraits).
  private static readonly portraits = new WeakMap<Region, Portraits>();
  private static likeness(region: Region, r: Resident): string {
    return this.likenessOf(region, { pronoun: r.pronoun, painting: r.work.painting, id: r.id,
      said: { role: r.work.name, background: r.work.background, folk: r.ancestry, seen: [r.seen, r.tavern] } });
  }
  // The same for anyone of the country (a traveller on its roads): no two of its people hang in the same painting, and
  // a country drawn beyond the march hangs none the world's people hold already while another fits (region.held):
  // two of a1's countries had hung seven paintings in common (M17-65).
  // They work for their living: a painting of their work whose sitter is of the gentry (the herbalist is a lady at
  // her cabinet) is not theirs, and one of a middling or working sitter is (the follow-up review saw richly dressed
  // sitters given working roles).
  // Paintings hung afresh: a country whose lines are made again (RegionWriter.lines) hangs what it hung the first
  // time, not what was left over from it.
  static afresh(region: Region): void { this.portraits.delete(region); }
  // The paintings a country's people hang so far, apart (a copy); and a country's hung as those were, for lines kept
  // and taken up instead of written again (RegionWriter.own): whoever is painted after them is painted as after the
  // lines written.
  static hung(region: Region): Portraits | undefined { return this.portraits.get(region)?.copy(); }
  static hang(region: Region, portraits: Portraits | undefined): void {
    if (portraits) { this.portraits.set(region, portraits.copy()); } else { this.portraits.delete(region); }
  }
  // said: their role, trade and people, for a sitter painted for the talk page that fits them (Sitters).
  static likenessOf(region: Region, who: { pronoun: string; painting: string; id: string;
    said?: Omit<Sought, 'key' | 'taken' | 'held' | 'sex'> }): string {
    const portraits = this.portraits.get(region) ?? this.portraits.set(region, new Portraits(region.held)).get(region)!;
    const station = Likeness.stations[who.painting];
    const work = station === 'high' ? { stations: ['middling', 'labouring'] }
      : { concept: who.painting, ...station ? { stations: [station] } : {} };
    const sex = who.pronoun === 'she' ? { sex: 'woman' as const } : who.pronoun === 'he' ? { sex: 'man' as const } : {};
    const plain = Likeness.plain(who.said ?? { role: who.painting });
    const id = portraits.take({ ...sex, ...work, plain }, `${RegionKey.of(region)}:${who.id}`, { ...who.said, ...sex });
    return id ? ` Likeness ${this.q(id)}.` : '';
  }
  // Their own lines in the author's words (community.kyrt's `resident`, then what they know, tell and recognise, then
  // the day's `round`); what is made from the community's tables (who they are kin to, their calling and likeness,
  // what they sell) made here.
  private static resident(region: Region, c: Community, r: Resident): string[] {
    const s = c.settlement, work = r.workplace ?? `${s.id}_green`;
    const kin = r.kin ? `, ${c.residents.find(x => x.id === r.kin!.to)?.name}'s ${r.kin.as}` : '';
    const their = VoiceWords.pronouns[r.pronoun]!.their, place = c.workplaces.find(w => w.id === r.workplace);
    const tavern = r.evening === 'inn' && c.inn, evening = tavern ? `${s.id}_taproom` : `${s.id}_houses`;
    const at = { t: s.id, r: r.id, name: r.name, work, evening, role: `the ${r.work.name}${kin}`,
      ancestry: r.ancestry, background: r.work.background,
      profession: Overlays.has(r.work.background, 'profession') ? 'yes' : '',
      calling: this.calling(r.work.background), likeness: this.likeness(region, r),
      carries: Held.carried(r.seen, tavern ? r.tavern : ''),
      sells: (r.work.sells ?? []).map(([kind, price, count]) => ` Sells ${kind} for ${price} coin from ${count}.`).join(''),
      pronoun: r.pronoun, manner: r.manner, seen: this.met(r.seen, r, s.name),
      tavern: tavern ? this.met(r.tavern, r, s.name) : '',
      about: place && !place.common ? place.name : `${their} work`,
      talk: this.said(Foundings.fill(r.talk, { house: Foundings.house(region, s).house }), r, s.name) };
    return [...this.placedWhere('resident', at), ...this.knowing(region, c, r), ...this.telling(region, c, r),
      ...this.recognising(r), ...this.placedWhere('round', at)];
  }
  private static placedWhere(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.declaredWhere(this.places, group, values, 'community');
  }
  // Someone whose work is by the water knows where the willow grows (and so what to strip for a fever): they say
  // where, and the company knows it, and can set out for it.
  private static knowing(region: Region, c: Community, r: Resident): string[] {
    const s = c.settlement;
    if (!r.work.knows?.some(k => k === 'water' || k === 'herbs') || s.cell === undefined) { return []; }
    const where = RegionGrowth.near(region, 'willow', s.cell), names = where.map(w => w.name);
    if (!where.length) { return []; }
    const places = names.length > 1 ? `${names[0]}, and along ${names[1]}` : names[0]!, at = { r: r.id, name: r.name, places };
    return [...this.section('willow', at), ...where.flatMap(w => this.section('willowto', { r: r.id, to: w.id })),
      ...this.section('willowask', at)];
  }
  // Someone whose work takes them round the roads (a tinker crying "news for nothing") has news of a neighbour, asked
  // for by its name, as a traveller's is (a tinker asked only for the news answered "Merscslím? I was only passing
  // through": play 7).
  private static telling(region: Region, c: Community, r: Resident): string[] {
    const s = c.settlement, road = RegionGeography.roads(region).find(x => x.from.id === s.id || x.to.id === s.id);
    if (!r.work.knows?.includes('roads') || !road) { return []; }
    const near = road.from.id === s.id ? road.to : road.from;
    return this.placedWhere('news', { r: r.id, name: r.name, near: near.name,
      news: RegionNews.heard(region, near, { name: r.name, pronoun: r.pronoun, key: r.id }) });
  }
  // Someone who has done the same kind of work knows the company for it, and is kind to it.
  private static recognising(r: Resident): string[] {
    const family = Canon.backgrounds[r.work.background]?.kind, line = family && this.recognition[family];
    if (!line) { return []; }
    return this.placedWhere('shop', { r: r.id, name: r.name, family, line: this.said(line, r, '') });
  }
  static readonly recognition = (trades as unknown as { recognition: Record<string, string> }).recognition;
  // The calling some work asks of whoever does it: a trapper is a ranger, an old soldier a warrior, a fiddler a bard.
  private static calling(background: string): string {
    const needs = Overlays.has(background) ? Overlays.get(background).requiredClass : undefined;
    return needs ? ` Calling ${needs}.` : '';
  }
  private static animal(a: Animal): string[] {
    const seen = a.seen ? this.said(a.seen, a, '') : '';
    return this.placedWhere('animal', { a: a.id, name: a.name, at: a.at, role: a.role, species: a.species,
      pronoun: a.pronoun, day: a.night ? '' : seen, lit: a.night ? seen : '', dark: a.night ? this.said(a.night, a, '') : '' });
  }
  // The road a settlement's strayed animal is up: each settlement its own, so that two goats are not on one road.
  private static strayRoad(region: Region, id: string) {
    const roads = RegionGeography.roads(region), taken = new Map<string, (typeof roads)[number]>();
    for (const s of region.settlements) {
      const free = roads.find(x => (x.from.id === s.id || x.to.id === s.id) && ![...taken.values()].includes(x));
      if (free) { taken.set(s.id, free); }
    }
    return taken.get(id);
  }
  // A goat got out: she is up the road, eating a hedge, and comes home led; a coin from her people for it. Or someone
  // needs a thing the shop sells, and pays for it brought.
  private static concern(region: Region, c: Community): string[] {
    const concern = c.concern, s = c.settlement;
    if (!concern) { return []; }
    const r = c.residents.find(x => x.id === concern.resident)!, at = { r: r.id, name: r.name };
    if (concern.kind === 'strayed') {
      const goat = c.animals.find(a => a.id === concern.animal)!, road = this.strayRoad(region, s.id);
      const other = road ? (road.from.id === s.id ? road.to : road.from).name : '';
      const her = { ...at, goat: goat.id, goatname: goat.name, where: road ? road.way : `${s.id}_green`,
        green: `${s.id}_green`, other };
      return [...this.section('strayed', her), ...this.section(road ? 'road' : 'garden', her), ...this.section('home', her)];
    }
    const wants = concern.wants ?? '', thing = wants === 'herbs' ? 'bundle of herbs' : wants;
    // Sold in the shop, or, in a place with none, on the heart (SettlementWriter.standing).
    const { selling } = Foundings.of(region, region.settlements.indexOf(s));
    return this.section('wants', { ...at, wants, thing, shop: `${s.id}_${selling === 'shop' ? 'shop' : 'green'}` });
  }
}
