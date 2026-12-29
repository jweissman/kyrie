import { CountryDesigns, type CountryDesign } from '../../src/world/country-design';
import type { Memorial } from '../../src/memorial';
import sky from '../../data/imbar/sky.json';
import partyExamples from '../../data/campaigns/companies.json';
import { Canon } from '../../src/canon/canon';
import { Rolls } from '../../src/rules/rolls';
import { Content } from '../../src/content';
import { Overlays } from '../../src/overlays';
import { CompanyPreview } from '../../src/presentation/company-preview';
import { WorldDrawings } from '../../src/world/world-drawings';
import { WorldAssembler } from '../../src/world/world-assembler';
import { DrawnWorld } from '../../src/composition/drawn-world';
import type { BundleSource } from '../../src/campaign/bundle-source';
import type { CountryCache } from '../../src/campaign/country-cache';
import { ModuleBundle, type CampaignManifest } from '../../src/campaign/module-bundle';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { Scenarios } from '../scenarios';
import { Origins } from '../../src/world/origins';
import type { Catalog, CompanyView, Member, Setting } from '../../src/creation/protocol';
import { CreationPerks } from '../../src/creation/creation-perks';
import { CreationLoadouts } from './creation-loadouts';
import { Standings } from '../../src/world/standings';
import { Traits } from '../../src/ports/traits';
import { CreatureSchema } from '../../src/creature';
import { CharacterSheets } from '../../src/presentation/character-sheet';
import { Fighting } from '../../src/rules/fighting';
import { Creation as RulesCreation } from '../../src/rules/creation';
import { ItemCatalog } from '../../src/item-catalog';
import { Sentences } from '../../src/presentation/sentences';
import { MechanicsText } from '../../src/presentation/mechanics-text';
import { PerkText } from '../../src/presentation/perk-text';
import { Checks } from '../../src/rules/checks';
import type { Trait } from '../../src/rules/catalog-schema';
import { ProtagonistNames } from '../../src/world/protagonist-names';
import { StoryPeople } from '../../src/world/story-people';
import { FirstSpells } from '../../src/creation/first-spells';
import { CardLines } from '../../src/creation/card-lines';
import { ReferenceCatalog } from './reference-catalog';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { CreationArcana } from './creation-arcana';
import { StockOpenings } from '../../src/world/stock-openings';
import { ParsePack } from './parse-pack';

// The catalog as the site's build computed it (SiteBuild.engine), where it was built with one: what there is to choose
// from is the engine's content alone, and computing it in the browser had been a quarter of a second of the worker's
// start, before the title's first question could be answered (OR-1138).
declare const KYRIE_CATALOG: string | undefined;

// The engine's side of forming a company: what there is to choose from, what a campaign asks of the company, a
// generated region drawn for it, and what a draft company would bring.
export class Creation {
  static readonly generated = 'world';
  // What there is to choose from: as the build computed it (see KYRIE_CATALOG), else computed at its first asking and
  // read anew at each, as the build's is. It is a third of a second to compute, and the terminal and the specs that
  // make a life had it computed at every asking, some eighty times in the small lane (OR-13306).
  private static words?: string;
  static catalog(): Catalog {
    return JSON.parse(typeof KYRIE_CATALOG === 'string' ? KYRIE_CATALOG
      : this.words ??= JSON.stringify(this.computed())) as Catalog;
  }
  static computed(): Catalog {
    const companies = (partyExamples as { companies: Catalog['presets'] }).companies;
    const backgrounds = Object.keys(Overlays.catalog).filter(id => Overlays.has(id, 'background'));
    return {
      ancestries: (Content.playableRaces as string[]).map(id => this.ancestry(id)),
      // And the callings a standing takes in place of the heroic ones (the aristocrat's noble), asked only of it.
      callings: [...new Set([...Content.playableClasses as string[], ...Standings.all.flatMap(x => x.calling ?? [])])]
        .map(id => this.calling(id)),
      qualities: CreatureSchema.attributes.map(id => ({ id, name: CharacterSheets.names[id],
        rests: CharacterSheets.rests[id] })),
      worth: Array.from({ length: 31 }, (_, score) => score ? Fighting.statMod(score) : 0),
      backgrounds: backgrounds.map(id => this.trade(id))
        .sort((a, b) => a.name.localeCompare(b.name)),
      // Each kind of background, and what the skill its people know is for.
      kinds: Object.entries(Canon.backgroundKinds).map(([id, k]) => ({ id, name: k.name,
        ...k.asks ? { asks: k.asks } : {}, ...k.life ? { life: k.life } : {},
        does: (k.skills ?? []).map(s => Creation.does(s)).join(' '),
        entry: ReferenceCatalog.kind(id), ...Creation.difficult(k.difficult) })),
      presets: companies.map(c => ({ ...c, members: structuredClone(c.members) })),
      signs: sky.signs.map(s => ({ ...structuredClone(s), gifts: s.gifts.map(g => Creation.skyGift(g)),
        entry: ReferenceCatalog.entry(`sign:${s.id}`) })),
      perks: [...CreationPerks.offered.map(([id, family]) => ({ id, name: Traits.of(id)?.name ?? id,
        line: Traits.of(id)?.description ?? '', family, buys: Creation.buys(Traits.of(id)),
        gives: Creation.gives(Traits.of(id)),
        ...Creation.difficult((Traits.of(id) as { difficult?: string } | undefined)?.difficult),
        ...StockOpenings.perks[id] ? { begins: StockOpenings.perks[id] } : {} })), ...CreationLoadouts.rows()],
      cards: CreationArcana.cards(),
      // The standings a life may begin in (Standings), as the setting offers them.
      standings: Standings.all.map(x => ({ id: x.id, name: x.name, line: x.line, say: x.say,
        facts: x.facts.map(([h, v]) => [h, v] as [string, string]), ...Creation.inHand(x.kit),
        ...x.calling ? { calling: x.calling } : {}, ...Creation.difficult(x.difficult) })),
      campaigns: [...Scenarios.list.map(s => ({ id: s.manifest, title: s.title, note: s.note, detail: s.detail,
        seed: s.seed, ...s.recommended ? { recommended: true } : {}, ...s.world ? { standalone: s.world } : {} })),
      { id: this.generated, title: 'A generated region', seed: 'thorn',
        note: 'Deem draws a region (its towns, people, faith and wild places) and the assembler sets adventures in it.',
        detail: 'Three settlements and three adventures' }],
    };
  }
  // What a standing's own kit puts in hand (Standings.kit), by the name it has in play: told as a knife from words kept
  // apart from the kit, the commoner's was a dagger in the pack and in the first blow (OR-12644).
  private static inHand(kit?: readonly string[]): { carries?: string } {
    return kit?.[0] ? { carries: ItemCatalog.canon.get(kit[0]).name.toLowerCase() } : {};
  }
  // A people as creation offers it: its words, the callings it follows and the ways shut to it, its qualities and its
  // gifts by birth, and why it is a difficult choice where it is one.
  private static ancestry(id: string): Catalog['ancestries'][number] {
    const a = Canon.ancestries[id];
    return { id, name: a?.name ?? id, text: a?.description ?? '', line: CardLines.line(id),
      callings: (Content.playableClasses as string[]).filter(c => a?.classes.includes(c) ?? true),
      forbids: [...a?.forbiddenTraits ?? []], qualities: { ...a?.attributes ?? {} } as Record<string, number>,
      gifts: this.gifts(id), entry: ReferenceCatalog.entry(`ancestry:${id}`), ...Creation.difficult(a?.difficult) };
  }
  // A trade as creation offers it: what it brings, its qualities, what it puts in the purse (in the purse's coin,
  // OR-257: its gold pieces had been said, 70 gold) and carries, the calling it is kept for, its words by who one is;
  // and whether it is magical, and why it is a difficult choice, where it is either.
  private static trade(id: string): Catalog['backgrounds'][number] {
    const b = Canon.backgrounds[id];
    return { id, name: Overlays.get(id).name, kind: b?.kind ?? '', text: this.brings(id),
      qualities: { ...b?.attributes ?? {} } as Record<string, number>, coin: Overlays.coins(Overlays.get(id)),
      gear: (b?.gear ?? []).map(g => ItemCatalog.canon.definition(g)?.name.toLowerCase() ?? g),
      ...b?.requiredClass ? { calling: b.requiredClass } : {}, ...b?.forms ? { forms: b.forms } : {},
      ...b?.mystical ? { mystical: true as const } : {}, ...Creation.difficult(b?.difficult) };
  }
  private static calling(id: string): Catalog['callings'][number] {
    const c = Canon.classes[Canon.resolve('classes', id)];
    const braces = c?.abilities.includes('set_spear') ? 1
      : c?.features?.find(f => f.abilities?.includes('set_spear'))?.level;
    return { id, name: c?.name ?? id, text: c?.practice ?? c?.description ?? '', line: CardLines.line(id),
      ...c?.mystical ? { mystical: true as const } : {},
      ...CardLines.trades[id] ? { trade: CardLines.trades[id] } : {},
      specializations: (c?.specializations ?? []).map(t => this.specialization(id, t)),
      qualities: { ...c?.attributes ?? {} } as Record<string, number>,
      goodSaves: c?.goodSaves, hitDie: c?.hitDie ?? 4, armour: this.armour(id),
      skills: (c?.skills ?? []).map(k => Creation.skill(k)?.name ?? k),
      ...c?.spellcasting ? { casts: c.spellcasting.attribute } : {},
      ...braces ? { braces } : {},
      entry: ReferenceCatalog.entry(`class:${id}`), weapons: this.arms(id), ...this.figure(id) };
  }
  // A calling's small figure and its emblem, where the setting draws them (data/origins/making.json's figures and
  // emblems).
  private static figure(id: string): Pick<Catalog['callings'][number], 'figure' | 'art'> {
    const figure = ReferenceSettlement.figure(id), art = ReferenceSettlement.emblem(id);
    return { ...figure ? { figure } : {}, ...art ? { art } : {} };
  }
  // A school, a god's domain or a way: a school by its name without "Specialist" and its specialist ("Abjurer"), a
  // domain by its own name ("Life", not "Vitalist", which is its clerics' title), a way by its name, with a sentence
  // of its own and its rules in plain words; and, for one that casts, the spells it sets out knowing and the picks
  // among them (see FirstSpells).
  private static specialization(calling: string, id: string): Catalog['callings'][number]['specializations'][number] {
    const t = Canon.traits[id], own = FirstSpells.own(calling), access = t?.spellAccess;
    const named = (t?.name ?? id).replace(/ Specialist$/, ''), domain = access?.domain && Creation.upper(access.domain);
    const of = Canon.classes[Canon.resolve('classes', calling)], callingName = (of?.name ?? calling).toLowerCase();
    const picks = access ? FirstSpells.picks(id, own) : [];
    const way = { name: access?.focus ?? (domain || named), text: CardLines.sentences[id] ?? t?.description ?? '',
      ...access?.subschool ? { minor: true as const, mastery: Content.ability(access.lessons![9]!)!.name } : {},
      line: access?.focus ? named : CardLines.line(id),
      of: access?.domain ?? access?.school ?? access?.focus?.toLowerCase() ?? t?.discipline ?? '',
      rules: [...CardLines.plain([...MechanicsText.modifiers(t?.modifiers ?? {}), ...(t?.perks ?? [])
        // What a gift gives beside its modifiers (Toughness's hit points, a wise eye's searching).
        .filter(p => p.bonuses).map(p => PerkText.of({ ...p, modifiers: {} }).replace(`${p.name}: `, '').replace(/\.$/, ''))]),
      ...this.powers(t)] };
    const who = access?.focus ? { title: named, who: named.toLowerCase() } : domain ? { title: named, who: `${callingName} of ${domain}` }
      : access || t?.discipline ? { title: Creation.upper(id), who: id }
        : { who: `${callingName}, ${CardLines.manners[id] ?? named.toLowerCase()}` };
    // A way that is a difficult choice, by its calling's word for it (the mage's necromancy, the cleric's darkness).
    return { id, ...way, ...who, entry: ReferenceCatalog.entry(`trait:${id}`), ...Creation.difficult(of?.difficult?.[id]),
      ...access ? { picks, spells: FirstSpells.shown(id, own, picks), first: FirstSpells.first(id, own) } : {} };
  }
  // A mind's art's power known, as the rules say it ("Empathy: The feeling under what someone says … Costs 1 power
  // point."): a psion's discipline gives one (the 3.5 SRD's seer and telepath, OR-2440).
  private static powers(t: Trait | undefined): string[] {
    if (!t?.discipline) { return []; }
    return (t.grants?.abilities ?? []).flatMap(id => Content.abilities.filter(a => a.id === id))
      .map(a => `${a.name}: ${MechanicsText.full(a)}`);
  }
  // A gift of the sky as creation offers it: its name, its sentence, and its rule as the reference says it.
  private static skyGift(id: string): Catalog['signs'][number]['gifts'][number] {
    const t = Canon.traits[id];
    return { id, name: t?.name ?? id, text: t?.description ?? '',
      does: ReferenceCatalog.gift(id).slice((t?.name ?? id).length + 2) };
  }
  private static upper(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
  // Why an entry is a difficult choice, where the catalog says it is one (CardDraw).
  private static difficult(why?: string): { difficult?: string } { return why ? { difficult: why } : {}; }
  // The weapons a protagonist of a calling may set out with: its own, and every ordinary weapon of the kinds and
  // weights it is trained to (a warrior, any), each with what it is by the rules. Not a treasure or a thing of one
  // adventure (the Wardens' blade, the longsword of flames): those are found.
  static arms(calling: string): Catalog['callings'][number]['weapons'] {
    const c = Canon.classes[Canon.resolve('classes', calling)], own = c?.weapons ?? [];
    return ItemCatalog.canon.definitions.map(id => [id, ItemCatalog.canon.definition(id)!] as const)
      .filter(([id, i]) => i.weapon && !i.weapon.natural && i.slot === 'weapon'
      && (own.includes(id) || (/^weapon:/.test(i.source.orsino ?? '')
        && RulesCreation.canEquip(ItemCatalog.canon, { classId: calling }, id))))
      .map(([id, i]) => ({ id, name: i.name, damage: i.weapon!.damage, type: i.weapon!.type, kind: i.weapon!.kind ?? '',
        weight: i.weapon!.weight ?? '', missile: i.weapon!.missile === true, ...i.weapon!.intercept ? { intercept: true } : {},
        ...own.includes(id) ? { own: true } : {}, value: i.value ?? 0 }));
  }
  // The armour a calling may wear, in words: "any armour", or the kinds it is trained to.
  // A people's gifts by birth, each with what it does in Kyr ("Keen Senses: +4 to search checks"); a gift Kyr does not
  // do yet is not offered (the creation page had said of each people only what it adds to the rolls).
  private static gifts(id: string): string[] {
    return (Canon.ancestries[id]?.traits ?? []).map(t => Canon.traits[t]).filter((t): t is Trait =>
      t?.category === 'lineage' && !t.unsupported).map(t => `${t.name}: ${this.gift(t)}`);
  }
  // What a perk buys in play, from its own trait (OR-1684: "Perks are completely unclear as to what they buy"): each
  // skill it teaches, by what knowing it adds to that skill's checks at the first level (Checks.proficiency) and when
  // the skill is used (its own words), then what its modifiers do (MechanicsText): "Insight +2, for reading what
  // someone means from how they say it; +1 to will saves". Initiative says what it changes: who acts first in a fight.
  static buys(t?: Trait): string {
    const skills = (t?.skills ?? []).map(id => {
      // The first sentence of it, and of that what stands before its colon: the rest is the reference's.
      const when = Sentences.split(Creation.skill(id)?.description ?? '')[0]?.split(':')[0]!.replace(/\.$/, '');
      return `${Creation.taught(id)}${when ? `, for ${when.charAt(0).toLowerCase()}${when.slice(1)}` : ''}`;
    });
    const mods = MechanicsText.modifiers(t?.modifiers ?? {})
      .map(m => /initiative$/.test(m) ? `${m}: you act sooner when a fight begins` : m);
    const sure = (t?.automaticChecks ?? []).map(id => `${(Creation.skill(id)?.name ?? id).toLowerCase()} checks never fail`);
    return [...skills, ...mods, ...sure].join('; ');
  }
  // The same in the few words a row has room for: "Insight +2, +1 to will saves".
  static gives(t?: Trait): string {
    return [...(t?.skills ?? []).map(id => Creation.taught(id)), ...MechanicsText.modifiers(t?.modifiers ?? {})].join(', ');
  }
  private static skill(id: string) { return Canon.skills[id]; }
  private static taught(id: string): string { return `${Creation.skill(id)?.name ?? id} +${Checks.proficiency(1)}`; }
  // A kind of life's skill, by its name and what it is for.
  private static does(id: string): string {
    const s = Creation.skill(id);
    return `${s?.name ?? id}: ${s?.description ?? ''}`;
  }
  private static gift(t: Trait): string {
    const said = /\d/.test(t.description ?? '') && !t.omits ? t.description!.replace(/\.$/, '') : '';
    const bonuses = (t.perks ?? []).flatMap(p => Object.entries(p.bonuses ?? {}).map(([k, n]) =>
      `${n > 0 ? '+' : '−'}${Math.abs(n as number)} to ${(Creation.skill(k)?.name ?? k).toLowerCase()}`));
    return said || [...MechanicsText.modifiers(t.modifiers), ...bonuses].join(', ') || (t.description ?? '').replace(/\.$/, '');
  }
  private static armour(calling: string): string {
    const c = Canon.classes[Canon.resolve('classes', calling)], p = c?.proficiencies.armor;
    if (!p || p.all) { return 'any armour'; }
    // Ordinary armour, worn on the body: a wonder (a robe of the archmagi, bracers that guard as a coat) is found, not
    // a calling's wear.
    const worn = ItemCatalog.canon.definitions.map(id => [id, ItemCatalog.canon.definition(id)!] as const)
      .filter(([id, i]) => i.armor && i.slot === 'body' && !i.modifiers && !i.hooks
      && RulesCreation.canEquip(ItemCatalog.canon, { classId: calling }, id))
      .map(([, i]) => i.name.toLowerCase());
    return worn.length ? worn.join(', ') : 'no armour';
  }
  // A background in a phrase: the skills it brings and what it carries.
  private static brings(id: string): string {
    const b = Canon.backgrounds[id];
    // Each skill with what it is for in play, its description's last clause ("lore: reading what others only see"):
    // "knows lore" alone had said nothing of what a scribe could do that another could not (amendment 7, 2).
    const skills = (b?.skills ?? []).map(s => {
      const name = Creation.skill(s)?.name.toLowerCase() ?? s, gloss = Creation.skill(s)?.description?.split(': ').at(-1);
      return gloss && gloss !== Creation.skill(s)?.description ? `${name} (${gloss.replace(/\.$/, '')})` : name;
    });
    const gear = (b?.gear ?? []).map(g => ItemCatalog.canon.definition(g)?.name.toLowerCase() ?? g);
    return [skills.length ? `knows ${skills.join(' and ')}` : '', gear.length ? `carries ${gear.join(', ')}` : '']
      .filter(Boolean).join('; ');
  }
  async setting(campaign: string): Promise<Setting> {
    const file = await Scenarios.source().read(campaign)
      .catch(() => { throw new Error(`There is no campaign called ${campaign}.`); });
    const manifest = JSON.parse(file) as Partial<CampaignManifest>;
    const title = manifest.name ?? 'Kyr';
    return { title, pitch: manifest.pitch ?? { heading: title, text: 'Choose three companions.' },
      party: structuredClone(manifest.party ?? Creation.preset('fellowship')), generated: false };
  }
  static preset(id: string): Member[] {
    const companies = (partyExamples as { companies: Catalog['presets'] }).companies;
    return structuredClone((companies.find(c => c.id === id) ?? companies[0]!).members);
  }
  // A region drawn from a seed, with adventures set in it; kept so the company can set out into it.
  // design: the terrain the page chose, or what a narrator said of the country (CountryDesigns).
  async generate(seed: string, design?: string | CountryDesign, source: BundleSource = Scenarios.source())
    : Promise<Setting> {
    // Only the country as drawn, its scenarios placed: what creation says of it needs nothing written for a company
    // (its modules, its start), which the start draws once it is known who comes (the country drawn once: see
    // WorldDrawings). What the site's build parsed for it is read first (ParsePack).
    await ParsePack.ready();
    const ask = typeof design === 'string' ? CountryDesigns.ask({}, design) : CountryDesigns.ask(design);
    const { region, placements } = await WorldDrawings.of(seed, source, ask);
    const title = region.name;
    const origins = Origins.choices(await Origins.load(source), region, placements, Content.vocabulary());
    const held = StoryPeople.country(region), names = ProtagonistNames.drawn(region, seed, held);
    const offers = ReferenceSettlement.offers(region) as Setting['offers'], begun = await this.begun(origins, offers, source);
    return { title, generated: true, origins, ...begun ? { begun } : {}, terrain: region.terrain, names, held, offers,
      pitch: { heading: `Who comes to ${title}?`, text: `${title} is ${Creation.country(region.terrain)} country. `
        + 'You come into it alone, for a reason of your own; whoever goes with you, you will meet on the way.' },
      party: [Creation.protagonist(Creation.people(region.ancestry, offers), seed, names)] };
  }
  // What a life is told that takes a perk with an opening of its own (StockOpenings.perks), where the country offers
  // that perk; none where it offers none. Part of the country as drawn, so that the site keeps it with a seed made
  // ahead (EngineAhead.setting): an opening's scene read in the page's worker took a third of a second of every life.
  private async begun(origins: Setting['origins'], offers: Setting['offers'], source: BundleSource):
    Promise<Setting['begun']> {
    const open = Object.entries(StockOpenings.perks)
      .filter(([perk]) => origins && (offers?.perks?.includes(perk) ?? true));
    const told = await Promise.all(open.map(async ([perk, id]) =>
      [perk, Origins.told(origins!, id, StockOpenings.told(await StockOpenings.load(source, id)))] as const));
    return told.length ? Object.fromEntries(told) : undefined;
  }
  // The country's own people where the setting offers them, else the first it offers (the reference game's human).
  private static people(ancestry: string, offers?: Setting['offers']): string {
    return !offers?.ancestries || offers.ancestries.includes(ancestry) ? ancestry : offers.ancestries[0] ?? ancestry;
  }
  // Only the reasons the country offers for coming into it (generate's origins), by their ids, where nothing else of it
  // is asked: a life begun by name with no past (PlayTool.given) had drawn the country's names for a protagonist it
  // never made (a seventh of a second of every scripted start: OR-7774), and had read every origin's Kyr for the
  // opening each tells, to take the first of them by name (a fortieth of one: OR-7850).
  // kept: the countries a player's starts keep, which keep its drawing on disk where they have a store (OR-7850).
  static async origins(seed: string, source: BundleSource = Scenarios.source(), kept?: CountryCache,
    design?: CountryDesign): Promise<string[]> {
    await ParsePack.ready();
    const { region, placements } = await WorldDrawings.of(seed, source, CountryDesigns.ask(design), kept);
    return Origins.offered(await Origins.load(source), region, placements);
  }
  // The country first, then what is set in it. Its texts are the same whoever comes into it for the same reason (only
  // the campaign's manifest differs, and an origin's own text by the protagonist's name), so they are read while the
  // life is made (see EngineStarts.readying).
  static async warm(path: string, source: BundleSource) {
    const campaign = JSON.parse(await source.read(path)) as CampaignManifest;
    // Not those the world may hold back (PendingPlacements): a start installs only the few its first frame reads, and
    // reads their texts as it does.
    const held = new Set(ModuleBundle.pending.offered(campaign).flatMap(u => u.modules));
    // Nor an adventure's head's (AdventureHeads): made as the engine was built, it is read from none.
    const bundles = campaign.modules.flatMap(m => 'bundle' in m && !('head' in m) && !held.has(m.id)
      ? [String(m.bundle)] : [])
      .sort((a, b) => Number(/\/region\//.test(b)) - Number(/\/region\//.test(a)));
    await ParsePack.ready();
    const vocabulary = CanonVocabulary.context();
    for (const bundle of bundles) { await ModuleBundle.warm(vocabulary, source.resolve(bundle, path), source); }
  }
  static country(terrain: string): string {
    return ({ marsh: 'fen', forest: 'forest', mountain: 'high', frost: 'cold northern' } as Record<string, string>)[terrain] ?? terrain;
  }
  // Who comes into a drawn country, until the player says otherwise: of its people where they may be a protagonist, a
  // woman or a man as drawn for the country, named as their people name their own (the first of the country's names
  // for them), with six rolls of three dice to place on the qualities (the same for the same country). Every part of
  // them can be changed.
  static protagonist(ancestry: string, seed: string, names: NonNullable<Setting['names']> = {}): Member {
    const playable = (Content.playableRaces as string[]).includes(ancestry) ? ancestry : 'human';
    const pronouns = ProtagonistNames.presenting(seed);
    return { name: names[playable]?.[pronouns]?.[0] ?? 'Wenna', raceId: playable as Member['raceId'], classId: 'warrior',
      pronouns, rolled: Creation.rolled(seed, 'warrior') };
  }
  // The country's six rolls placed where a calling wants them, as creation places them when the calling is chosen
  // (CreationFlow.changed). A protagonist named only by people and calling (the terminal's --as) is made of these
  // too: made of the rolls as drawn, an iscoed warrior had strength 10 and wisdom 15 and missed half her blows (CL-08).
  static rolled(seed: string, classId: string): Record<string, number> {
    return Rolls.suited(Content.rolls(seed), Canon.classes[classId]?.attributes ?? {});
  }
  // Where a company sets out: an authored campaign from the bundled files, or the generated region drawn again for
  // this company (its backgrounds place old friends in the region).
  // countries: where its player's starts keep the countries they come into (CountryCache).
  async origin(campaign: string, seed: string, party: Member[], at: { terrain?: string; origin?: string;
    memorial?: Memorial; chain?: string; opening?: string; countries?: CountryCache } = {}) {
    if (campaign !== Creation.generated) { return { path: campaign, source: Scenarios.source() }; }
    // Its own world, whatever else is being drawn meanwhile (a start made ready in advance, a new country).
    const { countries, ...drawn } = at;
    await ParsePack.ready();
    const world = await WorldAssembler.assemble(seed, Scenarios.source(),
      { ...DrawnWorld.options({ party, ...drawn }), ...countries ? { countries } : {} });
    return { path: world.path, source: world.source };
  }
  static preview(party: Member[], generated: boolean): CompanyView {
    const company = CompanyPreview.company(party, ItemCatalog.canon), formations = CompanyPreview.formations(party);
    return {
      members: party.map(p => {
        const m = CompanyPreview.member(p, ItemCatalog.canon);
        return { calling: m.calling, practice: m.practice, skills: m.skills.map(s => s.name), gear: m.gear,
          ...m.contact && generated ? { contact: m.contact } : {}, ...m.requires ? { requires: m.requires } : {} };
      }),
      covered: company.covered, missing: company.missing,
      formed: formations.formed.map(f => ({ name: f.name, perks: f.perks })),
      near: formations.near.slice(0, 3).map(f => ({ name: f.name, needs: f.needs ?? '', perks: f.perks })),
    };
  }
}
