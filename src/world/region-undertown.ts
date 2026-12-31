import { MintSite } from './deep/mint';
import { DeepCountries } from './deep/deep-country';
import text from '../../data/generation/town/undertown.kyrt' with { type: 'text' };
import { KyrTemplates, type KyrSection } from './kyr-template';
import { ModuleSource } from './kyr-values';
import { Outfitters } from './outfitters';
import { SettlementWriter } from './settlement-writer';
import { DeepPurposes, type DeepPurpose } from './deep/deep-purposes';
import { DeepSites } from './deep/deep-sites';
import type { DeepLayout } from './deep/deep-layout';
import { DeepPlans, type DeepPlan } from './deep/deep-plan';
import { Foundings } from './founding';
import { RegionMarket } from './region-market';
import { StrategicAtlas } from './strategic-atlas';
import type { Region, Settlement, Site } from './region-writer';
import { RegionKey } from './region-key';
import { Histories } from './history/histories';
import { FamilyNames } from '../canon/family-names';
import { StoryPeople } from './story-people';
import below from '../../data/generation/town/below.kyrt' with { type: 'text' };
import vault from '../../data/generation/town/vault.kyrt' with { type: 'text' };
import notice from '../../data/generation/town/notice.kyrt' with { type: 'text' };
import folk from '../../data/generation/scenes/folk.json';
import { RegionRecruits } from './region-recruits';
import { Draw } from './land/draw';
import { Communities } from './community/community';
import { ReferenceSettlement } from './reference-settlement';
import { Village } from './village';
import { RegionGates } from './region-gates';
import { TownReturn } from './town-return';
import { RegionWoods } from './region-woods';
import { WoodsCounsel } from './deep/woods-counsel';
import { RegionWeather } from './region-weather';
import { TownTally } from './town-tally';
import { FirstDeep } from './deep/first-deep';
import { DeepWrong } from './deep/deep-wrong';
import { SettlementArchetypes } from './settlement-archetypes';

// What lies under the town the company begins in: an adventure a step from its door, with no journey to make first
// (the owner, 1 November: "we shouldn't have to explore to start an adventuring loop"). What it is, the rooms, the
// troubles, who pays and what they say, is the author's, in data/generation/town/undertown.kyrt; this chooses a
// trouble of each kind for the town, fills in the town, and nails up the notice that gathers what each trouble says
// of itself (the talk of it on the green had been lost under an arrival's news). Read, the notice is an aim for each.
export class RegionUndertown {
  static readonly template = KyrTemplates.parse(text);
  static readonly vault = KyrTemplates.parse(vault);
  static readonly notices = KyrTemplates.parse(notice);
  // fix: an option fixed for a group (see KyrTemplates.choose), by default the country's own (StrategicAtlas.fix).
  static lines(region: Region, s: Settlement, company = 3, fix = StrategicAtlas.fix(region, 'undertown')): string[] {
    // The reference game's town has no troubles under it, nor a notice of them: its old woods, and under them the deep
    // place, found there (see RegionWoods).
    if (ReferenceSettlement.is(region, s)) { return this.catacombs(region, s); }
    // Where each who pays is to be found (their own room, or the green), for the aim that says what is owed; and how
    // many of the first foes a trouble sets, for the company that takes it (M19-87).
    const t = s.id, standing = { merchant: SettlementWriter.standing(region, s, 'merchant'),
      priest: SettlementWriter.standing(region, s, 'priest'), innkeeper: SettlementWriter.standing(region, s, 'innkeeper') };
    const sections = this.chosen(region, s, fix)
      .filter(section => section.group !== 'glass' || !region.history || !this.purpose(region));
    const values = { ...this.values(t, s.name, company, standing), ratsbane: this.ratsbane(s),
      ...sections.some(x => x.group === 'hand') ? this.hand(region, t) : {} };
    return [...sections.flatMap(x => KyrTemplates.declared(x.lines, values, 'undertown')), ...this.catacombs(region, s),
      ...RegionMarket.home(region, s), ...this.notice(t, sections, values)];
  }
  // The name of whoever on the green would come along (OR-304: a joiner had been "the drover's lad" and nothing more),
  // of the town's people and drawn by the town alone, apart from the names the country's people have: {handhe} or
  // {handshe}, as the one drawn presents.
  static hand(region: Region, t: string): Record<'handhe' | 'handshe', string> {
    return this.named(`${RegionKey.of(region)}:${t}:hand`, StoryPeople.country(region));
  }
  // The names, drawn by a key alone (a laboratory's town has no country: scripts/laboratory.ts).
  static named(key: string, taken: string[] = []): Record<'handhe' | 'handshe', string> {
    const [he, she] = ['he', 'she'].map(as => FamilyNames.household({ key, people: 'human', roster: `${as}:hand`,
      taken }).hand!);
    return { handhe: he!, handshe: she! };
  }
  // How the company's life began, for the sections drawn only for one (who is on the green: "if fromdrove").
  static lives(region: Region): Record<string, string> { return region.origin ? { [`from${region.origin}`]: 'yes' } : {}; }
  // The values a town's undertown is written with (see lines): its id and name, how many of each foe for a company
  // of so many, and where each who pays stands.
  static values(t: string, town: string, company: number, standing: Record<'merchant' | 'priest' | 'innkeeper', string>)
    : Record<string, string> {
    return { t, town, glassat: `${t}_u_undercroft`, brood: company > 1 ? '2' : '1',
      // A pack of the small kind, and a pair of the middling: never one rat called the rats (the owner, 8 November).
      // A lone company's pack is two: three rats killed a lone first-level mage two times in three, the first job's
      // very fight (the owner, 15 November: "I died"; 33 % won against three, 65 % against two).
      // A lone company's are the SRD's own rat (rat/cellar: one hit point, a bite of 1d3-4), since a beast strikes at
      // the SRD's rate: the runts of 1d3 won 30 fights in 100 against the weir life's lone mage, who had won 88.
      pack: company > 1 ? '5' : '2', pair: company > 1 ? '3' : '2', runts: company > 1 ? '' : ' Variant cellar.',
      // And what the merchant says of them: "a whole nest" had been two rats of one hit point (cold play 5, CL-37).
      nestof: company > 1 ? 'a whole nest of them' : 'a couple of them at the least',
      // Nor one spider called the spiders (review A's "the spiders in the old workings lies dead").
      spiders: company > 1 ? 'the spiders' : 'the spider',
      // Nor one rat of the old ways' called the rats ("The rats in the charnel passage darts at your ankles",
      // OR-12526), nor one of the yard's dead the dead.
      rats: company > 1 ? 'the rats' : 'the rat', ratsrole: company > 1 ? 'rats' : 'a rat',
      deadman: company > 1 ? '' : ' man', hungryrole: company > 1 ? 'dead things' : 'a dead thing',
      // Nor one bone-picker called the bone-pickers (the yard's second cause).
      wolves: company > 1 ? 'the wolves' : 'the wolf', wolfrole: company > 1 ? 'lean wolves that follow'
        : 'a lean wolf that follows',
      pickers: company > 1 ? 'the bone-pickers' : 'the bone-picker', picker: company > 1
        ? 'grey things from below the charnel stairs that eat' : 'a grey thing from below the charnel stairs that eats',
      webbed: company > 1
        ? 'cave spiders the size of dogs, that have' : 'a cave spider the size of a dog, that has',
      merchantat: standing.merchant, priestat: standing.priest, innkeeperat: standing.innkeeper };
  }
  // What the merchant says of ratsbane for the corn-store's rats, by where it is had in the town: their own shelf,
  // the chandlery's, or nowhere, when nothing is said of it (cold play 5's 12: "lay ratsbane… It wants a night", with
  // none to be had in a town whose merchant did not keep it).
  static ratsbane(s: Settlement): string {
    if (this.bane(SettlementWriter.trade(s).stock)) {
      return " And, looking you over: 'I've ratsbane on the shelf, if you'd sooner not be bitten. Lay it where they "
        + "come up. It wants a night.'";
    }
    if (Outfitters.needed(s) && this.bane(Outfitters.kit)) {
      return " And, looking you over: 'Or there's ratsbane at the chandler's, if you'd sooner not be bitten. It wants a night.'";
    }
    return '';
  }
  private static bane(stock: [string, number, number][]): boolean { return stock.some(([what]) => what === 'ratsbane'); }
  // Whether the town has a notice of its troubles on the green (see notice): one of its troubles says itself there.
  static noticed(region: Region, s: Settlement): boolean {
    return !ReferenceSettlement.is(region, s) && this.chosen(region, s).some(x => x.said.length > 0);
  }
  // The troubles drawn for a town, each a section of the template.
  private static chosen(region: Region, s: Settlement, fix = StrategicAtlas.fix(region, 'undertown')): KyrSection[] {
    return KyrTemplates.choose(this.template, `${RegionKey.of(region)}:${s.id}:undertown`, this.lives(region), fix);
  }
  // The calling of the hand on the green, who would come along, where the town has one (TownHires counts them first).
  static handed(region: Region, s: Settlement): string[] {
    const lines = this.chosen(region, s).filter(x => x.group === 'hand').flatMap(x => x.lines);
    return lines.flatMap(l => /\bCalling (\w+)\./.exec(l)?.[1] ?? []);
  }
  // Which of these rooms the town's troubles have under it, by their own names, read from the troubles drawn: no line
  // is written (OR-7850: the town's whole undertown, its deep place with it, had been written to be searched).
  static rooms(region: Region, s: Settlement, names: readonly string[]): string[] {
    const lines = this.chosen(region, s).flatMap(x => x.lines);
    return names.filter(n => lines.some(l => l.trimStart().startsWith(`Place {t}_u_${n} `)));
  }
  // The notice on the green that gathers what each trouble chosen says of itself; read, a lead in the Notes, and each
  // job an aim only when the one who gives it is asked (HP-01). Its Kyr is the author's (data/generation/town/
  // notice.kyrt; OR-2560), given what it says and of whom.
  static notice(t: string, sections: KyrSection[], values: Record<string, string>): string[] {
    const troubles = sections.filter(x => x.said.length), notice = `${t}_u_notice`;
    const givers = this.givers(t, troubles);
    const open = troubles.map(x => `able(${t}_u_${x.option})`).join(' or ');
    if (!open) { return []; }
    const said = KyrTemplates.fill([`A notice on the post by the well, in ${troubles.length === 3 ? 'three' : 'several'}`
      + ` hands. ${troubles.flatMap(x => x.said).join(' ')}`], values)[0]!;
    const paid = troubles.map(x => `${t}_u_paid(${t}_u_${x.option}_job)`).join(' and ');
    const told = givers.map(g => ` Assert toldMatter(${g}, actor).`).join('');
    return [...this.posted('notice', { t, notice, said: JSON.stringify(said), open, told }),
      ...givers.flatMap(giver => this.posted('asked', { notice, giver })),
      ...this.unasked(notice, troubles, { ...values, t }), ...this.posted('spent', { notice, paid })];
  }
  // Till a first job is taken, the first of them there is yet is the aim: whom to ask, and where. After it the jobs'
  // own aims lead, and what they open below (a next one off the notice had called a company up from under the town).
  private static unasked(notice: string, troubles: KyrSection[], values: Record<string, string>): string[] {
    const t = values.t!, jobs = troubles.flatMap(x => {
      const id = `${t}_u_${x.option}`, asked = this.asking(x);
      // Short enough for the row that takes it up: "the rats in the corn-store" are the rats (AimSaid.room).
      return asked ? [{ id, giver: `${t}${asked.by}`, at: values[`${asked.by.slice(1)}at`]!,
        ask: asked.words.replaceAll('{t}', t).replace(/ (?:in|under) the .+$/, '') }] : [];
    });
    const asked = jobs.map(j => `${t}_u_given(${j.id}_job) or ${t}_u_done(${j.id}_job)`).join(' or ');
    return jobs.flatMap((j, i) => this.posted('unasked', { ...j, notice, asked,
      free: [`able(${j.id})`, ...jobs.slice(0, i).map(b => `not able(${b.id})`)].join(' and ') }));
  }
  // A group of the notice's template filled: the notice itself, one who is asked of it, or its spending.
  private static posted(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.notices, group, values, 'undertown notice');
  }
  // The topic a trouble's job is asked for by: whom it is with, and its words.
  private static asking(x: KyrSection): { by: string; words: string } | undefined {
    const ask = new RegExp(`Topic \\{t\\}_u_${x.option}_job_ask with \\{t\\}(_\\w+) "([^"]+)"`);
    const at = x.lines.map(l => ask.exec(l)).find(Boolean);
    return at ? { by: at[1]!, words: at[2]! } : undefined;
  }
  // Who each job on the notice is asked of: its giver, the one its _job_ask topic is with.
  private static givers(t: string, troubles: KyrSection[]): string[] {
    const givers = new Set<string>();
    for (const x of troubles) {
      const by = this.asking(x)?.by;
      if (by) { givers.add(`${t}${by}`); }
    }
    return [...givers];
  }
  // Under the vault, behind its keeper's chair, a stair down into what the town was built over: the barrow of the
  // country's first dead, three levels more (the passage-grave, the halls of the dead, the king's grave), written by
  // the deep sites' own generator from what they were for (data/generation/deep/barrow.json), with its keeper, its
  // dead, its treasure and its way out (the owner, 2 November: the catacombs beneath the church at least four levels
  // deep, more fights and treasure than can be carried out in one go).
  // What the town is built over: the barrow's purpose, or, where the country's own deep work is a barrow, the next of
  // the deep purposes it is not. Under the old woods beside the reference game's town, drawn from the repertoire by
  // the world's seed (FirstDeep, OR-7353).
  static art(region: Region): string {
    const taken = region.sites.find(x => x.work?.deep)?.work?.art;
    return ReferenceSettlement.of(region) ? FirstDeep.of(region)
      : ['bone', ...DeepPurposes.order].find(a => a !== taken)!;
  }
  // What the town is built over, as told beside it: the purpose in its archetype's words where the town is the
  // reference game's (the headland's, not the woods', for the coast: SettlementArchetypes.dress).
  // under: the settlement it lies under. Only the reference game's own is wronged by it (DeepWrong): the country's town
  // has the same makers' work with nothing taken out of it, and nobody there to ask for a thing back.
  static purpose(region: Region, under?: Settlement): DeepPurpose | undefined {
    const purpose = DeepPurposes.of(this.art(region)), village = ReferenceSettlement.of(region);
    if (!purpose || !village) { return purpose; }
    // And under a country it was not written for, its first level holds the country's own (DeepCountries).
    const dressed = DeepCountries.dress(SettlementArchetypes.dress(purpose, ReferenceSettlement.archetype(region)),
      region.terrain);
    return under && !ReferenceSettlement.is(region, under) ? dressed : DeepWrong.dress(dressed, village.name);
  }
  // The makers of what the town is built over (or the woods beside it are), as the country's history has them.
  static makers(region: Region): NonNullable<Region['history']>['makers'][number] {
    return Histories.of(region.history!, this.art(region), region.world ?? RegionKey.of(region));
  }
  // What is known of them where the country's history has them not: told beside the woods they lie under, and the
  // country's to give, as its own makers' is (an order's errand asks for it: ReferenceOrigins).
  static unwritten(region: Region): { id: string; text: string }[] {
    const makers = region.history && ReferenceSettlement.of(region) ? this.makers(region) : undefined;
    return !makers || region.history!.makers.includes(makers) ? [] : Histories.told(makers);
  }
  // What the deep place is called: called and kinded as what it is (the Delvers' mine under a town had been "the old
  // dead", a barrow: SI-02), under the old woods where the town is the reference game's; and named as it is seen, a
  // barrow, never "the old dead" (a place that read as walking into corpses: OR-2760).
  static called(region: Region, s: Settlement): string {
    const plan = this.purpose(region, s)?.plan;
    return (ReferenceSettlement.is(region, s) ? plan?.wooded ?? 'the barrow under the old woods'
      : plan?.buried ?? 'the barrow under {town}').replace('{town}', s.name);
  }
  // The way into the deep under the town: its first level's mouth, and the room the mouth opens on (DeepSites.entry).
  static entry(region: Region, s: Settlement): { mouth: string; in: string } | undefined {
    const purpose = this.purpose(region, s);
    return purpose && region.history ? DeepSites.entry(region, `${s.id}_ud`, purpose, ReferenceSettlement.is(region, s))
      : undefined;
  }
  // The deep's vent under the woods, the room its second door comes down into (RegionWoods' `top`), where it has one:
  // its id, and the fact of finding it, which opens it from either side (OR-7353).
  static vent(region: Region, s: Settlement): string | undefined {
    const purpose = this.purpose(region, s);
    if (!purpose?.woods || !ReferenceSettlement.is(region, s)) { return undefined; }
    const site: Site = { id: `${s.id}_ud`, kind: purpose.plan.kind, name: this.called(region, s), hours: 0 };
    const laid = DeepSites.laid(region, site, { purpose, wooded: true });
    return DeepSites.beside(laid.purpose, laid.layout).vent;
  }
  // The far room of its first level (depths), which the way on goes by.
  static far(region: Region, s: Settlement): string | undefined {
    const purpose = this.purpose(region, s);
    if (!purpose || !region.history) { return undefined; }
    const site: Site = { id: `${s.id}_ud`, kind: purpose.plan.kind, name: this.called(region, s), hours: 0 };
    const { layout } = DeepSites.laid(region, site, { purpose, wooded: ReferenceSettlement.is(region, s) });
    return this.depths(layout).first;
  }
  // The room its prize lies in, at the bottom.
  static heart(region: Region, s: Settlement): string | undefined {
    const purpose = this.purpose(region, s);
    if (!purpose) { return undefined; }
    const site: Site = { id: `${s.id}_ud`, kind: purpose.plan.kind, name: this.called(region, s), hours: 0 };
    const { layout } = DeepSites.laid(region, site, { purpose, wooded: ReferenceSettlement.is(region, s) });
    return DeepPlans.kept(layout).heart.id;
  }
  private static catacombs(region: Region, s: Settlement): string[] {
    const purpose = this.purpose(region, s), taken = region.sites.find(x => x.work?.deep);
    const history = region.history;
    if (!purpose || !history) { return []; }
    const t = s.id, w = `${t}_ud`, makers = this.makers(region);
    // What they called themselves is cut over their door; who they were is said by the name the living have for them
    // ("set in a row once by Terratumulo" was nobody the ear had met: OR-11198).
    const old = makers.self.name ?? makers.epithet, k = history.successors;
    const wooded = ReferenceSettlement.is(region, s), name = this.called(region, s);
    const site: Site = { id: w, kind: purpose.plan.kind, name, hours: 0 };
    // Under the old woods, the makers' marks at its door, read, tell who they were (the brothers' errand there).
    const marked: Record<string, string> = wooded ? { makersfact: `history_${makers.art}`, craft: makers.craft,
      belief: makers.belief, heard: `knows(actor, ${t}_wood_door)` } : {};
    const values = { w, name: site.name, old, oldup: old.toUpperCase(), land: t, kingdom: k.name,
      ...marked,
      kingdomup: k.name.toUpperCase(), kingdomkind: k.kind, fallen: k.fallen, fate: makers.fate, town: t,
      townname: s.name,
      keeper: `${t}_innkeeper`, priest: `${t}_priest`, merchant: `${t}_merchant`, holy: Foundings.holyPlace(region, s),
      where: ReferenceSettlement.is(region, s) ? `under ${ReferenceSettlement.archetype(region).words.wild} above ${s.name}` : `under ${s.name}`, keeperat: SettlementWriter.standing(region, s, 'innkeeper') };
    // What a site placed in the country has from being placed (see RegionSites): that it is named, and found. It
    // lies within the town, under it, so that going down into it is going in, not a journey across the country.
    const plan = DeepSites.plan(region, site, { purpose, wooded });
    const deep = DeepSites.lines(region, site, { purpose, values, rivals: false, buried: s.name, wooded, plan,
      tally: { town: t, fee: TownTally.fee.bind(TownTally) } })
      .filter(l => !(taken && /^\s*Measure deepWater/.test(ModuleSource.text([l])[0]!)));
    // Under the woods, the way up to the stones drawn for the world, and the deep's second door off it (its vent).
    const beside = DeepSites.beside(plan.purpose, plan.layout), depths = this.depths(plan.layout);
    const dreams = { t, innkeeperat: values.keeperat, glassat: depths.first! };
    const first = this.onward(region, s, plan);
    return [...wooded ? RegionWoods.lines(s, { w, site: site.name, old: makers.epithet,
      approach: FirstDeep.approach(region),
      archetype: ReferenceSettlement.archetype(region), smith: `${s.id}_smith`,
      ...beside.vent && purpose.woods ? { vent: beside.vent, words: purpose.woods } : {},
      ...region.calendar ? { sky: RegionWeather.kinds(region, region.calendar) } : {} })
      : this.vaulted(s, { w, site: site.name }),
      // And the first way down to it, under the church of the village beside them (OR-13290).
      ...wooded ? [...Village.crypt(region, s, { w, site: site.name }),
        ...Village.under(region, s, w, { bands: plan.bands, first, niche: DeepPlans.niche(plan) }),
        ...Village.promise(s, w, first),
        ...DeepWrong.lines(s, { w, site: site.name,
        wild: DeepWrong.wild(region), purpose, layout: plan.layout, last: depths.last! })] : [],
      // The measures every deep site declares are the country's already when it has one of its own.
      ...deep, ...(wooded ? this.unwritten(region) : [])
        .flatMap(f => ModuleSource.discovery({ generator: 'region-undertown', construct: 'history' }, f)),
      ...wooded ? this.mint(region, s) : [],
      ...KyrTemplates.group(this.template, 'glass', dreams, 'undertown'),
      ...wooded ? KyrTemplates.group(this.template, 'dragon', dreams, 'undertown') : [],
      // What the shrine-keeper can say of each depth below the first, once the company has been above it.
      ...wooded ? WoodsCounsel.lines({ t, w, priest: `${t}_priest` }, plan, x => DeepSites.defenses(x))
        : [],
      ...this.below(region, s, { w, site: site.name, deep: { ...beside,
        ...depths, ...wooded && purpose.wrong ? { wronged: 'yes' } : {},
        house: wooded ? `${t}_taproom` : SettlementWriter.standing(region, s, 'innkeeper') } }),
      ...this.tally(region, s, { site, plan, wooded })];
  }
  // The first adventure the town leads to, where its return has the leads (TownReturn.lines: a deep of two levels).
  private static onward(region: Region, s: Settlement, { layout }: DeepPlan) {
    return ReferenceSettlement.is(region, s) && TownReturn.stair({ layout }) ? RegionGates.first(region, s) : undefined;
  }
  // The Mint, off the road by the country's town, which is found from that town's inn, and whose work goes to the
  // village (DR-510: it had been found from the first town's own fire).
  private static mint(region: Region, s: Settlement): string[] {
    const town = Village.town(region), by = town ?? s, provenance = { generator: 'mint', construct: 'Initially' };
    return [...by.cell === undefined ? [] : [ModuleSource.asserted(provenance, 'mint_known', `t${by.cell}`)],
      ...MintSite.lines(by, town ? s : MintSite.neighbour(region), `${region.world}:${RegionKey.town(region, s)}`)];
  }
  // Where the town's tally-board hangs, and its Company meets: its keeper's own room; none where nothing lies under it.
  static board(region: Region, s: Settlement): string | undefined {
    if (!this.purpose(region, s) || !region.history) { return undefined; }
    return ReferenceSettlement.is(region, s) ? `${s.id}_taproom` : SettlementWriter.standing(region, s, 'innkeeper');
  }
  // The town's tally-board and its Company: work that always pays, all of it down in the deep (TownTally).
  private static tally(region: Region, s: Settlement,
    at: { site: Site; plan: DeepPlan; wooded: boolean }): string[] {
    const t = s.id, key = `${RegionKey.of(region)}:${t}:tally`, { layout } = at.plan;
    const lost = this.named(`${key}:lost`, StoryPeople.country(region));
    const party = this.named(`${key}:overdue`, [...StoryPeople.country(region), lost.handhe, lost.handshe]);
    const { folk } = RegionRecruits;
    return TownTally.lines({ t, town: s.name, key, site: at.site.name, wooded: at.wooded,
      ...at.wooded ? { witness: ReferenceSettlement.archetype(region).words.witness } : {}, keeper: `${t}_innkeeper`,
      keeperName: s.innkeeper, house: this.board(region, s)!,
      priest: `${t}_priest`, priestName: s.priest, merchant: `${t}_merchant`, merchantName: s.merchant,
      ledge: at.site.id, layout, bands: TownTally.bands(at.plan),
      lost: new Draw(`${key}:lostas`).chance(0.5) ? [lost.handshe, lost.handhe] : [lost.handhe, lost.handshe],
      overdue: { lost: party.handhe, hand: party.handshe, folk, calling: RegionRecruits.fighting(folk),
        undead: DeepSites.undead.bind(DeepSites), veteran: { name: this.elder(party.handshe), he: false } },
      leads: ReferenceSettlement.is(region, s) ? RegionGates.leads(region, s) : [] });
  }
  // The Company's old hand (OR-5443): the elder of its hand's family, Old and the family's name ("Old Pendle"), so
  // that no given name is drawn that a story's people, drawn apart from every name the country holds, would then go
  // without (a drover's son in kite had become another man).
  private static elder(hand: string): string {
    const family = hand.split(' ').slice(1).join(' ');
    return `Old ${family || hand}`;
  }
  // The way down from the vault under the town, past its keeper (the undertown's own: see catacombs).
  // Its Kyr is the author's (data/generation/town/vault.kyrt; OR-2560).
  private static vaulted(s: Settlement, at: { w: string; site: string }): string[] {
    return KyrTemplates.group(this.vault, 'vault', { t: s.id, w: at.w, town: s.name, site: at.site }, 'undertown vault');
  }
  static readonly ledge = KyrTemplates.parse(below);
  // Where the ledge's companion's own matter lies below (OR-7452): the far room of the first level ({first}) and of the
  // last ({last}), each the room furthest along its level from the way in, as the tally's marks are.
  private static depths({ levels }: DeepLayout): Record<string, string> {
    const last = levels.at(-1)!;
    return { first: this.farthest(levels[0]!.rooms), last: last.shape?.to ?? this.farthest(last.rooms) };
  }
  private static farthest(rooms: { id: string; x: number; y: number }[]): string {
    return [...rooms].sort((a, b) => b.x - a.x || a.y - b.y)[0]!.id;
  }
  // The stair below the vault made ready to go on from (data/generation/town/below.kyrt): what an earlier party left
  // on its ledge, and someone waiting there who would come down for a fee (OR-311).
  // Its template chosen and filled with the deep place's purpose and rooms beside the ledge's own values, so that a
  // section may be written for a purpose ("if barrow") and name its rooms ({vent}).
  private static below(region: Region, s: Settlement,
    at: { w: string; site: string; deep: Record<string, string> }): string[] {
    const key = `${RegionKey.of(region)}:${s.id}:below`, draw = new Draw(key), ancestry = s.folk ?? region.ancestry;
    const pronoun = draw.pick(['she', 'he']), given = folk.given as unknown as Record<string, Record<string, string[]>>;
    const name = Communities.distinct((given[ancestry] ?? given.human!)[pronoun] ?? given.human!.she!, ancestry,
      // Apart from every name the country's people have, its stories' and the hand on the green's too (as OR-304's
      // captive is): the one on the ledge had drawn a name a story's person or another of the town already had.
      { draw, taken: new Set([...Communities.everyone(region), ...StoryPeople.country(region),
        ...Object.values(this.hand(region, s.id))]), reserved: region.reserved });
    const calling = RegionRecruits.fighting(ancestry);
    const values = { ...at.deep, w: at.w, site: at.site, name, he: pronoun, his: pronoun === 'she' ? 'her' : 'his',
      him: pronoun === 'she' ? 'her' : 'him', calling, fee: '6', town: s.name, t: s.id,
      // Named among their own people; and of the people who are hired.
      folk: RegionRecruits.folk };
    return KyrTemplates.choose(this.ledge, key, values)
      .flatMap(x => KyrTemplates.declared(x.lines, values, 'undertown below'));
  }
}
