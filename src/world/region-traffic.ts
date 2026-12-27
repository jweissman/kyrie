import { Draw } from './land/draw';
import { RegionGeography, type Road } from './region-geography';
import { Communities } from './community/community';
import { RegionShops } from './region-shops';
import { RegionMarket } from './region-market';
import { Outfitters } from './outfitters';
import { SettlementWriter } from './settlement-writer';
import { VoiceWords } from 'kyr-lang';
import { CommunityWriter } from './community/community-writer';
import { RegionSites } from './region-sites';
import { RegionNews } from './region-news';
import { DeepPurposes } from './deep/deep-purposes';
import type { Region, Settlement } from './region-writer';
import tables from '../../data/generation/scenes/traffic.json';
import folk from '../../data/generation/scenes/folk.json';
import { RegionKey } from './region-key';
import { Held } from './held';
import { ReferenceSettlement } from './reference-settlement';
import { KyrTemplates } from './kyr-template';
import text from '../../data/generation/scenes/traffic.kyrt' with { type: 'text' };

interface Trouble { kind: string; seen: string; act: string; about: string; done: string; freed: string;
  reward: number }
interface Kind { role: string; background: string; painting: string; road: string[]; rest: string[]; morning?: string;
  going: string; tracks: string; trouble?: Trouble; sells?: [string, number, number][] }
interface Traveller { id: string; name: string; pronoun: string; kind: Kind; road: Road; draw: Draw }

// Who is on the roads. One traveller to a road (a carrier, a drover, a pedlar, a pilgrim, a messenger, a family
// moving house), out on it from nine until three going one way, and the next day the other, and spending the night
// where travellers are kept at the end they came to. Met on the road, they say where they are going and why, what news
// there is of the place they left, and what people are saying of the company, once there is anything to say; a
// carrier's cart can go into the ditch and a drover's cow through a hedge, and whoever helps is thanked and paid. What
// they say of a place is what that place is: its founding's gossip and the life of it.
export class RegionTraffic {
  static readonly kinds = tables.kinds as unknown as Record<string, Kind>;
  static readonly template = KyrTemplates.parse(text);
  private static group(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'traffic');
  }
  static lines(region: Region): string[] {
    const travellers = this.travellers(region);
    if (!travellers.length) { return []; }
    return [...this.group('region', {}),
      ...travellers.flatMap(t => [...this.person(region, t), ...this.rounds(region, t), ...this.talk(region, t),
        ...this.trouble(t)])];
  }
  // One traveller to a road, of the first six.
  private static travellers(region: Region): Traveller[] {
    const roads = RegionGeography.roads(region).slice(0, 6), used = new Set<string>();
    const kinds = Draw.deal(`${RegionKey.of(region)}:traffic`, Object.keys(this.kinds), roads.map(r => r.way));
    return roads.map(road => this.traveller(region, road, kinds.get(road.way)!, used));
  }
  // What the people on the country's roads are called, who spend their nights at its inns.
  static names(region: Region): string[] { return this.travellers(region).map(t => t.name); }
  private static traveller(region: Region, road: Road, key: string, used: Set<string>): Traveller {
    const draw = new Draw(`${RegionKey.of(region)}:${road.way}:traveller`), ancestry = road.from.folk ?? region.ancestry;
    const pronoun = key === 'family' ? draw.pick(['she', 'he']) : draw.chance(0.05) ? 'they' : draw.pick(['she', 'he']);
    const given = folk.given as unknown as Record<string, Record<string, string[]>>;
    const names = given[ancestry] ?? given.human!;
    // A name nobody settled in the country has, so that a traveller is never taken for one of them.
    const name = Communities.distinct(names[pronoun] ?? names.she!, ancestry,
      { draw, taken: new Set([...used, ...Outfitters.everyone(region), ...RegionShops.keepers(region),
        ...RegionMarket.keepers(region)]),
        reserved: region.reserved });
    used.add(name);
    return { id: `${road.way}_t`, name, pronoun, kind: this.kinds[key]!, road, draw };
  }
  private static person(region: Region, t: Traveller): string[] {
    const q = JSON.stringify, k = t.kind, from = t.road.from;
    const likeness = CommunityWriter.likenessOf(region, { pronoun: t.pronoun, painting: k.painting, id: t.id,
      said: { role: k.role, background: k.background, folk: from.folk ?? region.ancestry } });
    const sells = (k.sells ?? []).map(([what, fee, n]) => ` Sells ${what} for ${fee} coin from ${n}.`).join('');
    return this.group('person', { t: t.id, name: q(t.name), rest: this.inn(region, from, t.road.way), role: q(k.role),
      ancestry: from.folk ?? region.ancestry, background: k.background, likeness, pronoun: t.pronoun,
      carries: Held.carried(...k.road, ...k.rest, k.morning ?? ''),
      manner: t.draw.pick(['cheerful', 'grim', 'stoic', 'jovial', 'acerbic', 'compassionate']), sells,
      to: t.road.to.id });
  }
  // Where a traveller spends the night at a road's end: where travellers are kept there, but in the reference game's
  // settlement, which keeps no roster of strangers (the owner's playtest, 25 November: the first town "overrun"; its
  // inn had two of the road's travellers beside its own two): there they camp by the road and turn back in the morning.
  private static inn(region: Region, s: Settlement, way: string): string {
    return ReferenceSettlement.is(region, s) ? way : SettlementWriter.standing(region, s, 'innkeeper');
  }
  // The day's round: out on the road from nine to three, then into the end it was going to, and the next day back.
  private static rounds(region: Region, t: Traveller): string[] {
    const q = JSON.stringify, way = t.road.way, free = `able(${t.id}) and not travelsWith(${t.id}, party) and not inTrouble(${t.id})`;
    const ends: [Settlement, Settlement][] = [[t.road.to, t.road.from], [t.road.from, t.road.to]];
    const at = { t: t.id, way };
    return [...this.group('out', { ...at, free }),
      ...ends.flatMap(([to, back], i) => this.group('end', { ...at, free, i: `${i}`, to: to.id, back: back.id,
        rest: this.inn(region, to, way), seen: q(this.say(t, t.draw.pick(t.kind.road), { to: to.name })) })),
      // At the inn of an evening and a night; in the morning, making ready for the road.
      ...this.group('resting', { ...at, rest: q(this.say(t, t.draw.pick(t.kind.rest), {})),
        morning: q(this.say(t, t.kind.morning ?? t.kind.rest[0]!, {})) }),
      // What they leave behind them: the day they have gone by, the road shows which way.
      ...ends.flatMap(([to, back], i) => this.group('tracks', { ...at, i: `${i}`, back: back.id,
        seen: q(this.say(t, t.kind.tracks, { to: to.name })) }))];
  }
  // Where they are going, the news of where they came from, and what is said of the company. Out on the road they
  // came from the end behind them this morning; resting at an end, from the end they go back to, the day before.
  private static talk(region: Region, t: Traveller): string[] {
    const q = JSON.stringify, ends: [Settlement, Settlement][] = [[t.road.to, t.road.from], [t.road.from, t.road.to]];
    const way = t.road.way, news = t.draw.pick(tables.news), raised = this.raised(region);
    return [...ends.flatMap(([to, from], i) => this.group('talk', { t: t.id, way, i: `${i}`, to: to.id,
      going: q(`Ask ${t.name} where ${this.they(t)} ${t.pronoun === 'they' ? 'are' : 'is'} going`),
      goes: q(this.say(t, t.kind.going, { to: to.name })),
      news: q(`Ask ${t.name} for news of ${from.name}`), told: q(this.say(t, news, this.news(region, from, t.id))),
      rested: q(`Ask ${t.name} for news of ${to.name}`),
      heard: q(this.say(t, news.replace('this morning', 'yesterday'), this.news(region, to, t.id))) })),
    ...this.group('deeds', { t: t.id, ask: q(`Ask ${t.name} what people are saying`),
      unraised: raised ? ` and not ${raised}()` : '', says: q(this.say(t, tables.deeds, {})) }),
    ...this.heard(region, t), ...this.knows(region, t)];
  }
  // The deep site whose heart can be brought up, and the fact that it has been.
  private static raised(region: Region): string | undefined {
    const deep = region.sites.find(s => s.work?.deep), o = deep?.work && DeepPurposes.of(deep.work.art)?.objective;
    return deep && o?.goal && o.raised ? `${deep.id}_raised` : undefined;
  }
  // Once what a deep site's makers died for is up in the daylight, it is what everyone on the roads is saying.
  private static heard(region: Region, t: Traveller): string[] {
    const raised = this.raised(region), deep = region.sites.find(s => s.work?.deep);
    if (!raised || !deep?.work) { return []; }
    const item = DeepPurposes.of(deep.work.art)!.objective.item;
    const said = `'Word is,' says {Name}, 'somebody went down into ${deep.name} and brought ${item} up into the daylight. `
      + `I'd want to see it before I believed it. Strangers, they say.'`;
    return this.group('heart', { t: t.id, ask: JSON.stringify(`Ask ${t.name} what people are saying`), raised,
      says: JSON.stringify(this.say(t, said, {})) });
  }
  // A place off the road they know of, near one of its ends, and would tell a company that asked about the country.
  private static knows(region: Region, t: Traveller): string[] {
    const q = JSON.stringify, seat = RegionGeography.seats(region)
      .find(x => !x.site.work?.great && !x.site.work?.imperial
      && [t.road.from.id, t.road.to.id].includes(x.town.id));
    if (!seat) { return []; }
    const named = `${seat.site.id}_named`, look = RegionSites.look(seat.site, region), called = RegionSites.seenAs(seat, region);
    // By its name, as the folk know it, and what it looks like: what they say teaches its name (NAR-12: a note had
    // named a toll-house nobody had named).
    const seen = called === look ? `${look} in ${RegionSites.where(seat, region)}` : called;
    const words = { seen: `${seat.site.name}, ${seen}`, near: seat.town.name };
    return this.group('country', { t: t.id, ask: q(`Ask ${t.name} about the country off the road`), named,
      says: q(this.say(t, t.draw.pick(tables.knows), words)) });
  }
  private static news(region: Region, s: Settlement, teller: string): Record<string, string> {
    return RegionNews.of(region, s, teller);
  }
  // A trouble on the road: it comes on some mornings, and whoever helps is thanked; if nobody does, it is sorted out
  // by evening anyway.
  private static trouble(t: Traveller): string[] {
    const tr = t.kind.trouble, q = JSON.stringify;
    if (!tr) { return []; }
    return this.group('trouble', { t: t.id, way: t.road.way, seen: q(this.say(t, tr.seen, {})),
      act: q(this.say(t, tr.act, {})), about: q(tr.about), reward: `${tr.reward}`, done: q(this.say(t, tr.done, {})) });
  }
  private static they(t: Traveller): string { return VoiceWords.pronouns[t.pronoun]?.they ?? 'they'; }
  private static say(t: Traveller, text: string, words: Record<string, string>): string {
    const filled = text.replace(/\{Name\}/g, t.name)
      .replace(/\{(to|from|life|gossip|seen|where|near)\}/g, (m, k: string) => words[k] ?? m);
    return VoiceWords.render(filled, { pronoun: t.pronoun });
  }
}
