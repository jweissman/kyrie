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
import { DrawnWorld } from '../../src/world/drawn-world';
import type { BundleSource } from '../../src/campaign/bundle-source';
import type { CountryCache } from '../../src/campaign/country-cache';
import { ModuleBundle, type CampaignManifest } from '../../src/campaign/module-bundle';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { Scenarios } from '../scenarios';
import { Origins } from '../../src/world/origins';
import type { Catalog, CompanyView, Member, Setting } from '../../src/creation/protocol';
import { CreationPerks } from '../../src/creation/creation-perks';
import { Standings } from '../../src/world/standings';
import { Traits } from '../../src/ports/traits';
import { CreatureSchema } from '../../src/creature';
import { CharacterSheets } from '../../src/presentation/character-sheet';
import { Fighting } from '../../src/rules/fighting';
import { Creation as RulesCreation } from '../../src/rules/creation';
import { ItemCatalog } from '../../src/item-catalog';
import { MechanicsText } from '../../src/presentation/mechanics-text';
import { Checks } from '../../src/rules/checks';
import type { Trait } from '../../src/rules/catalog-schema';
import { ProtagonistNames } from '../../src/world/protagonist-names';
import { StoryPeople } from '../../src/world/story-people';
import { FirstSpells } from '../../src/creation/first-spells';
import { CardLines } from '../../src/creation/card-lines';
import { ReferenceCatalog } from './reference-catalog';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import making from '../../data/origins/making.json';


// The engine's side of forming a company: what there is to choose from, what a campaign asks of the company, a
// generated region drawn for it, and what a draft company would bring.
export class Creation {
  static readonly generated = 'world';
  static catalog(): Catalog {
    const companies = (partyExamples as { companies: Catalog['presets'] }).companies;
    const backgrounds = Object.keys(Overlays.catalog).filter(id => Overlays.has(id, 'background'));
    return {
      ancestries: (Content.playableRaces as string[]).map(id => ({ id, name: Canon.ancestries[id]?.name ?? id,
        text: Canon.ancestries[id]?.description ?? '', line: CardLines.line(id),
        callings: (Content.playableClasses as string[])
          .filter(c => Canon.ancestries[id]?.classes.includes(c) ?? true),
        forbids: [...Canon.ancestries[id]?.forbiddenTraits ?? []],
        qualities: { ...Canon.ancestries[id]?.attributes ?? {} } as Record<string, number>, gifts: this.gifts(id),
        entry: ReferenceCatalog.entry(`ancestry:${id}`) })),
      // And the callings a standing takes in place of the heroic ones (the aristocrat's noble), asked only of it.
      callings: [...new Set([...Content.playableClasses as string[], ...Standings.all.flatMap(x => x.calling ?? [])])]
        .map(id => this.calling(id)),
      qualities: CreatureSchema.attributes.map(id => ({ id, name: CharacterSheets.names[id],
        rests: CharacterSheets.rests[id] })),
      worth: Array.from({ length: 31 }, (_, score) => score ? Fighting.statMod(score) : 0),
      backgrounds: backgrounds.map(id => ({ id, name: Overlays.get(id).name, kind: Canon.backgrounds[id]?.kind ?? '',
        text: this.brings(id), qualities: { ...Canon.backgrounds[id]?.attributes ?? {} } as Record<string, number>,
        // What the trade puts in the purse, in the purse's coin (OR-257): its gold pieces had been said (70 gold).
        coin: Overlays.coins(Overlays.get(id)),
        gear: (Canon.backgrounds[id]?.gear ?? []).map(g => ItemCatalog.canon.definition(g)?.name.toLowerCase() ?? g),
        ...Canon.backgrounds[id]?.requiredClass ? { calling: Canon.backgrounds[id].requiredClass } : {},
        ...Canon.backgrounds[id]?.forms ? { forms: Canon.backgrounds[id].forms } : {} }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      // Each kind of background, and what the skill its people know is for.
      kinds: Object.entries(Canon.backgroundKinds).map(([id, k]) => ({ id, name: k.name,
        ...k.asks ? { asks: k.asks } : {}, ...k.life ? { life: k.life } : {},
        does: (k.skills ?? []).map(s => Creation.does(s)).join(' '),
        entry: ReferenceCatalog.kind(id) })),
      presets: companies.map(c => ({ ...c, members: structuredClone(c.members) })),
      signs: sky.signs.map(s => ({ ...structuredClone(s), gifts: s.gifts.map(g => Creation.skyGift(g)),
        entry: ReferenceCatalog.entry(`sign:${s.id}`) })),
      perks: CreationPerks.offered.map(([id, family]) => ({ id, name: Traits.of(id)?.name ?? id,
        line: Traits.of(id)?.description ?? '', family, buys: Creation.buys(Traits.of(id)) })),
      cards: this.cards(),
      // The standings a life may begin in (Standings), as the setting offers them.
      standings: Standings.all.map(x => ({ id: x.id, name: x.name, line: x.line, say: x.say,
        facts: x.facts.map(([h, v]) => [h, v] as [string, string]), ...x.carries ? { carries: x.carries } : {},
        ...x.calling ? { calling: x.calling } : {} })),
      campaigns: [...Scenarios.list.map(s => ({ id: s.manifest, title: s.title, note: s.note, detail: s.detail,
        seed: s.seed, ...s.recommended ? { recommended: true } : {} })),
      { id: this.generated, title: 'A generated region', seed: 'thorn',
        note: 'Deem draws a region (its towns, people, faith and wild places) and the assembler sets adventures in it.',
        detail: 'Three settlements and three adventures' }],
    };
  }
  private static calling(id: string): Catalog['callings'][number] {
    const c = Canon.classes[Canon.resolve('classes', id)];
    return { id, name: c?.name ?? id, text: c?.practice ?? c?.description ?? '', line: CardLines.line(id),
      ...CardLines.trades[id] ? { trade: CardLines.trades[id] } : {},
      specializations: (c?.specializations ?? []).map(t => this.specialization(id, t)),
      qualities: { ...c?.attributes ?? {} } as Record<string, number>,
      hitDie: c?.hitDie ?? 4, armour: this.armour(id),
      skills: (c?.skills ?? []).map(k => Canon.skills[k]?.name ?? k),
      ...c?.spellcasting ? { casts: c.spellcasting.attribute } : {},
      ...c?.abilities.includes('set_spear') ? { braces: true } : {},
      entry: ReferenceCatalog.entry(`class:${id}`), weapons: this.arms(id), ...this.figure(id) };
  }
  // The black cards, each said plainly as the catalog tells it (Charm.told), its face a cell of the cards' sheet, or a
  // sheet of its own (Aphrodite's and Winter's: the owner's strip of three kept as drawn).
  private static cards(): NonNullable<Catalog['cards']> {
    const { sheet, cells, w, h, own } = making['card figures'], sheets: Record<string, string> = own;
    return making.cards.map(id => {
      const item = ItemCatalog.canon.definition(id)!, told = item.charm!.told!, alone = sheets[id];
      return { id, name: item.name, line: item.description, gift: told.gift,
        ...told.battle ? { battle: told.battle } : {}, price: [...told.price], perk: told.perk,
        figure: alone ? { sheet: alone, at: 0, of: 1, w, h }
          : { sheet, at: cells.indexOf(id), of: cells.length, w, h } };
    });
  }
  // A calling's small figure, where the setting draws one (data/origins/making.json's figures).
  private static figure(id: string): Pick<Catalog['callings'][number], 'figure'> {
    const figure = ReferenceSettlement.figure(id);
    return figure ? { figure } : {};
  }
  // A school, a god's domain or a way: a school by its name without "Specialist" and its specialist ("Abjurer"), a
  // domain by its own name ("Life", not "Vitalist", which is its clerics' title), a way by its name, with a sentence
  // of its own and its rules in plain words; and, for one that casts, the spells it sets out knowing and the picks
  // among them (see FirstSpells).
  private static specialization(calling: string, id: string): Catalog['callings'][number]['specializations'][number] {
    const t = Canon.traits[id], own = FirstSpells.own(calling), access = t?.spellAccess;
    const named = (t?.name ?? id).replace(/ Specialist$/, ''), domain = access?.domain && Creation.upper(access.domain);
    const callingName = (Canon.classes[Canon.resolve('classes', calling)]?.name ?? calling).toLowerCase();
    const picks = access ? FirstSpells.picks(id, own) : [];
    const way = { name: domain || named, text: CardLines.sentences[id] ?? t?.description ?? '',
      line: CardLines.line(id), of: access?.domain ?? access?.school ?? t?.discipline ?? '',
      rules: [...CardLines.plain(MechanicsText.modifiers(t?.modifiers ?? {})), ...this.powers(t)] };
    const who = domain ? { title: named, who: `${callingName} of ${domain}` }
      : access || t?.discipline ? { title: Creation.upper(id), who: id }
        : { who: `${callingName}, ${CardLines.manners[id] ?? named.toLowerCase()}` };
    return { id, ...way, ...who, entry: ReferenceCatalog.entry(`trait:${id}`),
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
  // The weapons a protagonist of a calling may set out with: its own, and every ordinary weapon of the kinds and
  // weights it is trained to (a warrior, any), each with what it is by the rules. Not a treasure or a thing of one
  // adventure (the Wardens' blade, the longsword of flames): those are found.
  static arms(calling: string): Catalog['callings'][number]['weapons'] {
    const c = Canon.classes[Canon.resolve('classes', calling)], own = c?.weapons ?? [];
    return ItemCatalog.canon.definitions.map(id => [id, ItemCatalog.canon.definition(id)!] as const)
      .filter(([id, i]) => i.weapon && !i.weapon.natural && i.slot === 'weapon'
      && (own.includes(id) || (/^weapon:/.test(i.source.orsino ?? '')
        && RulesCreation.canEquip(ItemCatalog.canon, calling, id))))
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
    if (!t) { return ''; }
    const skills = (t.skills ?? []).map(id => {
      const s = Canon.skills[id], when = s?.description.split(':')[0]!.replace(/\.$/, '');
      return `${s?.name ?? id} +${Checks.proficiency(1)}${when ? `, for ${when.charAt(0).toLowerCase()}${when.slice(1)}` : ''}`;
    });
    const mods = MechanicsText.modifiers(t.modifiers ?? {})
      .map(m => /initiative$/.test(m) ? `${m}: you act sooner when a fight begins` : m);
    return [...skills, ...mods].join('; ');
  }
  // A kind of life's skill, by its name and what it is for.
  private static does(id: string): string {
    const s = Canon.skills[id];
    return `${s?.name ?? id}: ${s?.description ?? ''}`;
  }
  private static gift(t: Trait): string {
    const said = /\d/.test(t.description ?? '') && !t.omits ? t.description!.replace(/\.$/, '') : '';
    const bonuses = (t.perks ?? []).flatMap(p => Object.entries(p.bonuses ?? {}).map(([k, n]) =>
      `${n > 0 ? '+' : '−'}${Math.abs(n as number)} to ${(Canon.skills[k]?.name ?? k).toLowerCase()}`));
    return said || [...MechanicsText.modifiers(t.modifiers), ...bonuses].join(', ') || (t.description ?? '').replace(/\.$/, '');
  }
  private static armour(calling: string): string {
    const c = Canon.classes[Canon.resolve('classes', calling)], p = c?.proficiencies.armor;
    if (!p || p.all) { return 'any armour'; }
    // Ordinary armour: a wonder (a robe of the archmagi) is found, not a calling's wear.
    const worn = ItemCatalog.canon.definitions.map(id => [id, ItemCatalog.canon.definition(id)!] as const)
      .filter(([id, i]) => i.armor && !i.modifiers && !i.hooks
      && RulesCreation.canEquip(ItemCatalog.canon, calling, id))
      .map(([, i]) => i.name.toLowerCase());
    return worn.length ? worn.join(', ') : 'no armour';
  }
  // A background in a phrase: the skills it brings and what it carries.
  private static brings(id: string): string {
    const b = Canon.backgrounds[id];
    // Each skill with what it is for in play, its description's last clause ("lore: reading what others only see"):
    // "knows lore" alone had said nothing of what a scribe could do that another could not (amendment 7, 2).
    const skills = (b?.skills ?? []).map(s => {
      const name = Canon.skills[s]?.name.toLowerCase() ?? s, gloss = Canon.skills[s]?.description?.split(': ').at(-1);
      return gloss && gloss !== Canon.skills[s]?.description ? `${name} (${gloss.replace(/\.$/, '')})` : name;
    });
    const gear = (b?.gear ?? []).map(g => ItemCatalog.canon.definition(g)?.name.toLowerCase() ?? g);
    return [skills.length ? `knows ${skills.join(' and ')}` : '', gear.length ? `carries ${gear.join(', ')}` : '']
      .filter(Boolean).join('; ');
  }
  setting(campaign: string): Setting {
    const file = Scenarios.files[campaign];
    if (!file) { throw new Error(`There is no campaign called ${campaign}.`); }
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
  async generate(seed: string, terrain?: string, source: BundleSource = Scenarios.source()): Promise<Setting> {
    // Only the country as drawn, its scenarios placed: what creation says of it needs nothing written for a company
    // (its modules, its start), which the start draws once it is known who comes (the country drawn once: see
    // WorldDrawings).
    const { region, placements } = await WorldDrawings.of(seed, source, terrain ? { region: { terrain } } : {});
    const title = region.name;
    const origins = Origins.choices(await Origins.load(source), region, placements, Content.vocabulary());
    const held = StoryPeople.country(region), names = ProtagonistNames.drawn(region, seed, held);
    const offers = ReferenceSettlement.offers(region) as Setting['offers'];
    return { title, generated: true, origins, terrain: region.terrain, names, held, offers,
      pitch: { heading: `Who comes to ${title}?`, text: `${title} is ${Creation.country(region.terrain)} country. `
        + 'You come into it alone, for a reason of your own; whoever goes with you, you will meet on the way.' },
      party: [Creation.protagonist(Creation.people(region.ancestry, offers), seed, names)] };
  }
  // The country's own people where the setting offers them, else the first it offers (the reference game's human).
  private static people(ancestry: string, offers?: Setting['offers']): string {
    return !offers?.ancestries || offers.ancestries.includes(ancestry) ? ancestry : offers.ancestries[0] ?? ancestry;
  }
  // The country first, then what is set in it. Its texts are the same whoever comes into it for the same reason (only
  // the campaign's manifest differs, and an origin's own text by the protagonist's name), so they are read while the
  // life is made (see EngineStarts.readying).
  static async warm(path: string, source: BundleSource) {
    const campaign = JSON.parse(await source.read(path)) as CampaignManifest;
    const bundles = campaign.modules.flatMap(m => 'bundle' in m ? [String(m.bundle)] : [])
      .sort((a, b) => Number(/\/region\//.test(b)) - Number(/\/region\//.test(a)));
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
