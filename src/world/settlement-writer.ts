import { ModuleSource, type Change, type PersonPart, type Predicate } from './kyr-values';
import { GenerationSetting } from '../canon/generation-setting';
import { Livelihoods } from './livelihoods';
import { RegionFaith, type Cult } from './region-faith';
import { RegionRecruits } from './region-recruits';
import { SettlementScenes } from './settlement-scenes';
import { ColdHouses } from './cold-houses';
import { Communities } from './community/community';
import { CommunityWriter } from './community/community-writer';
import { Foundings, type Founding } from './founding';
import { RegionShops } from './region-shops';
import { Herbals } from './herbals';
import { RegionMarket } from './region-market';
import { Outfitters } from './outfitters';
import { GeneralStores } from './general-stores';
import { RegionNews } from './region-news';
import { TownMatters } from './town-matters';
import { TownMerchant } from './town-merchant';
import { ReferenceSettlement } from './reference-settlement';
import { Village } from './village';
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
}

// Someone a settlement is known by: who, what they are there, whose settlement, and where they stand.
export interface Known { id: string; role: (typeof SettlementWriter.known)[number]; of: Settlement; at: string }

// A settlement as Kyr, as its founding made it: its heart (a green, a ford, a pit-head, a gate-yard), and about it only
// what the place has: an inn where travellers are why it exists, an alehouse in someone's front room, a guest-hall or
// a canteen, or no more than a hayloft; a shrine, a chapel or a stone by the track; a shop, or goods sold from a door.
// Whoever keeps travellers, keeps the god and sells is always someone (they pass news on, and know the country), but
// what they are and where they stand is the founding's.
export class SettlementWriter {
  static readonly q = JSON.stringify;
  // The town's own places: the author's, in data/generation/town/settlement.kyrt.
  static readonly template = KyrTemplates.parse(text);
  private static group(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'settlement');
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
  // Those of a settlement whom its country speaks of by what they are, and where one so known is from (OR-13307): asked
  // of the settlements that write them, never read off how an id is spelled.
  static readonly known = ['innkeeper', 'priest', 'merchant', 'traveller'] as const;
  static who(region: Region, id: string | undefined): Known | undefined {
    return region.settlements.flatMap(s => this.known.map(role => this.person(region, s, role))).find(k => k.id === id);
  }
  static person(region: Region, s: Settlement, role: Known['role']): Known {
    return { id: `${s.id}_${role}`, role, of: s, at: this.standing(region, s, role) };
  }
  // Where the one who keeps travellers, the god or the goods stands: in their own room, or on the heart.
  static standing(region: Region, s: Settlement, role: Known['role']): string {
    const has = this.rooms(region, s);
    const room = { innkeeper: 'taproom', traveller: 'taproom', priest: 'shrine', merchant: 'shop' }[role] as keyof typeof has;
    return has[room] ? `${s.id}_${room}` : `${s.id}_green`;
  }
  // What whoever hears the company's news there lives by: they lodge travellers at an inn, or heal and lodge them in a
  // house of their own (the first settlement's keeper, ReferenceSettlement.dealer), or buy and sell, or take in whoever
  // comes where there is no inn.
  static livesBy(region: Region, s: Settlement, role: 'innkeeper' | 'merchant'): 'lodges' | 'heals' | 'buys' | 'hosts' {
    return role === 'merchant' ? 'buys' : ReferenceSettlement.is(region, s) ? 'heals'
      : this.rooms(region, s).taproom ? 'lodges' : 'hosts';
  }
  static lines(s: Settlement, i: number, region: Region): string[] {
    // The reference game's settlement: three working places, and nothing besides (see ReferenceSettlement).
    if (ReferenceSettlement.is(region, s)) { return ReferenceSettlement.lines(s, i, region); }
    const q = this.q, cult = RegionFaith.cults(region)[i]!;
    const f = Foundings.of(region, i), has = this.rooms(region, s);
    return [
      ...this.group('town', { t: s.id, name: q(s.name), size: s.size, heart: q(f.heart) }),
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
      ...TownMatters.withFirstWords(s, i || region.at?.some(n => n) ? RegionNews.own(region, s) : undefined),
      ...TownMerchant.lines(s, true), ...ColdHouses.lines(region, s),
      ...RegionRecruits.traveller(s, i, region, has.taproom ? `${s.id}_taproom` : `${s.id}_green`),
      this.observe(`${s.id}_day`, `${s.id}_green`, { aspect: 'fixture', when: 'not dark()',
        text: SettlementScenes.green(region, i, cult.name), teaches: `${s.id}_why` }),
      this.observe(`${s.id}_night`, `${s.id}_green`, { aspect: 'fixture', when: 'dark()',
        text: SettlementScenes.night(region, i) }),
      ...has.taproom ? [this.observe(`${s.id}_tap`, `${s.id}_taproom`, { aspect: 'fixture',
        when: 'true', text: SettlementScenes.taproom(region, i) })] : [],
      // Why the place is there is history: it goes in the company's notes on first seeing the place, not in what is
      // seen there (doc/authoring/narratology.md (archived: docs-prune-2026-12-28)).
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
    return family ? `The ${family}s are the oldest family in ${s.name}.` : '';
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
    const k = Foundings.table.keeping[f.keeping], stock = this.stock(s, region), none = f.keeping === 'none';
    const work: PersonPart[] = f.keeping === 'inn' ? [['Profession', 'innkeeper']]
      : [['Background', k.background!], ['Offers', 'lodging', k.lodging![0] as string, k.lodging![1] as number]];
    return ModuleSource.person(this.made, { id: `${s.id}_innkeeper`, name: s.innkeeper,
      at: none ? `${s.id}_green` : `${s.id}_taproom`, parts: [['Role', Foundings.fill(k.role, this.words(s))],
        this.of(s, 'innkeeper', region), ...work, ['Peaceable'], ...this.pronoun(s, 'innkeeper', f),
        ['Sells', 'rations', stock.price, none ? Math.min(2, stock.stock) : stock.stock],
        ['Sells', 'torch', 1, none ? 1 : 3], ['Sells', 'candle', 1, none ? 2 : 4],
        ...s.size === 'hamlet' ? Outfitters.hamlet.map(([what, fee, n]) => ['Sells', what, fee, n] as PersonPart) : [],
        // And in the town near the village a life begins in, the wonders that come up out of the old places.
        ...Village.town(region) === s ? ReferenceSettlement.sells(ReferenceSettlement.chest) : []] });
  }
  // A townsperson made as a value, by the settlement writer (OR-8067).
  private static readonly made = { generator: 'settlement-writer', construct: 'Person' };
  // Only a town's priest has the learning to call the dead back, and keeps a copy of the old orders' glossary of the
  // old script, for whoever would read the makers' stones.
  private static priest(s: Settlement, f: Founding, region: Region): string[] {
    return ModuleSource.person(this.made, { id: `${s.id}_priest`, name: s.priest,
      at: f.holy === 'wayside' ? `${s.id}_green` : `${s.id}_shrine`, parts: [['Role', this.called(region, s)],
        this.of(s, 'priest', region), ['Profession', 'priest'], ['Peaceable'], ...this.pronoun(s, 'priest', f),
        ...s.size === 'town' ? [['Offers', 'raising', 'a raising of the dead', 150], ['Offers', 'restoring',
          'a restoration', 100], ['Sells', 'old_glossary', 80, 1]] as PersonPart[] : []] });
  }
  // The merchant a settlement's trade supports, with that kind of merchant's stock and what they will buy: in a shop,
  // or at their own door on the heart.
  private static merchant(s: Settlement, f: Founding, region: Region): string[] {
    const t = this.trade(s);
    const have = t.stock.map(([w]) => w);
    const wares = [...t.stock, ...RegionShops.wares(region, s, { trades: t.trades ?? [], have }),
      // A village's own chandler has its few ordinary things besides (see GeneralStores.village).
      ...Outfitters.needed(s) ? [] : GeneralStores.village(region, s, have)];
    const sells = wares.map(([what, fee, n]) => ['Sells', what, Herbals.fee(what, fee), n] as PersonPart);
    // A herbalist buys what is gathered wild besides (see Herbals).
    const buys = [...t.buys, ...t.profession === 'herbalist' ? Herbals.buys() : []]
      .map(([what, fee]) => ['Buys', what, fee] as PersonPart);
    // Every merchant deals in valuables too, as far as their purse goes: a town's goes further than a hamlet's.
    const purse = ({ town: 600, village: 120 } as Record<string, number>)[s.size] ?? 60;
    const role = f.selling === 'shop' ? t.role : Foundings.fill(Foundings.table.selling.door.role, { role: t.role });
    return SettlementWriter.purse(ModuleSource.person(this.made, { id: `${s.id}_merchant`, name: s.merchant,
      at: `${s.id}_${f.selling === 'shop' ? 'shop' : 'green'}`, parts: [['Role', role], this.of(s, 'merchant', region),
        ...t.profession ? [['Profession', t.profession] as PersonPart] : [], ['Peaceable'],
        ...this.pronoun(s, 'merchant', f), ...sells, ...buys] }),
    { who: `${s.id}_merchant`, coin: purse, generator: 'settlement-writer',
      deals: RegionShops.dealing(`${s.id}_merchant`, RegionShops.merchants[s.merchantType ?? 'chandler']) });
  }
  // A trader, and on the line after them their purse: they buy valuables, so far as it goes, and what they deal in
  // (each fact its value, on its one line: ModuleSource.sharing, OR-8067). As Kyr, the one line of the writer's it was;
  // as values, the person's line and the facts', counted with the newline between them (pad), so that a country's
  // files part where they did.
  static purse(person: string[], p: { who: string; coin: number; deals: readonly Change[]; generator: string;
    treasure?: false }):
    string[] {
    const provenance = { generator: p.generator, construct: 'Initially' };
    const facts = ModuleSource.sharing([...p.treasure === false ? [] : [ModuleSource.change('assert', 'buysValuables', p.who)],
      ModuleSource.set('purse', [p.who], p.coin), ModuleSource.set('quantity', [p.who, 'gold'], p.coin), ...p.deals]
      .map(initial => ({ initial, provenance })), true);
    return ModuleSource.asText ? [...person.slice(0, -1), `${person.at(-1)!}\n${facts}`] : [...person, facts];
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
  static pronoun(s: Settlement, role: 'innkeeper' | 'priest' | 'merchant', f: Founding): PersonPart[] {
    const said = this.said(s, role, f);
    return said ? [['Pronouns', said]] : [];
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
    const role = ReferenceSettlement.is(region, s) ? 'priest of the church of {cult}' : h.role;
    return this.titled(Foundings.fill(role, { ...this.words(s), cult: RegionFaith.cults(region)[i]!.name }),
      this.said(s, 'priest', f));
  }
  // A townsperson's people, as a Person says it.
  static of(s: Settlement, role: 'innkeeper' | 'priest' | 'merchant' | 'traveller', region: Region): PersonPart {
    // Whoever may be asked along is of the people who are hired (RegionRecruits.folk): the traveller, the reference
    // game's priest (TownStanding), and any other town's merchant (TownMerchant).
    const hired = role === 'traveller' || role === (ReferenceSettlement.is(region, s) ? 'priest' : 'merchant');
    return ['Ancestry', hired ? RegionRecruits.folk : s.people?.[role] ?? s.folk ?? region.ancestry];
  }
  // What a place of its size can spare: plenty in a town, a little in a hamlet, dearer (see Livelihoods.larder).
  static stock(s: Settlement, region: Region): { price: number; stock: number } {
    return Livelihoods.larder(s, region);
  }
}
