import { ReadoutReads } from '../campaign/readout-reads';
import { PresentationResources } from '../ports/presentation-resources';
import { Traits } from '../ports/traits'; import { Abilities } from '../ports/abilities';
import { CharacterFacts } from '../rules/character-facts'; import { Identities } from '../rules/identities';
import { Band } from './band'; import { Costs } from '../costs';
import { Emblems } from '../presentation/emblems'; import { EncyclopediaEntry } from './encyclopedia-entry';
import { CharacterSheets } from '../presentation/character-sheet';
import { EntityIndex, ModuleWriter, type Entity, Earned, type World, ObservationText } from 'kyr-lang';
import { Passages } from '../presentation/passages';
import { KnownNames } from '../presentation/known-names'; import { Strangers } from '../presentation/strangers'; import { Engaged } from '../presentation/engaged';
import { MechanicsText } from '../presentation/mechanics-text';
import { SpellSchools } from '../presentation/spell-schools';
import { Portraits } from './portraits'; import { Treasure } from '../presentation/treasure'; import { Owed } from '../narrative/owed'; import { BackgroundCatalog } from '../rules/background-catalog';
import { Conditions as ConditionSense } from '../ports/conditions'; import { Advancement } from '../rules/advancement';
import { Bodies } from '../ports/bodies'; import { Content } from '../content';
import { Illumination } from './illumination'; import { Wards } from '../presentation/wards'; import { Standing } from './standing'; import { Patience } from '../presentation/patience';
import { ItemCatalog } from '../item-catalog';
import { FictionalTime, Calendar } from '../time';
import { PlayerView, type PlayerSnapshot } from '../presentation/player-view'; import { PlayerFrame } from '../presentation/player-frame';
import type { CampaignView } from '../campaign-view';
import { Withheld } from './withheld'; import { LightLeft } from './light-left'; import { Wandering } from './wandering';
import { DangerSense } from '../presentation/danger-sense'; import { WayPast } from '../presentation/way-past';
import { FightHelp } from '../presentation/fight-help';
import { ChoiceGrouping } from './choice-grouping'; import type { Grouped } from '../presentation/grouping-types';
import { Carriers } from '../presentation/carriers';
import { CarriedFlame } from './carried-flame'; import { WornSlots } from '../presentation/worn-slots';
import { ItemStow } from './item-stow'; import { PerkText } from '../presentation/perk-text'; import { PerkWord } from './perk-word'; import { Exposure } from './exposure';
import { Headings } from '../presentation/headings';
import { ItemUses } from '../presentation/item-uses'; import { ItemKnown } from '../presentation/item-known'; import { Skies } from './skies';
import { Words } from '../presentation/words';
import { ScreenBeside } from './screen-beside'; import { MemberSheets } from './member-sheets';
import { Stakes } from '../presentation/stakes';
import type { Act, ItemRow, MemberRow, Screen, TargetRow } from '../presentation/screen-types';
import { ScreenKnowledge } from './screen-knowledge';
import { ScreenPrices } from './screen-prices';
import { TopicGrounds } from './topic-grounds';
import { WaresStacked } from './wares-stacked'; import { InstalledBy } from '../installed-by';
import { ChoiceWording } from '../presentation/choice-wording'; import { CompanySenses } from '../presentation/company-senses';
import { CampaignReading } from '../presentation/campaign-reading';

// Builds the renderer-independent game screen from the authoritative campaign. Pure: same campaign, same screen.
export class ScreenModel {
  // The date by the campaign's calendar, and the weather by the sky of the region the company is in.
  private static when(campaign: CampaignView, elapsed: number, daylight: string): Pick<Screen, 'date' | 'weather'> {
    const start = campaign.readout.calendar, sky = Skies.over(campaign.world, campaign.playerActor);
    return { ...start ? { date: { short: Calendar.short(start, elapsed), long: Calendar.long(start, elapsed) } } : {},
      ...sky ? { weather: Words.sky(daylight, sky.replace(/^.*__/, '').replace(/^weather_/, '')) } : {} };
  }
  // Only between commands: one open (MT-24, command-receipt.md) is half done, its world not yet the game's; a client
  // that must draw meanwhile draws the last frame it was given. A fight of it waiting on the player is drawn where it
  // is fought (the page's fight, the company perhaps just come there): that frame is the fight's.
  // Its rows are the player's frame's (PlayerFrame): those the leaf and the glance read too.
  // A reading of the player's revision (OR-2060, the sixth review's step 3): worked out once for the campaign as the
  // player reads it and read by every client (the page's host, the terminal, the runners) as the one object, kept
  // across a question changed alone (a page turned, someone turned to), since nothing of it turns on the question.
  // Never changed by a reader (a client's own, the map's journeys laid on it, is a new object: Itineraries.charted).
  static build(c: CampaignView): Screen {
    if (c.command && !c.fighting) { return this.refused(c); }
    return this.of(PlayerFrame.of(c));
  }
  // The screen of a frame given (a command's projection: Commanded.projection, OR-9503), never another asked of the
  // campaign; only while the campaign stands as the frame read it (PlayerFrame.current).
  static of(frame: PlayerFrame): Screen {
    const c = frame.campaign;
    if ((c.command && !c.fighting) || !frame.current) { return this.refused(c); }
    return frame.revision.reading(`screen ${c.command ?? ''}`,
      () => Costs.time('screen', () => c.within(() => this.built(c, frame))));
  }
  // The screen's rows alone (a journey's matching of a step to its row, OR-9567): what is drawn beside them left out,
  // each part of it a field that throws when read (ScreenBeside), so that a reader needing it builds the whole screen.
  static rows(c: CampaignView): Screen {
    if (c.command && !c.fighting) { return this.refused(c); }
    const frame = PlayerFrame.of(c);
    return frame.revision.reading(`rows ${c.command ?? ''}`,
      () => Costs.time('screen', () => c.within(() => this.built(c, frame, true))));
  }
  private static refused(c: CampaignView): never {
    throw new Error(c.command ? `Frame only between commands (${c.command} is under way)`
      : 'A frame is screened only while the campaign stands as it read it');
  }
  private static built(campaign: CampaignView, frame = PlayerFrame.of(campaign), bare = false): Screen {
    const view = PlayerView.observe(campaign), world = campaign.world, entities = ObservationText.presented(world);
    const names = new KnownNames(campaign), prices = ScreenPrices.items(world), knowing = frame.knowing;
    const present = new Set(view.present.map(p => p.id)), foresight = knowing.foresight;
    const passageOf = this.passageOf(world, view.location?.id ?? ''), fees = ScreenPrices.fees(campaign), catalog = campaign.catalog;
    const ground = TopicGrounds.said.bind(TopicGrounds, view, names, view.actor), bearer = knowing.whole.bind(knowing);
    const grouped = ChoiceGrouping.group(Withheld.rows(campaign, frame.rows), { present, names, prices, passageOf, fees,
      tell: PerkWord.tell.bind(PerkWord, campaign, ScreenModel.tell), news: knowing.news(frame.rows), bearer,
      offTrail: knowing.offTrail.bind(knowing), ...Exposure.of(world),
      ...view.party.length === 1 ? { solo: true } : {}, ...CampaignReading.player(campaign),
      world, reckon: DangerSense.reckon.bind(DangerSense, campaign), worn: Carriers.worn(campaign),
      holder: Carriers.holder.bind(Carriers, campaign), past: WayPast.met.bind(WayPast, campaign),
      odds: ChoiceWording.of.bind(ChoiceWording, campaign),
      ...bare ? { rows: true as const } : { ground, ...foresight },
      catalog, ...(view.actor ? { carrier: Carriers.carrier.bind(null, catalog, world, view.actor) } : {}) });
    const here = view.location?.id ?? '', passages = new Passages(entities, world, view.actor);
    const visited = new Set(view.map.places.filter(p => p.visited).map(p => p.id));
    const unclaimed = new Map([...grouped.targets].filter(([id]) => !present.has(id)));
    const companions = this.companions(campaign, view.actor, { unclaimed, present });
    const scene = this.scene(campaign, view, present), company = this.along(world, view.actor);
    // Whether where they stand is unlit, read once: the company's light and each member's flame borne say it.
    const unlit = !!here && world.test(ModuleWriter.call('unlit', here));
    const items = this.items(campaign, grouped, entities), party = this.party(view, campaign, grouped, { unlit, bare });
    const dark = view.observations.some(o => o.id === 'darkness'), stake = Stakes.of(campaign), owed = Owed.of(campaign);
    // Who has something to be asked now, of the revision's one offer (OR-7964): never the campaign asked again.
    // A word of the rules said to them (OR-9500: asking them to join) is not something to ask them.
    const asked = new Set(frame.offered.flatMap(a => a.speaker && !a.addressee ? [a.speaker] : []));
    // Each person in the one painting they are met in wherever they are (see Portraits).
    const rows = WaresStacked.of(view.present.map(p => ({ ...this.target(p, grouped, world, { dark, campaign }),
      ...this.marks(p.id, { ...company, stake, owed, asked }), ...FightHelp.reckoning(campaign, p.id, grouped.targets),
      ...scene.says.has(p.id) ? { says: scene.says.get(p.id)! } : {},
      ...CharacterSheets.recruit(campaign, p.id, grouped.targets.get(p.id) ?? [], p.name) })));
    // What is drawn beside the rows, in four parts where it has always been laid, or none of it (see rows).
    const [held, kept, charted, journeys] = bare ? [{}, {}, {}, {}] : ScreenBeside.of({ campaign, view, frame, world,
      entities, names, here, visited, knowledge: this.knowledge.bind(this), formations: this.formations.bind(this) });
    const expedition = this.expedition(world, view, items, unlit);
    const screen = { title: view.title, clock: FictionalTime.at(view.elapsed, view.minutes), elapsed: view.elapsed,
      running: view.running, ...Patience.of(campaign, view.minutes),
      ...this.when(campaign, view.elapsed, expedition.daylight), expedition,
      path: here ? passages.path(here) : [], place: passages.place(here),
      prose: scene.prose, fresh: scene.fresh, observed: view.observations, dark,
      exits: here ? Headings.of(world.module, passages.path(here), here, passages.exits(here, grouped.exits,
        { ...(view.spatial ? { spatial: view.spatial } : {}), visited })) : [],
      // A kind's painting is of its kind, as an emblem is (the menagerie, 6 November): two dogs here are both dogs.
      people: Portraits.joined([...rows.filter(r => ['person', 'creature', 'animal'].includes(r.kind)), ...companions],
        campaign, party, Emblems.has.bind(Emblems)),
      things: rows.filter(r => r.kind === 'thing' || r.kind === 'feature'), party, items, camp: grouped.camp, ...held,
      surfaces: Earned.of(world, campaign.playerActor),
      deadlines: view.deadlines.map(d => `${d.pressure}: ${FictionalTime.at(d.at)}${d.passed ? ' (passed)' : ''}`),
      capabilities: (view.capabilities ?? []).map(c => `${c.name} — ${c.providers.join(', ')}`), ...kept,
      // Not the counters here nor the town's services: views, worked out only where a step draws them (ScreenViews).
      ...stake.size ? { aimed: [...stake] } : {}, ...charted,
      map: view.map.places.map(p => ({ id: p.id, name: p.name, visited: p.visited, here: p.id === here,
        zone: passages.path(p.id).slice(0, -1).at(-1)?.name ?? p.zone ?? '' })), ...journeys,
      unplaced: [...grouped.unplaced, ...[...unclaimed.entries()].flatMap(([id, acts]) =>
        acts.map(a => ({ ...a, label: `${entities.get(id)?.name ?? id}: ${a.label}` })))],
    } as Screen;
    // Engaged, only what answers the threat (OR-163).
    const camp = this.camp(screen, world, here), at = { campaign, entities, world, visited };
    const laid = Engaged.screen(Engaged.tabled(campaign, { ...screen, people: FightHelp.on(campaign, screen), camp,
      ...bare ? {} : ScreenBeside.plan(screen, at) }), campaign.schemaList);
    return bare ? ScreenBeside.unbuilt(laid) : laid;
  }
  // What the company's light will not last through, and what may find it meanwhile, said beside each act that takes
  // its time (LightLeft, Wandering).
  private static camp(screen: Screen, world: World, here?: string): Act[] {
    return Wandering.warned(LightLeft.warned(screen.camp, screen.expedition.flame), world, here);
  }
  // How someone here stands to the company: with it, one it has a stake in, one with something to be asked now (not
  // only written: the hobs' Gaffer, whose terms wait on a parley, had been led "Talk to the Gaffer" onto nothing to
  // say, M21's PL-20), one with something for it now (see Owed).
  private static marks(id: string, sets: Record<'companion' | 'lame' | 'stake' | 'owed' | 'asked', Set<string>>) {
    return Object.fromEntries(Object.entries(sets).filter(([, of]) => of.has(id)).map(([mark]) => [mark, true])) as
      Pick<TargetRow, 'companion' | 'lame' | 'stake' | 'asked' | 'owed'>;
  }
  // Whoever travels with the company is with it, not met where it is.
  // Who is with the company: whoever has joined it, and whoever follows it (one in custody, a child brought home),
  // who goes where it goes and is not announced in every room it comes to (the Liberty of the Ice's friction 14).
  // And who is lame (hobbled: a broken leg), which the party's aside says of whoever follows it.
  private static along(world: CampaignView['world'], actor?: string): Record<'companion' | 'lame', Set<string>> {
    const [joined, follows, lame] = ['travelsWith', 'following', 'hobbled'].map(name => actor && world.relates(name)
      ? world.related(name).filter(r => name === 'hobbled' || r.args[1] === actor).map(r => r.args[0]!) : []);
    return { companion: new Set([...joined!, ...follows!]), lame: new Set(lame) };
  }
  // Family are named as what they are to you: "Ion, your brother", not "Ion, the drover's son".
  // What a role names said by name ("the fuel boatman of Tolleth", not "of {region__s5}": the cold pans, 19 November).
  private static called(w: CampaignView['world'], id: string, raw: string): string {
    const name = raw.includes('{') ? ObservationText.render(raw, w, false) : raw;
    const kinship = w.module.relations.some(r => r.name === 'kinship') ? w.one('kinship', id) : undefined;
    const word = kinship && EntityIndex.of(w.module.entities).byId.get(kinship)?.name;
    return word ? `${name.split(', ')[0]}, ${word}` : name;
  }
  // Whoever has joined the company, talked to wherever the company is, whether or not they have anything left to
  // say: the follow-up review found companions gone from the page once their questions were asked. Their choices
  // are theirs, not left over among the company's own. They keep the face they were met with (the same review saw
  // a brother's portrait become an initial as he joined).
  private static companions(campaign: CampaignView, actor: string | undefined,
    at: { unclaimed: Map<string, Act[]>; present: Set<string> }): TargetRow[] {
    const world = campaign.world;
    if (!actor || !world.module.relations.some(r => r.name === 'travelsWith')) { return []; }
    return world.related('travelsWith').filter(r => r.args[1] === actor && !at.present.has(r.args[0]!)).map(r => {
      const id = r.args[0]!, acts = at.unclaimed.get(id) ?? [];
      at.unclaimed.delete(id);
      return { id, kind: 'person' as const, name: this.called(world, id, EntityIndex.of(world.module.entities).byId.get(id)?.name ?? id),
        acts, companion: true };
    });
  }
  // What the company knows, newest first, with how (seen, found, told, or known before: what the letter says).
  private static knowledge(view: PlayerSnapshot, world: World, names: KnownNames): Screen['knowledge'] {
    return [...view.knowledge].sort((a, b) => (b.at ?? -1) - (a.at ?? -1)).map(k => ({
      ...ScreenKnowledge.about(world, names, k.id), text: FictionalTime.prose(k.text), how: [k.source === 'seen' ? 'you saw it' : k.source === 'did' ? 'you did it'
        : k.source === 'found' ? `from ${k.from ?? 'what you found'}`
        : k.source === 'read' ? `as ${k.from ?? 'what is written'} has it`
        : k.source === 'heard' ? `${k.from ?? 'someone'}${k.from?.includes(', ') ? ',' : ''} told you` : '', k.mistaken ? 'and was wrong' : '',
      k.at !== undefined ? FictionalTime.at(k.at) : ''].filter(Boolean).join(', '),
      kind: k.mistaken ? 'mistaken' as const : k.confirmed ? 'confirmed' as const : k.source === 'heard' || k.source === 'read' ? 'reported' as const
        : k.source ? 'seen' as const : 'known' as const })).filter((k, i, all) => all.findIndex(x => x.text === k.text) === i);
  }
  // The scene's lines: what the place is like (and what is going on in it), and what each person or thing here looks
  // like now, told with them. Lines the company has not seen before at a place it has seen before are fresh.
  private static scene(campaign: CampaignView, view: PlayerSnapshot, present: Set<string>) {
    const defs = CompanySenses.observations(campaign);
    const events = campaign.history, last = events.at(-1);
    const before = new Set(events.slice(0, -1).flatMap(e => (e.perceptions ?? []).map(p => p.id)));
    const here = view.location?.id;
    const known = here !== undefined && [...before].some(id => defs.get(id)?.place === here && !defs.get(id)?.anchor);
    const fresh = known ? (last?.perceptions ?? []).filter(p => p.kind === 'observation' && !before.has(p.id))
      .map(p => FictionalTime.prose(p.text)) : [];
    // Lines one installation tells about the place run on as one paragraph; what is new stands on its own. A situation
    // a module stages tells of the place as that module does (StagedSituations: the Ash's count of Fair Weather).
    const paragraphs: { text: string; from: string; fresh: boolean }[] = [], says = new Map<string, string[]>();
    const teller = new Map(campaign.installations.flatMap(i => i.stagedBy ? [[i.id, i.stagedBy] as const] : []));
    for (const o of view.observations) {
      // An observation near a variable is told of the one it found (id@entity).
      const [base, subject] = o.id.split('@') as [string, string | undefined];
      const def = defs.get(base), text = FictionalTime.prose(o.text), place = subject ?? def?.place ?? '';
      if (def?.anchor === 'near' && present.has(place)) { says.set(place, [...says.get(place) ?? [], text]); continue; }
      // Only what describes the place itself runs on; a thing or person seen from here keeps its own paragraph.
      const own = def && (!def.anchor || def.anchor === 'at') && def.place === here;
      const by = (own && InstalledBy.of(def)) || '', from = teller.get(by) ?? by;
      const prior = paragraphs.at(-1), isFresh = fresh.includes(text);
      if (prior && from && prior.from === from && !prior.fresh && !isFresh) { prior.text = `${prior.text} ${text}`; }
      else { paragraphs.push({ text, from, fresh: isFresh }); }
    }
    return { prose: paragraphs.map(p => p.text), says, fresh };
  }
  // What a spell or technique does, in its own words and then in the rules' terms.
  // Why a choice cannot be made: the skill it needs, and anything else that would do, which the company lacks.
  static tell(this: void, id: string): string | undefined {
    const ability = Content.abilities.find(a => a.id === id), feat = Traits.declared(id);
    // A feat: what each of its perks does, and the abilities it brings.
    if (!ability && feat?.category === 'feat') {
      const perks = (feat.perks ?? [{ name: feat.name, description: '', modifiers: feat.modifiers }]).map(p => PerkText.of(p));
      const brings = (feat.grants?.abilities ?? []).map(a => Content.abilities.find(x => x.id === a)?.name)
        .filter(Boolean);
      return [...perks, brings.length ? `Brings ${brings.join(', ')}.` : ''].filter(Boolean).join(' ');
    }
    if (!ability) { return undefined; }
    const prose = Abilities.of(id)?.effects ? ability.description : '';
    return [prose, MechanicsText.full(ability)].filter(Boolean).join(' ');
  }
  // Things standing on a passage from here (a door, a ladder) are acted on from that exit.
  private static passageOf(world: CampaignView['world'], here: string): Map<string, string> {
    const result = new Map<string, string>();
    if (!world.module.relations.some(r => r.name === 'on')) { return result; }
    for (const on of world.related('on')) {
      const way = world.related('connects', on.args[1]).find(r => r.args[1] === here);
      if (way) { result.set(on.args[0]!, way.args[2]!); }
    }
    return result;
  }
  // What a provisioning party plans around: the hour, whether it is light, food in hand, and when they next must eat.
  private static expedition(world: CampaignView['world'], view: PlayerSnapshot, items: ItemRow[], unlit: boolean) {
    // Light as the world has it (dark), and the evening as the one clock says it: two formulas disagreed by an hour
    // (the review's H5).
    const actor = view.actor, elapsed = view.elapsed, part = FictionalTime.part(elapsed);
    const dark = world.relates('dark') ? world.test(ModuleWriter.call('dark')) : part === 'night';
    const daylight = dark ? 'night' : part === 'evening' ? 'evening' : 'day';
    const meal = world.module.measures.some(m => m.name === 'nextMeal') ? world.number(ModuleWriter.call('nextMeal', actor)) : 0;
    return { time: FictionalTime.at(elapsed, view.minutes), daylight, ...this.light(view, items, unlit),
      ...CarriedFlame.of(view, unlit), ...CarriedFlame.alight(view, unlit),
      rations: world.module.measures.some(m => m.name === 'quantity') ? world.number(ModuleWriter.call('quantity', actor, 'rations')) : 0,
      hungry: world.module.relations.some(r => r.name === 'hungry') && world.test(ModuleWriter.call('hungry', actor)),
      weary: world.relates('weary') && world.test(ModuleWriter.call('weary', actor)),
      ...(meal ? { nextMeal: FictionalTime.clock(meal), mealAt: meal } : {}) };
  }
  // What gives the company light: a flame, or a light conjured (the cold playtest read "Nothing lit" under its Light).
  static readonly burning: Record<string, string> = { ...WornSlots.flames, lit: 'conjured light' };
  // How long the company's light will last, where that matters: somewhere unlit, or while something burns. A flame of
  // its own is put out where it is not wanted, and keeps what is left of it (FieldUse.advance): a torch said to have
  // "10 minutes left" in daylight, and after a night's sleep, read as burning on (play 7).
  private static light(view: PlayerSnapshot, items: ItemRow[], unlit: boolean): { light?: string } {
    const lit = view.party.flatMap(m => m.conditions.filter(c => this.burning[c]).map(c => `${m === view.party[0] ? 'your' : `${m.name}'s`} ${this.burning[c]}`
      + `${c !== 'lit' && !unlit ? ', ready for the dark' : ''}${m.lasting?.[c] ? `${c !== 'lit' && !unlit ? ' with' : ','} `
        + `${FictionalTime.spoken(m.lasting[c])} left` : ''}`)).concat(unlit ? items.flatMap(i => i.shines ?? []) : []);
    if (!lit.length && !unlit) { return {}; }
    const spare = ([[this.count(items, 'torch'), 'torch', 'torches'], [this.count(items, 'candle'), 'candle', 'candles'],
      [this.count(items, 'lamp_oil'), 'flask of oil', 'flasks of oil']] as [number, string, string][])
      .filter(([n]) => n > 0).map(([n, one, many]) => `${n} ${n === 1 ? one : many}`).join(', ');
    const charged = view.party.some(m => m.conditions.includes('lamplit'));
    return { light: `${lit.length ? lit.join('; ') : 'Nothing lit'} · ${spare ? `${spare} to spare` : 'nothing to spare'}`
      + (ItemUses.dry(items) ? charged ? ' · no spare oil' : ' · a lamp, and no oil for it' : '') };
  }
  private static count(items: ItemRow[], kind: string): number { return items.filter(i => i.kind === kind).length; }
  private static look(catalog: ItemCatalog,
    members: NonNullable<PlayerSnapshot['present'][number]['members']>): string | undefined {
    const standing = members.filter(m => m.hp > 0);
    if (!standing.length) { return undefined; }
    const kinds = new Map<string, number>();
    for (const m of standing) {
      const race = Content.race(catalog, m.raceId)?.name ?? m.raceId;
      const calling = m.classId ? Content.classes[m.classId as keyof typeof Content.classes]?.name : undefined;
      const kind = calling ? `${race} ${calling.toLowerCase()}` : race;
      kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
    }
    const levels = [...new Set(standing.map(m => m.level))].sort((a, b) => a - b);
    const hurt = standing.filter(m => m.hp < m.maxHp).length;
    const hp = standing.map(m => m.maxHp), [low, high] = [Math.min(...hp), Math.max(...hp)];
    return `${[...kinds].map(([k, n]) => n > 1 ? `${k} ×${n}` : k).join(', ')}; level ${levels.join('–')}`
      + `; ${low === high ? low : `${low}–${high}`} HP${standing.length > 1 ? ' each' : ''}; ${hurt ? `${hurt} wounded` : 'unhurt'}.`;
  }
  private static target(p: PlayerSnapshot['present'][number], grouped: Grouped, w: CampaignView['world'],
    at: { dark?: boolean; campaign: CampaignView }): TargetRow {
    const dark = !!at.dark, acts = grouped.targets.get(p.id) ?? [];
    const catalog = at.campaign.catalog;
    if (p.type === 'group') {
      const member = p.members?.[0];
      // Anyone of a people (an ancestry, whether or not a player may be one) is a person; anything else a creature.
      const playable = member && (!!CharacterFacts.given.ancestries()[member.raceId]
        || (Content.playableRaces as string[]).includes(member.raceId));
      // A person's ancestry is in their look; their note is what is going on with them (a creature's, what it is).
      // A creature that keeps the peace (a dog on a doorstep, a goat on a tether) is an animal about the place, not a
      // danger; what it is, its role says. One of the dead or a spirit who keeps it, and is a he or a she, is someone
      // (a drowned girl in a cell had been among the animals: play 8).
      const peaceable = !playable && w.test(ModuleWriter.call('peaceable', p.id));
      const soul = peaceable && p.members?.length === 1 && Bodies.soul(member!.raceId, w.one('pronouns', p.id));
      const animal = peaceable && !soul;
      // A creature its author gave a role is said by it ("the tall grey figure that walks the Long Man"), not by its
      // kind, which may be what the company has yet to find out (an automaton). In the dark neither is seen: a
      // revenant in a pitch-black crypt was "The risen dead · Revenant" (A Winter in Carth's friction 11, CTH-11).
      const note = dark ? undefined : (p.state ? undefined : p.condition) ?? (member && !playable && !animal
        && !p.role ? `${Content.race(catalog, member.raceId)?.name ?? member.raceId}` : undefined);
      // People are described when they follow a calling (a necromancer, a hired blade), creatures always.
      // In the dark they are heard, not seen: nothing of how many are hurt, how seasoned or how hardy (the
      // architecture review's H5: exact hit points beside "In the dark you can hear…").
      const look = dark || p.state || (playable && !p.members?.some(m => m.classId && m.classId !== 'commoner'))
        ? undefined : this.look(catalog, p.members ?? []);
      const name = Band.last(p, dark ? Strangers.called(at.campaign, p) : this.called(w, p.id, p.name));
      // A painting is of one person, of a people painted (see Sittings): not a band of goblins.
      const likened = playable && (p.members?.length ?? 1) === 1;
      // A creature is shown by its kind's painting, where its kind has one, and so is a band of a people met as
      // monsters, by the portrait its people's record names (see CreaturePortraits).
      const portrait = likened && at.campaign ? Portraits.of(at.campaign, p.id)
        : member && !dark ? PresentationResources.creaturePortraits().of(catalog, member.raceId) : undefined;
      // A beast by the beast's emblem, keeping the peace or not (hounds denned in a room are beasts too).
      const beast = !playable && !!member && catalog.isSpecies(member.raceId)
        && catalog.creature(member.raceId).kind === 'animal';
      const emblem = animal || beast ? 'animal' : playable && Emblems.has(member!.raceId) ? member!.raceId : undefined;
      const entry = !playable && member && !dark ? EncyclopediaEntry.creature(catalog, member.raceId) : undefined;
      return { id: p.id, kind: playable || soul ? 'person' : animal ? 'animal' : 'creature', name, ...(note ? { note } : {}),
        ...portrait ? { portrait } : {}, ...emblem ? { emblem } : {}, ...entry ? { entry } : {},
        ...Band.standing(p) > 1 ? { many: true } : {}, ...Bodies.isDevice(member?.raceId ?? '') && { device: true },
        ...(!dark && !p.state && p.activity ? { activity: p.activity } : {}), ...(look ? { look } : {}),
        ...(p.state ? { state: p.state === 'dead' ? 'dead' as const : 'down' as const } : {}), acts };
    }
    const counted = w.module.measures.some(m => m.name === 'quantity'), [coin, food] = ['gold', 'rations']
      .map(of => counted ? w.number(ModuleWriter.call('quantity', p.id, of)) : 0) as [number, number];
    const forSale = w.module.relations.some(r => r.name === 'forSale') && w.test(ModuleWriter.call('forSale', p.id));
    const owner = p.type === 'item' ? Treasure.theirs(w, p.id, at.campaign?.playerActor ?? 'party') : undefined;
    // Something growing is told by how it grows (its description), not by the name of its state.
    const note = p.condition && p.type !== 'scenery' ? p.condition : owner ? `${owner}'s` : p.within ? `in ${p.within}` : forSale ? 'for sale' : p.type === 'source' ? (p.intact === false ? 'destroyed' : acts.length ? 'can be read' : 'already read')
      : coin ? `${coin} coin` : food ? `${food} ration${food === 1 ? '' : 's'} left` : p.type === 'mechanism' ? 'mechanism' : undefined;
    const kind = p.type === 'item' && w.module.relations.some(r => r.name === 'itemKind') ? w.one('itemKind', p.id)
      : undefined, look = p.type === 'item' ? this.described(at.campaign.catalog, kind, p) : undefined;
    const use = p.type === 'item' && !dark ? Treasure.use(at.campaign.catalog, w, p.id) : undefined;
    const plate = p.type === 'item' ? PresentationResources.itemPlates().of(w, p.id, at.campaign.catalog) : undefined,
      entry = p.type === 'item' && !dark ? EncyclopediaEntry.thing(at.campaign.catalog, kind) : undefined;
    // A treasure or a wonder lying here, not for sale: what a delve is for, and led with (see Affordances).
    return { id: p.id, kind: ['mechanism', 'door'].includes(p.type) ? 'feature' : 'thing', name: p.name,
      ...p.within ? { within: p.within, ...p.on ? { on: p.on } : {} } : {}, ...(note ? { note } : {}),
      ...(look ? { look } : {}), ...use ? { use } : {}, ...plate ? { portrait: plate } : {}, ...entry ? { entry } : {},
      ...(p.type === 'item' && !forSale && !owner && Treasure.find(w, p.id)) || Treasure.coin(w, p.id) ? { valuable: true } : {}, acts };
  }
  // A thing is described in its kind's own words, unless those words are only its name.
  private static described(catalog: ItemCatalog, kind: string | undefined, p: { id: string; name: string }) {
    const told = kind ? catalog.find(kind) : undefined;
    return !told || [p.name, told.name].some(n => ScreenModel.bare(n) === ScreenModel.bare(told.description))
      ? undefined : told.description; }
  private static bare(s: string): string { return s.toLowerCase().replace(/^(an?|the) /, ''); }
  // The formations the company was formed as: every member holds them, so the first living one says.
  private static formations(campaign: CampaignView): Screen['formations'] {
    const ids = campaign.readout.partyIds, member = campaign.readout.creatures.find(c => ids.includes(c.id));
    return (member?.traits ?? []).map(id => Traits.table()[Identities.given.resolve('traits', id)]).filter(t => t?.category === 'party')
      .map(t => ({ name: t!.name, perks: (t!.perks ?? []).map(p => PerkText.of(p)) }));
  }
  // Where they stand is unlit or not: a flame borne burns there, and is put out and carried elsewhere (OR-8008).
  // Of the rows alone (see rows), no member's sheet (MemberSheets) is worked out (OR-9570): a list of the rows reads
  // only what each can be told to do (ScreenBeside.sheeted).
  private static party(view: PlayerSnapshot, campaign: CampaignView, grouped: Grouped,
    at: { unlit: boolean; bare: boolean }): MemberRow[] {
    const entities = campaign.module.entities, taken = new Set<string>(), { unlit, bare } = at;
    return view.party.map(m => {
      const ref = entities.find(e => e.creatureId === m.id)?.id,
        race = Content.race(campaign.catalog, m.raceId)?.name ?? m.raceId;
      const klass = Content.classes[m.classId as keyof typeof Content.classes]?.name ?? m.classId;
      // Their likeness chosen at creation, else the painting they were met in (one of their own people's, for one not
      // of the folk the old masters painted: see Sittings), the same on their page as where they were met.
      const creature = ReadoutReads.creature(campaign, m.id);
      const own = Portraits.own(campaign, creature?.likeness);
      const met = own ? undefined : Portraits.met(campaign, ref), likeness = own ?? met;
      const portraits = PresentationResources.companyPortraits(), likenesses = PresentationResources.likeness();
      const pronoun = ref ? portraits.said(campaign.world, ref) : undefined, trade = CharacterFacts.given.backgrounds()[m.backgroundId ?? ''];
      const background = trade && BackgroundCatalog.called(trade, pronoun);
      const face = Portraits.face(campaign, m, { pronoun, likeness }, taken);
      const emblems = [m.raceId, m.classId].filter((x): x is string => !!x && Emblems.has(x));
      const sheets = bare ? undefined
        : MemberSheets.of(m, campaign, grouped, { unlit, ...ref ? { ref } : {}, creature });
      return { id: m.id, ...(ref ? { ref } : {}), name: m.name, line: `${race} ${klass}`.toLowerCase(), emblems,
        ...Portraits.on(met || (own && likenesses.ids.has(own)) ? likenesses.portrait(likeness!) : undefined, face),
        ...face ? { face } : {}, ...m.classId ? { calling: m.classId } : {},
        ...(background ? { background } : {}), level: m.level, hp: m.hp, maxHp: m.maxHp, mana: m.mana,
        maxMana: m.maxMana, ...(m.maxSlots ? { slots: m.slots, maxSlots: m.maxSlots } : {}),
        ...(m.prepared ? { spells: this.prepared(m.prepared, m.ready ?? []) } : {}),
        experience: m.experience, gold: m.gold, next: Advancement.next(m.classId, m.level),
        ...this.progress(m.level, m.experience, Advancement.next(m.classId, m.level)),
        conditions: m.conditions.filter(c => !this.boon(c)).map(c => this.condition(c)), ...Standing.of(m),
        // A flame put out is carried, not a boon held (the body plan's light cell says it: WornSlots.lit).
        boons: m.conditions.filter(c => this.boon(c) && (unlit || !WornSlots.flames[c]))
          .map(c => `${this.condition(c)}${m.lasting?.[c] ? ` · ${FictionalTime.duration(m.lasting[c])} left` : ''}`),
        ...sheets && { abilities: sheets.abilities }, attributes: m.attributes ?? {},
        acts: ref ? Wards.mark(Illumination.mark([...grouped.members.get(ref) ?? [],
          ...this.orders(campaign, ref, grouped)]), member => this.warded(view, campaign, member)) : [],
        ...sheets && { overlays: sheets.overlays, ...sheets.sheeted } };
    }).map(row => bare ? ScreenBeside.sheeted(row) : row as MemberRow);
  }
  // Whether a member of the company (by their member id) bears a lasting ward already (see Wards).
  private static warded(view: PlayerSnapshot, campaign: CampaignView, member: string): boolean {
    const id = campaign.module.entities.find(e => e.id === member)?.creatureId, laid = Wards.laid();
    return !!view.party.find(p => p.id === id)?.conditions.some(c => laid.has(c));
  }
  // The member as the rules have them, and what a development would change, each with its command if offered.
  // What can be told to someone who has joined, from their own sheet (stay here): the act is the engine's, offered for
  // the retainer they joined as, which is not a member of the company's own (see Membership.enlist).
  private static orders(campaign: CampaignView, ref: string, grouped: Grouped): Act[] {
    const as = campaign.world.related('joinedAs').find(f => f.args[0] === ref)?.args[1];
    return as ? grouped.targets.get(as) ?? [] : [];
  }

  // How far a companion is from the next level, and what it brings: in a sentence, and as what it is (AR-05).
  private static progress(level: number, have: number, next: string[]): Pick<MemberRow, 'progress' | 'toward'> {
    const need = Advancement.threshold(level + 1), brings = next.length ? `, which brings ${next.join(', ')}` : '';
    if (need === Infinity) { return { progress: 'At the highest level' }; }
    return { toward: { level: level + 1, have, need, ready: need <= have }, progress: need <= have ? `Ready for level ${
      level + 1}${brings}: a night under a roof` : `${have} of ${need} experience to level ${level + 1}${brings}` };
  }
  // Each prepared spell by level, the ready ones first, as the company sheet lists them.
  private static prepared(prepared: string[][], ready: string[][]) {
    return prepared.flatMap((spells, i) => {
      const left = [...ready[i] ?? []];
      return spells.map(id => ({ level: i + 1, name: Content.abilities.find(a => a.id === id)?.name ?? id,
        ready: left.includes(id) && left.splice(left.indexOf(id), 1).length > 0, ...SpellSchools.field([id]) }))
        .sort((a, b) => Number(b.ready) - Number(a.ready));
    });
  }
  // Each overlay and what it actually contributed, so a player can see why a companion can do something.

  private static condition(id: string): string { return ConditionSense.name(id); }
  // A condition that helps (a lit torch, a blessing, a ward) is told apart from one that hurts.
  private static boon(id: string): boolean { return ConditionSense.helps(id); }
  // A thing whose use brings light: its effect applies a condition that grants it (a torch, a lantern).
  // How bright, 0 the brightest; none where it brings none.
  private static lights(use?: string): { bright: number } | undefined {
    const status = /^Apply (\w+) to/.exec(use ?? '')?.[1] ?? '';
    return ConditionSense.of(status)?.grants?.includes('light') ? { bright: CarriedFlame.bright(status) } : undefined;
  }
  private static items(campaign: CampaignView, grouped: Grouped, entities: Map<string, Entity>): ItemRow[] {
    const state = campaign.readout;
    const party = state.creatures.filter(c => state.partyIds.includes(c.id)), carried = ItemUses.carried(party);
    return party.flatMap(c => (c.state.inventory ?? []).map(i => {
      const catalog = campaign.catalog, d = catalog.get(i.definition), acts = grouped.items.get(i.id) ?? [];
      const kept = ItemUses.kept(catalog, i.definition, acts, carried);
      const plate = PresentationResources.itemPlates().kind(i.definition, catalog);
      const points = PresentationResources.readings().points(campaign.world, i.definition);
      const mends = ItemUses.mends(catalog.use(i.definition)), bright = this.lights(d.use);
      return { id: i.id, name: ItemCatalog.called(d, entities.get(i.id)?.name), kind: i.definition,
        description: ItemKnown.described(d), ...plate ? { plate } : {},
        owner: c.id, ownerName: c.name, equipped: !!i.equipped, ...ItemStow.of(catalog, c, i, !!bright),
        ...bright ? { light: true, ...bright } : {}, ...d.fuel ? { fuel: d.fuel } : {}, ...mends ? { mends } : {},
        ...d.charm?.gives?.includes('light') ? { shines: `${c.id === state.partyIds[0] ? 'your' : `${c.name}'s`} ${d.name.replace(/^the /i, '')}` } : {},
        acts, ...kept ? { kept } : {}, ...points ? { points } : {} };
    }));
  }
}
