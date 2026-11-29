import { ModuleSource, type Predicate } from './kyr-values';
import { GenerationSetting } from '../generation-setting';
import { RegionGeography } from './region-geography';
import { RegionFaith, type Cult } from './region-faith';
import { RegionRecruits } from './region-recruits';
import { SettlementScenes } from './settlement-scenes';
import { Communities } from './community/community';
import { CommunityWriter } from './community/community-writer';
import { Foundings, type Founding } from './founding';
import { RegionShops } from './region-shops';
import { Herbals } from './herbals';
import { RegionMarket } from './region-market';
import { Outfitters } from './outfitters';
import { GeneralStores } from './general-stores';
import { TownMatters } from './town-matters';
import { ReferenceSettlement } from './reference-settlement';
import type { Region, Settlement } from './region-writer';
import forms from '../../data/catalog/forms.json';
import { KyrTemplates } from './kyr-template';
import text from '../../data/generation/town/settlement.kyrt' with { type: 'text' };

// A merchant's trade: who they are, their shop and what it looks like inside (a salt-house had no words of its own:
// play 7), and what they sell and buy.
interface MerchantType {
  role: string; profession?: string; shop: string; scene?: string;
  stock: [string, number, number][]; buys: [string, number][];
  // The kinds of Orsino's shop whose goods this kind of merchant also deals in (a smith's arms and armour).
  trades?: string[];
}
interface Tables {
  merchantType: { groups: Record<string, MerchantType> };
  innStock: { groups: Record<string, { price: number; stock: number }> };
}

// A settlement as Kyr, as its founding made it: its heart (a green, a ford, a pit-head, a gate-yard), and about it only
// what the place has: an inn where travellers are why it exists, an alehouse in someone's front room, a guest-hall or
// a canteen, or no more than a hayloft; a shrine, a chapel or a stone by the track; a shop, or goods sold from a door.
// Whoever keeps travellers, keeps the god and sells is always someone (they pass news on, and know the country), but
// what they are and where they stand is the founding's.
export class SettlementWriter {
  static readonly q = JSON.stringify;
  // The town's own places: the author's, in data/generation/town/settlement.kyrt.
  static readonly template = KyrTemplates.parse(text);
  static group(group: string, values: Record<string, string>, generator = 'settlement'): string[] {
    return KyrTemplates.group(this.template, group, values, generator);
  }
  // Someone of the town (the template's `person`): work, a clause or none, ending in a space; sells beginning with one.
  static person(at: { who: string; name: string; at: string; role: string; of: string; pronoun: string },
    work: string, sells: string, generator = 'settlement'): string[] {
    return this.group('person', { ...at, name: this.q(at.name), role: this.q(at.role), work, sells }, generator);
  }
  // What a dealer buys with (the template's trader purse), and what they deal in.
  static purse(keeper: string, purse: number, deals: string, generator = 'settlement'): string[] {
    return KyrTemplates.declared(this.template.sections.find(x => x.group === 'trader' && x.option === 'purse')!.lines,
      { keeper, purse: `${purse}`, deals }, `${generator} purse`);
  }
  // An Observe of the town, declared as a value (ModuleSource: AX-04, generated-ir.md's first step), its Kyr beside it
  // for inspection: what the parser would make of the line, made here, never parsed. when: one of the few conditions
  // a town's scenes are told under, as their Kyr.
  static observe(id: string, place: string, o: { aspect: 'fixture' | 'ambience' | 'sign'; when: string;
    text: string; teaches?: string }): string {
    const { aspect, when, text, teaches } = o;
    const kyr = `  Observe ${id} at ${place} as ${aspect} when ${when} ${this.q(text)}${teaches ? ` teaches ${teaches}` : ''}.`;
    return ModuleSource.observe({ id, place, when: SettlementWriter.when(when), text, aspect,
      ...teaches ? { teaches } : {} }, kyr, { generator: 'settlement-writer', construct: 'Observe' });
  }
  private static when(when: string): Predicate {
    if (when === 'true') { return { kind: 'boolean', value: true }; }
    const dark: Predicate = { kind: 'call', name: 'dark', args: [] };
    if (when === 'dark()') { return dark; }
    if (when === 'not dark()') { return { kind: 'not', value: dark }; }
    const state = /^state\(([\w]+), (\w+)\)$/.exec(when);
    if (!state) { throw new Error(`settlement-writer: no condition ${when} to declare`); }
    return { kind: 'call', name: 'state', args: [state[1]!, state[2]!] };
  }
  // What the settlement has besides its heart.
  static rooms(region: Region, s: Settlement): { taproom: boolean; shrine: boolean; shop: boolean } {
    if (ReferenceSettlement.is(region, s)) { return ReferenceSettlement.rooms(); }
    const f = Foundings.of(region, region.settlements.indexOf(s));
    return { taproom: f.keeping !== 'none', shrine: Foundings.holyPlace(region, s) === `${s.id}_shrine`,
      shop: f.selling === 'shop' };
  }
  // Where the one who keeps travellers, the god or the goods stands: in their own room, or on the heart.
  static standing(region: Region, s: Settlement, role: 'innkeeper' | 'priest' | 'merchant' | 'traveller'): string {
    const has = this.rooms(region, s);
    const room = { innkeeper: 'taproom', traveller: 'taproom', priest: 'shrine', merchant: 'shop' }[role] as keyof typeof has;
    return has[room] ? `${s.id}_${room}` : `${s.id}_green`;
  }
  static lines(s: Settlement, i: number, region: Region): string[] {
    // The reference game's settlement: three working places, and nothing besides (see ReferenceSettlement).
    if (ReferenceSettlement.is(region, s)) { return ReferenceSettlement.lines(s, i, region); }
    const q = this.q, [x, y] = RegionGeography.town(region, i), cult = RegionFaith.cults(region)[i]!;
    const f = Foundings.of(region, i), has = this.rooms(region, s);
    return [
      ...this.group('town', { t: s.id, name: q(s.name), x: `${x}`, y: `${y}`, size: s.size, heart: q(f.heart) }),
      ...has.taproom ? this.keeping(s, f) : [],
      ...has.shrine ? this.holy(s, f, cult) : [],
      ...has.shop ? [...this.group('shop', { t: s.id, name: q(`${s.merchant}'s ${this.trade(s).shop}`),
        door: q(`${s.merchant}'s door`) }),
        ...this.trade(s).scene ? [this.observe(`${s.id}_shop_scene`, `${s.id}_shop`, { aspect: 'fixture', when: 'true',
          text: this.trade(s).scene! })] : []]
        : [],
      ...this.keeper(s, f, region),
      ...this.priest(s, f, region),
      ...this.merchant(s, f, region),
      ...TownMatters.lines(s),
      ...RegionRecruits.traveller(s, i, region, has.taproom ? `${s.id}_taproom` : `${s.id}_green`),
      this.observe(`${s.id}_day`, `${s.id}_green`, { aspect: 'fixture', when: 'not dark()',
        text: SettlementScenes.green(region, i, cult.name), teaches: `${s.id}_why` }),
      this.observe(`${s.id}_night`, `${s.id}_green`, { aspect: 'fixture', when: 'dark()',
        text: SettlementScenes.night(region, i) }),
      ...has.taproom ? [this.observe(`${s.id}_tap`, `${s.id}_taproom`, { aspect: 'fixture',
        when: 'true', text: SettlementScenes.taproom(region, i) })] : [],
      // Why the place is there is history: it goes in the company's notes on first seeing the place, not in what is
      // seen there (doc/authoring/narratology.md).
      ...this.group('why', { t: s.id, why: q(`${f.why} ${this.oldest(region, s)}`.trim()) }),
      ...SettlementScenes.life(region, i) ? [this.observe(`${s.id}_life`, `${s.id}_green`, { aspect: 'ambience',
        when: 'not dark()', text: SettlementScenes.life(region, i)! })] : [],
      ...RegionFaith.lines(s, cult, has.shrine ? `${s.id}_shrine` : `${s.id}_green`, this.wayside(f, cult)),
      // A chandlery, where the merchant is not a chandler (see Outfitters); the shops a town keeps besides.
      ...Outfitters.lines(region, s),
      ...RegionShops.lines(region, i),
      // What a company comes back to a town for besides selling: lessons, and a back room found by asking.
      ...RegionMarket.lines(region, i),
      // The people who live there, at their work and about the place, and its animals (see Communities).
      ...CommunityWriter.lines(region, Communities.plan(region, s, this.trade(s).stock.map(([what]) => what))),
    ];
  }
  // One particular of the town itself beside why it is there, which is said alike of every town founded so (the
  // difference census's third proposal): whose is its oldest house, by the family of its first-drawn household.
  private static oldest(region: Region, s: Settlement): string {
    const family = Communities.plan(region, s).residents[0]?.family;
    return family ? `The oldest house in ${s.name} is the ${family}s'.` : '';
  }
  // The house where travellers sleep, and its door onto the heart.
  private static keeping(s: Settlement, f: Founding): string[] {
    const q = this.q, k = Foundings.table.keeping[f.keeping], words = this.words(s);
    const building = f.keeping === 'inn' ? s.inn : f.keeping === 'alehouse' ? `${s.innkeeper}'s house`
      : f.keeping === 'guesthouse' ? `the brothers' house at ${s.name}` : `the fort at ${s.name}`;
    return this.group('inn', { t: s.id, house: q(building), room: q(Foundings.fill(k.room!, words)),
      door: q(Foundings.fill(k.door!, words)) });
  }
  private static holy(s: Settlement, f: Founding, cult: Cult): string[] {
    const q = this.q, h = Foundings.table.holy[f.holy], words = { ...this.words(s), cult: cult.name };
    return [...this.group('shrine', { t: s.id, room: q(Foundings.fill(h.room!, words)),
      door: q(Foundings.fill(h.door!, words)) }), ...this.tower(s, h.tower, words)];
  }
  // A town's shrine has a tower: climbed, it shows what can be seen from it (see RegionSights), and climbed again on
  // another day, what the haze hid; once the company has gone from it, it is a tower to climb again.
  static towered(s: Settlement, region?: Region): boolean {
    return s.size === 'town' && !(region && ReferenceSettlement.is(region, s));
  }
  private static tower(s: Settlement, t: { name: string; unseen: string; seen: string; change: string } | undefined,
    words: Record<string, string>): string[] {
    if (!t || !this.towered(s)) { return []; }
    const q = this.q, id = `${s.id}_shrine_view`;
    return [...this.group('tower', { t: s.id, v: id, name: q(Foundings.fill(t.name, words)),
      unseen: q(Foundings.fill(t.unseen, words)), down: q('The way down is the stair you came up.'),
      change: q(Foundings.fill(t.change, words)) }),
      this.observe(`${id}_seen`, `${s.id}_shrine`, { aspect: 'sign', when: `state(${id}, above)`,
        text: Foundings.fill(t.seen, words) }),
      ...this.group('down', { t: s.id, v: id })];
  }
  private static wayside(f: Founding, cult: Cult): string | undefined {
    return f.holy === 'wayside' ? Foundings.fill(Foundings.table.holy.wayside.thing!, { cult: cult.name }) : undefined;
  }
  private static words(s: Settlement): Record<string, string> {
    return { name: s.name, inn: s.inn.replace(/^The /, 'the '), keeper: s.innkeeper };
  }
  // Whoever keeps travellers: an innkeeper, or an alehouse-keeper, a guest-master, a sutler, or whoever speaks for a
  // hamlet and has a hayloft; each with what they ask for a night, the food they can spare, and a light for the road
  // (a ranger asked six of a country's people for a candle, and none sold one: the cold evaluation).
  private static keeper(s: Settlement, f: Founding, region: Region): string[] {
    const q = this.q, k = Foundings.table.keeping[f.keeping], stock = this.stock(s);
    const at = f.keeping === 'none' ? `${s.id}_green` : `${s.id}_taproom`;
    const work = f.keeping === 'inn' ? 'Profession innkeeper.'
      : `Background ${k.background}. Offers lodging ${q(k.lodging![0])} for ${k.lodging![1]} coin.`;
    return this.person({ who: `${s.id}_innkeeper`, name: s.innkeeper, at, role: Foundings.fill(k.role, this.words(s)),
      of: this.of(s, 'innkeeper', region), pronoun: this.pronoun(s, 'innkeeper', f) }, `${work} `,
    ` Sells rations for ${stock.price} coin from ${f.keeping === 'none' ? Math.min(2, stock.stock) : stock.stock}. `
      + `Sells torch for 1 coin from ${f.keeping === 'none' ? 1 : 3}. Sells candle for 1 coin from ${f.keeping === 'none' ? 2 : 4}.`
      + `${s.size === 'hamlet' ? Outfitters.hamlet.map(([what, fee, n]) => ` Sells ${what} for ${fee} coin from ${n}.`).join('') : ''}`);
  }
  // Only a town's priest has the learning to call the dead back, and keeps a copy of the old orders' glossary of the
  // old script, for whoever would read the makers' stones.
  private static priest(s: Settlement, f: Founding, region: Region): string[] {
    const where = f.holy === 'wayside' ? `${s.id}_green` : `${s.id}_shrine`;
    return this.person({ who: `${s.id}_priest`, name: s.priest, at: where, role: this.called(region, s),
      of: this.of(s, 'priest', region), pronoun: this.pronoun(s, 'priest', f) }, 'Profession priest. ',
    s.size === 'town' ? ' Offers raising "a raising of the dead" for 150 coin. Offers restoring "a restoration" for 100 coin. Sells old_glossary for 80 coin from 1.' : '');
  }
  // The merchant a settlement's trade supports, with that kind of merchant's stock and what they will buy: in a shop,
  // or at their own door on the heart.
  private static merchant(s: Settlement, f: Founding, region: Region): string[] {
    const t = this.trade(s);
    const have = t.stock.map(([w]) => w);
    const wares = [...t.stock, ...RegionShops.wares(region, s, { trades: t.trades ?? [], have }),
      // A village's own chandler has its few ordinary things besides (see GeneralStores.village).
      ...Outfitters.needed(s) ? [] : GeneralStores.village(region, s, have)];
    const sells = wares.map(([what, fee, n]) => `Sells ${what} for ${Herbals.fee(what, fee)} coin from ${n}.`).join(' ');
    // A herbalist buys what is gathered wild besides (see Herbals).
    const buys = [...t.buys, ...t.profession === 'herbalist' ? Herbals.buys() : []]
      .map(([what, fee]) => `Buys ${what} for ${fee} coin.`).join(' ');
    // Every merchant deals in valuables too, as far as their purse goes: a town's goes further than a hamlet's.
    const purse = ({ town: 600, village: 120 } as Record<string, number>)[s.size] ?? 60;
    const role = f.selling === 'shop' ? t.role : Foundings.fill(Foundings.table.selling.door.role, { role: t.role });
    return [...this.person({ who: `${s.id}_merchant`, name: s.merchant, at: `${s.id}_${f.selling === 'shop' ? 'shop' : 'green'}`,
      role, of: this.of(s, 'merchant', region), pronoun: this.pronoun(s, 'merchant', f) },
    t.profession ? `Profession ${t.profession}. ` : '', ` ${sells}${buys ? ` ${buys}` : ''}`),
    ...this.purse(`${s.id}_merchant`, purse, RegionShops.dealsIn(`${s.id}_merchant`, RegionShops.merchants[s.merchantType ?? 'chandler']))];
  }
  // The merchant a settlement's trade supports.
  static trade(s: Settlement): MerchantType {
    const types = (GenerationSetting.tables as unknown as Tables).merchantType;
    return types.groups[s.merchantType ?? 'chandler'] ?? types.groups.chandler!;
  }
  // Whether a townsperson is he or she, as drawn, unless their place says (a guest-master or a prior of a brothers'
  // house is a brother; a herb-wife is a wife).
  private static said(s: Settlement, role: 'innkeeper' | 'priest' | 'merchant', f: Founding): string | undefined {
    return role === 'innkeeper' && f.keeping === 'guesthouse' ? 'he' : role === 'priest' && f.holy === 'chapel' ? 'he'
      : role === 'merchant' && s.merchantType === 'herbwife' ? 'she' : s.pronouns?.[role];
  }
  static pronoun(s: Settlement, role: 'innkeeper' | 'priest' | 'merchant', f: Founding): string {
    const said = this.said(s, role, f);
    return said ? ` Pronouns ${said}.` : '';
  }
  // A role's first word as one of them is called (data/catalog/forms.json): a woman keeping a shrine is its priestess
  // (round 5 met "Indira, priest of Cernunnos").
  static titled(role: string, said: string | undefined): string {
    const who = ({ she: 'woman', he: 'man', they: 'neither' } as const)[said as 'she' | 'he' | 'they'];
    const [first = '', ...rest] = role.split(' '), form = (forms.forms as Record<string, Record<string, string>>)[first];
    return who && form?.[who] ? [form[who].toLowerCase(), ...rest].join(' ') : role;
  }
  // What a town's priest is, as their Role says it, to whoever writes of them before they are met (OR-30: the brothers'
  // letter was for "the priest of Lugh", and Vance, the priestess of Lugh, read it).
  static called(region: Region, s: Settlement): string {
    const i = region.settlements.indexOf(s), f = Foundings.of(region, i), h = Foundings.table.holy[f.holy];
    return this.titled(Foundings.fill(h.role, { ...this.words(s), cult: RegionFaith.cults(region)[i]!.name }),
      this.said(s, 'priest', f));
  }
  // A townsperson's people, as a Person says it.
  static of(s: Settlement, role: 'innkeeper' | 'priest' | 'merchant' | 'traveller', region: Region): string {
    return `Ancestry ${s.people?.[role] ?? s.folk ?? region.ancestry}.`;
  }
  // What a place of its size can spare: plenty in a town, a little in a hamlet, dearer.
  static stock(s: Settlement): { price: number; stock: number } {
    return (GenerationSetting.tables as unknown as Tables).innStock.groups[s.size] ?? { price: 2, stock: 6 };
  }
}
