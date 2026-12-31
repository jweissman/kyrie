import text from '../../../data/generation/deep/sites.kyrt' with { type: 'text' };
import type { Defense } from './woods-counsel';
import { KyrTemplates } from '../kyr-template';
import { Canon } from '../../canon/canon';
import { ItemNames } from 'kyr-lang';
import { DeepLayouts, type DeepLayout, type DeepLink, type DeepRoom, type MeantLevel } from './deep-layout';
import { DeepDanger } from './deep-danger';
import { DeepMechanisms } from './deep-mechanisms';
import { DeepKnown } from './deep-known';
import { DeepLoosed } from './deep-loosed';
import { DeepParley } from './deep-parley';
import { DeepShortcuts } from './deep-shortcuts';
import { DeepPlans, type DeepPlan } from './deep-plan';
import type { DeepContent, DeepDwellers } from './deep-pacing';
import { DeepRooms } from './deep-rooms';
import { DeepTime } from './deep-time';
import { DeepHistory } from './deep-history';
import { DeepArgument } from './deep-argument';
import { Turns } from '../turns';
import { DeepRivals } from './deep-rivals';
import { DeepSounds } from './deep-sounds';
import { DeepCache } from './deep-cache';
import { DeepOrder } from './deep-order';
import { DeepBelow } from './deep-below';
import { DeepFloors } from './deep-floors';
import { DeepForks } from './deep-forks';
import { DeepTold } from './deep-told';
import { DeepGuarded } from './deep-guarded';
import type { DeepPurpose, Valuable } from './deep-purposes';
import type { Region, Site } from '../region-writer';
import { RegionMarvels, type Fragment } from '../region-marvels';
import { RegionKey } from '../region-key';

// A region's deep site, as Kyr: one of its first makers' works that goes down level after level, written from what
// it was for (its purpose: data/generation/deep) rather than from a plan's sections. Its levels and rooms where the
// layout put them, every way between them, the working parts that open and shut them, what each room holds by its
// place in its level's run, and at the bottom the keeper and what the makers died for. It is placed, named, told of
// and found as the makers' other works are (Histories, RegionSites); the rumours of it are its own.
export class DeepSites {
  // A kind of creature's defenses, as the catalog has them, or none for a kind it does not know (WoodsCounsel).
  // Whether a kind of creature is of the dead, as the catalog has it (the second expedition's blessing: TownReturn).
  static undead(species: string): boolean {
    try { return (Canon.creature(species) as { type?: string }).type === 'undead'; } catch { return false; }
  }
  static defenses(species: string): Defense[] {
    try { return (Canon.creature(species) as { defenses?: Defense[] }).defenses ?? []; } catch { return []; }
  }
  static readonly q = JSON.stringify;
  static readonly template = KyrTemplates.parse(text);
  // A group of the site's template (data/generation/deep/sites.kyrt), filled (OR-2155: the author's Kyr, as values).
  private static kyr(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'deep sites');
  }
  // rivals: whether another company races this one to it (a country's own deep work); not the catacombs under the
  // town the company begins in, which a country's one rival expedition does not go down (see RegionUndertown).
  static lines(...a: Parameters<typeof DeepSites.written>): string[] { return Turns.lines(this.written(...a)); }
  // The same, left between its ways, its rooms and what befell them (Turns: RegionWorks.written).
  static *written(region: Region, site: Site,
    at: { purpose: DeepPurpose; values: Record<string, string>; rivals?: boolean; buried?: string; wooded?: boolean;
      plan?: DeepPlan; tally?: { town: string; fee: (level: number) => number } }): Generator<string[], void> {
    const plan = at.plan ?? this.plan(region, site, at), { purpose, layout, key, content } = plan, values = at.values;
    const handled = this.handled(layout, content), order = DeepOrder.lines(layout, content, { purpose, key });
    const dealt = DeepRooms.dealt(content, { key, purpose });
    // What the kingdom after the makers did with it, and what its fall left there.
    const after = [...purpose.after?.[values.kingdomkind!] ?? [], ...purpose.fallen?.[values.fallen!] ?? []];
    const outside = (at.wooded ? purpose.wooded ?? purpose.outside : at.buried ? purpose.under ?? purpose.outside
      : purpose.outside).replaceAll('{oldup}', values.oldup!);
    yield [...this.kyr('water', {}), ...this.kinds(purpose, DeepHistory.kinds(after)),
      ...this.kyr('site', { site: site.id, name: this.q(values.name!), land: values.land!,
        outside: this.q(outside) }), ...this.marks(site.id, purpose, values),
      ...this.places(layout, purpose, at.buried ? { purpose, town: at.buried, wooded: !!at.wooded } : undefined),
      ...this.ways(layout, handled), ...DeepKnown.lines(layout),
      ...DeepMechanisms.lines(layout, { fate: values.fate!, oldup: values.oldup!,
        ...purpose.bane ? { bane: purpose.bane.cut, taught: `${site.id}_bane` } : {},
        ...purpose.mechanisms.brittle ? { kept: DeepRooms.called(purpose.mechanisms.brittle.keeps, purpose) } : {} },
      purpose.mechanisms),
      ...DeepShortcuts.lines(layout, purpose.mechanisms.shortcuts ?? [])];
    yield [
      // The earlier party's first camp is found first, from the top; those further down are the same party's again.
      ...content.flatMap(c => DeepRooms.lines(c, { site: site.id, key, purpose, dealt,
        ...this.fragment(region, purpose),
        ...content.find(x => x.special) ? { first: content.find(x => x.special)!.room.id } : {} })),
      ...this.ore(purpose, layout), ...this.rest(purpose, layout, content), ...DeepSounds.listening(layout),
      ...DeepHistory.finds(layout, purpose), ...DeepCache.lines(layout, purpose, { values, key }), ...order];
    yield [...this.heard(layout, content),
      ...DeepTime.lines(purpose, layout, content, { key, waves: this.waves(at) }),
      ...DeepParley.lines(layout, content),
      ...DeepLoosed.lines(layout, content, purpose.mechanisms.seal),
      ...DeepHistory.lines(layout, after, values),
      ...this.keeper(purpose, layout), ...this.kept(purpose, layout),
      ...at.wooded ? DeepBelow.lines(purpose, layout, key) : [],
      ...DeepForks.lines(layout, content), ...DeepTold.lines(plan),
      ...DeepFloors.lines(plan, { buried: !!at.wooded || !!at.buried }),
      ...at.tally ? this.priced(plan, at.tally) : [],
      // The first dungeon's two levels of serious resistance, each boss keeping a cache (OR-8900).
      ...at.wooded || at.buried ? DeepGuarded.lines(layout, content, { purpose, key }) : [],
      ...this.bane(purpose, layout), ...this.raised(purpose, layout, values),
      ...this.hooks(purpose, values, this.bane(purpose, layout).length > 0), ...this.answers(purpose, values, layout),
      ...DeepArgument.lines(layout, values, purpose),
      ...at.rivals === false ? [] : DeepRivals.lines(region, site, { layout, purpose, values }),
      ...this.land(purpose, layout, !!at.wooded)];
  }
  // What each of its bands is worth put down, to a town that keeps a tally of it, by the depth of its level (OR-11180).
  private static priced(plan: DeepPlan, { town, fee }: { town: string; fee: (level: number) => number }): string[] {
    return plan.bands.flatMap(b => this.kyr('worth', { town, id: b.id, coin: String(fee(b.level)) }));
  }
  // How it is entered, as it is laid out (the same draw as lines): its first level's mouth, and the room the mouth
  // opens on, where a way from outside comes in (the undercroft's old way: StockOpenings, OR-2320).
  static entry(region: Region, site: string, purpose: DeepPurpose, wooded: boolean)
    : { mouth: string; in: string } | undefined {
    const key = `${RegionKey.of(region)}:${site}:deep`;
    const laid = DeepLayouts.make(wooded ? DeepBelow.extend(purpose, key) : purpose, site, key);
    const [mouth, next] = laid.levels[0]?.rooms ?? [];
    return mouth && next ? { mouth: mouth.id, in: next.id } : undefined;
  }
  // A deep site's purpose and layout, as its lines are written from them: under the reference game's woods, one level
  // more below the makers' last (DeepBelow).
  static laid(region: Region, site: Site, at: { purpose: DeepPurpose; wooded?: boolean }):
    { purpose: DeepPurpose; layout: DeepLayout<MeantLevel>; key: string } {
    const key = `${RegionKey.of(region)}:${site.id}:deep`, purpose = at.wooded ? DeepBelow.extend(at.purpose, key) : at.purpose;
    return { purpose, layout: DeepLayouts.make(purpose, site.id, key), key };
  }
  // The site as a plan, before a line of it is written (DR-403): what the town reads, and what its lines come from.
  static plan(region: Region, site: Site, at: { purpose: DeepPurpose; wooded?: boolean }): DeepPlan {
    return DeepPlans.of(this.laid(region, site, at), { waves: this.waves(at), below: !!at.wooded });
  }
  // How many bands come in on each level, one after another: the first dungeon's go on coming.
  private static waves(at: { wooded?: boolean }): number { return at.wooded ? DeepTime.waves : 1; }
  // What a template written beside a deep site may name of it (OR-2134): what it is and its purpose's art, as values
  // its sections may be written for ("--- light if barrow", "if bone"), and the first room of each of its roles by the
  // role's name, run together (the barrow's light-box {vent}, its stair's foot {stairfoot}), so that what it writes is
  // where the site has it.
  static beside(purpose: DeepPurpose, layout: DeepLayout): Record<string, string> {
    const rooms = layout.levels.flatMap(l => l.rooms);
    const named: Record<string, string> = { [purpose.art]: purpose.art, [purpose.plan.kind]: purpose.plan.kind };
    for (const r of rooms) { named[r.role.replace(/_/g, '')] ??= r.id; }
    return named;
  }
  // The makers' marks at the way in, read with lore: what they did and held, which is their history (see marks).
  private static marks(id: string, purpose: DeepPurpose, values: Record<string, string>): string[] {
    const m = purpose.marks, q = this.q;
    if (!m || !values.makersfact) { return []; }
    return this.kyr('marks', { site: id, name: q(m.name), unread: q(m.unread), read: q(m.read), label: q(m.label),
      learned: q(`${values.craft} ${values.belief}`), fact: values.makersfact! });
  }
  // The levels and their rooms, each with how it looks; every room below the mouth is dark, and underground (the
  // galleries told themselves "outdoors", from the wild country the workings are in). A drowned level's rooms look as
  // they do once the water is down, and only then: the foot of a flooded stair had said "a floor of grey silt, ridged
  // where the water went out of it" under the black water, and a company took it for drained (the cold review's P0).
  // An unlit room whose role says how it is told in the dark is told so there, by touch, sound or smell.
  private static places(layout: DeepLayout, purpose: DeepPurpose,
    buried?: { purpose: DeepPurpose; town: string; wooded?: boolean }): string[] {
    const q = this.q, site = layout.site;
    return layout.levels.flatMap(level => [...this.kyr('level', { level: level.id, name: q(level.name), site }),
      ...level.rooms.flatMap(r => [...this.kyr('room', { room: r.id, name: q(r.name), level: level.id,
        air: r.open && !buried ? 'outdoors' : 'underground',
        seen: level.flooded ? `deepWater(${level.id}) == 0` : 'true', scene: q(this.scene(r, buried)) }),
      ...r.lit ? [] : [...this.kyr('unlit', { room: r.id }), ...this.dark(purpose, r)]])]);
  }
  private static dark(purpose: DeepPurpose, r: DeepRoom): string[] {
    const dark = purpose.roles[r.role]?.dark;
    return dark ? this.kyr('dark', { room: r.id, dark: this.q(dark) }) : [];
  }
  // A room as it looks: as it was made, or buried under a town, as its purpose says it then (a barrow's forecourt had
  // faced "the sunrise" from under Brightbridge; a mine's mouth under Porthalen had opened "in the hillside").
  private static scene(r: DeepRoom, buried?: { purpose: DeepPurpose; town: string; wooded?: boolean }): string {
    // Under the old woods there is no town above it: its own words for that, or as it was made (OR-643).
    const role = buried?.purpose.roles[r.role];
    const under = buried?.wooded ? role?.wooded?.[0] ?? (role?.buried ? r.scene : undefined) : role?.buried?.[0];
    return under ? under.replaceAll('{town}', buried!.town) : r.scene;
  }
  // The ways the mechanisms do not write themselves: the mouth, the galleries, the ladders, the ore pass.
  private static ways(layout: DeepLayout, handled: Set<string>): string[] {
    const q = this.q, mouth = layout.levels[0]!.rooms[0]!;
    return [...this.kyr('in', { site: layout.site, mouth: mouth.id }),
      ...layout.links.filter(l => !handled.has(l.id)).flatMap(l => this.kyr('way', { id: l.id, name: q(l.name),
        kind: l.kind, a: l.a, b: l.b, oneway: l.oneWay ? ' one way' : '', minutes: String(l.minutes),
        needs: l.needs ? ` needing ${l.needs.join(' or ')}` : '' }))];
  }
  private static handled(layout: DeepLayout, content: DeepContent[]): Set<string> {
    const parleyed = new Set(DeepParley.ways(layout, content).map(l => l.id));
    const flooded = new Set(layout.levels.filter(l => l.flooded).flatMap(l => l.rooms.map(r => r.id)));
    const vent = DeepMechanisms.room(layout, 'vent');
    return new Set(layout.links.filter((l: DeepLink) => l.mechanism || (!l.between && flooded.has(l.a))
      || (vent && l.b === vent.id && !l.between) || parleyed.has(l.id)).map(l => l.id));
  }
  // Where a company can rest (a hall, a store-room, an old camp), and what may find it there: the savage and the
  // territorial of a level go about it, and now and then one comes to wherever the company is on their level, the
  // longer it stays the likelier: one watch in twenty (one in a hundred had been as good as never; the owner, 26
  // November: far more fighting). Never one of the worst, nor a band graver than its level by the level's shape
  // (DeepRoom.threat): it holds its post, met by the way that tells of it. The narrows' mouther had followed s0's monk
  // to the pit of bones and felled all four of them there (OR-10951).
  private static rest(purpose: DeepPurpose, layout: DeepLayout, content: DeepContent[]): string[] {
    const rooms = layout.levels.flatMap(l => l.rooms), mouth = rooms[0]!.id;
    const restful = rooms.filter(r => purpose.rest?.includes(r.role) || content.some(c => c.room === r && c.special));
    const lines = [...this.kyr('levels', {}), ...this.kyr('hungry', { site: layout.site }),
      ...this.kyr('homeward', { site: layout.site, mouth }),
      ...rooms.flatMap(r => this.kyr('levelof', { room: r.id, level: layout.levels[r.level]!.id })),
      ...restful.flatMap(r => this.kyr('restful', { room: r.id }))];
    for (const c of content.filter(x => x.dwellers && !x.dwellers.elite && !x.room.threat
      && ['savage', 'territorial'].includes(x.dwellers.group.temperament))) {
      const id = c.dwellers!.id, level = layout.levels[c.room.level]!.id;
      lines.push(...this.kyr('wanders', { id, level, says: this.q(`Something is coming`
        + ` along ${purpose.walks?.[0] ?? 'the passage'} toward you: ${c.dwellers!.group.label}.`) }));
    }
    return lines;
  }
  // The land round it, while what keeps its bottom is there and after: told outside, and what each skill reads in it.
  // Under the old woods, what the ledge at the stair's foot shows of it, never the open country's (OR-1940).
  private static land(purpose: DeepPurpose, layout: DeepLayout, wooded: boolean): string[] {
    const land = wooded ? purpose.land?.wooded : purpose.land, site = layout.site, keeper = `${site}_keeper`, q = this.q;
    if (!land) { return []; }
    return [...this.kyr('blight', { site, keeper, text: q(land.blight) }),
      ...Object.entries(land.signs).flatMap(([skill, text]) => this.kyr('sign', { site, skill, keeper, text: q(text) })),
      ...this.kyr('healed', { site, keeper, text: q(land.healed) })];
  }
  // Who can be heard from the next room before they are met (see DeepSounds); a party's second kind too, where it lies
  // in wait or falls on whoever comes in: beside bats that only slink off, what waited with them had gone untold.
  private static heard(layout: DeepLayout, content: DeepContent[]): string[] {
    return content.flatMap(({ room, dwellers: d }) => d ? [...this.sounded(layout, room.id, d),
      ...d.beside && ['ambush', 'savage'].includes(d.beside.group.temperament)
        ? this.sounded(layout, room.id, d.beside) : []] : []);
  }
  private static sounded(layout: DeepLayout, room: string, d: Pick<DeepDwellers, 'id' | 'group' | 'elite' | 'holds'>):
    string[] {
    const { temperament, ancestry, species, heard } = d.group;
    return DeepSounds.lines(layout, { id: d.id, room, temperament, ...d.elite ? { elite: true } : {},
      ...ancestry ? { person: true } : {}, ...d.holds ? { heard } : {},
      ...species ? DeepSounds.of(species) : {} });
  }
  // What the site was worked for, where it was left: lumps of ore in the stopes and the tubs.
  private static ore(purpose: DeepPurpose, layout: DeepLayout): string[] {
    const ore = purpose.ore;
    if (!ore) { return []; }
    return layout.levels.flatMap(l => l.rooms).flatMap(r => Array.from({ length: ore.roles[r.role] ?? 0 },
      (_, n) => this.kyr('ore', { room: r.id, n: String(n), name: this.q(ore.name), kind: ore.kind })).flat());
  }
  // At the bottom of the makers' works: whatever they broke into, and what they died for, which it keeps (its heart's
  // level, where the old dark lies below it: DeepBelow).
  // It shrinks back into its refuge from what it fears, and keeps the heart while it is there: taken from under it, it
  // comes at once, in its own words or its kind's. The king had let his crown be lifted from his head, said "In a few
  // minutes it will be on you", and never came (cold play 4, CL-44; cold play 2, CL-10).
  private static keeper(purpose: DeepPurpose, layout: DeepLayout): string[] {
    const { id, heart, bottom } = DeepPlans.kept(layout), q = this.q, k = purpose.keeper;
    const words = Object.entries(k.words ?? {}).map(([w, text]) => ` ${w} ${q(text)}.`).join('');
    const refuge = bottom.find(r => r.role === k.refuge);
    const shrinks = refuge && k.fears ? ` Refuge ${refuge.id}. Fears ${k.fears}.` : '';
    const varied = (k.variations ?? []).map(v => ` Variant ${v}.`).join('');
    return this.kyr('keeper', { id, site: layout.site, label: q(k.label), heart: heart.id, role: q(k.role),
      species: k.species!, varied, level: String(DeepDanger.keeper(heart.level)), temperament: k.temperament,
      shrinks, words, item: q(purpose.objective.item), kind: purpose.objective.kind, robbed: k.robbed ? q(k.robbed) : '"{?o}"' });
  }
  // What is heard of the keeper from each way in to it, in its own words or its kind's, while it is there: whoever is
  // at the way in can tell that something keeps the hall, and is told how a fight with it would go
  // (Provocation.arrival; OR-13021). It keeps its ground: no noise draws it out, and it leaves no track.
  private static kept(purpose: DeepPurpose, layout: DeepLayout): string[] {
    const { id, heart } = DeepPlans.kept(layout), { species, temperament, heard } = purpose.keeper;
    return DeepSounds.lines(layout,
      { id, room: heart.id, temperament, ...heard ? { heard } : {}, ...DeepSounds.of(species!) });
  }
  // Where the makers left what the keeper cannot bear, and what reading their words tells of it. Once it is known, by
  // whatever way (the innkeeper's saying before setting out, the words cut below, the priest won over), it is an aim
  // toward the room it lies in until it is carried: asking before setting out had told the company of it and changed
  // nothing the descent then offered (Sprint 2, S2-4: the warrior's preparation counted for nothing).
  private static bane(purpose: DeepPurpose, layout: DeepLayout): string[] {
    const b = purpose.bane, room = b && layout.levels.flatMap(l => l.rooms).find(r => r.role === b.role);
    if (!b || !room) { return []; }
    const q = this.q, id = `${layout.site}_bane`, o = purpose.objective;
    const name = b.like?.name ?? DeepRooms.called(b.item);
    const until = o.goal && o.raised ? ` and not ${layout.site}_raised()` : '';
    return [...this.kyr('bane', { id, fact: q(b.fact), name: q(name), item: b.item, room: room.id, seen: q(b.seen) }),
      ...b.aim ? this.kyr('baneaim', { id, item: b.item, until, room: room.id, aim: q(b.aim) }) : []];
  }
  // Bringing up what they died for: to be done once its story is known, and told when it is done, which is when it
  // is first in daylight (come out by night, at first light, wherever the company then is).
  private static raised(purpose: DeepPurpose, layout: DeepLayout, values: Record<string, string>): string[] {
    const o = purpose.objective, site = layout.site, q = this.q;
    if (!o.goal || !o.raised) { return []; }
    // The aim names the site as the place it is, so the ways to it are known for the aim's (see Stakes).
    const [goal, raised] = [o.goal.replaceAll('{name}', `{${site}_site}`), o.raised.replaceAll('{name}', values.name!)];
    return this.kyr('raised', { site, text: q(o.text), goal: q(goal), raised: q(raised) });
  }
  // Who tells of it: the innkeeper and the merchant of the settlement nearest it, each in their own words, and the
  // merchant pays well for its ore.
  // Where it has a bane, the innkeeper's grandmother's saying names it: asking before setting out is the preparation
  // that changes the descent (Sprint 2, S2-4: the barrow's king could not abide the day, and only the embalmers' words,
  // far down, said so).
  private static hooks(purpose: DeepPurpose, values: Record<string, string>, baned: boolean): string[] {
    const q = this.q, w = values.w!, trade = purpose.hook.trade, ore = purpose.ore;
    const [first, second] = purpose.rumours.map(t => t.replaceAll('{name}', values.name!));
    // The saying is asked after, by one who has heard of the place: the bane's aim is uncovered by asking further, not
    // handed to anyone who asks about the place (OR-370; the quantity gate's first-town aims handed out, iscoed's
    // barrow and the undertown's both given with the innkeeper's first answer).
    const saying = baned && purpose.bane ? this.kyr('saying', { w, keeper: values.keeper!,
      ask: q(`Ask {${values.keeper}} what the old folk say of ${values.name}`),
      says: q(`{${values.keeper}} lowers {their ${values.keeper}} voice. 'My grandmother used to say it.`
        + ` ${purpose.bane.fact}'`) }) : [];
    // "Dayereth knows what is under the stones", a life was told; it had been down by the crypt, and she had nothing to
    // say of it (returner-v3-3, P112 and P179; OR-12253).
    const stones = saying.length && values.heard ? this.kyr('stones', { w, priest: values.priest!,
      says: q(`'You know the way down,' says {${values.priest}}. '${purpose.bane!.fact}'`) }) : [];
    // Under the reference game's woods, told of only to a company that knows the way down (values.heard): what is
    // under the stones is the shrine-keeper's to tell first (the woods' riddle), and told before it, the gold had led
    // to a place whose way nobody had found.
    const heard = values.heard ? ` and ${values.heard}` : ` and not knows(actor, ${w}_named)`;
    // Asked by the name the company has heard it by, where it has heard of it (OR-2030): "Ask Finnan about the
    // king-barrow" had named what only the answer tells, to a company told only of the barrow under the beeches.
    const about = values.heard ? values.name! : purpose.hook.topic;
    return [...this.kyr('rumour', { w, keeper: values.keeper!, ask: q(`Ask {${values.keeper}} about ${about}`), heard,
      says: q(`${first} {${values.keeper}} wipes the counter. '${this.lies(values.where!)} Go in daylight, and take`
        + ` more light than you think.'`) }), ...saying, ...stones,
      // What he names, the map names too (he says Lapisrecs; the mound had stayed "a great long mound with a door of
      // stone", and a cold player went to another: Mission 20's third round, D 104), though not the way there.
      ...second && trade ? this.kyr('trade', { w, merchant: values.merchant!,
        ask: q(`Ask {${values.merchant}} ${trade.topic.replace(purpose.hook.topic, about)}`),
        heard: values.heard ? ` and ${values.heard}` : '', says: q(`${second} {${values.merchant}} ${trade.says}`),
        story: purpose.objective.goal ? ` Assert knows(actor, ${w}_story).` : '' }) : [],
      // Half its worth, as a dealer pays for any valuable: at its whole worth one trip down the mine had paid 600
      // coin against a 50-coin debt (SI-07, the sites commission's walks).
      ...ore ? this.kyr('pays', { merchant: values.merchant!, kind: ore.kind,
        price: String(Math.max(1, Math.round(ore.worth / 2))) }) : [],
      ...this.brought(purpose, values),
      ...this.home(purpose, values)];
  }
  // The ore the company brought up and sold, answered by whoever bought it: what it is, and where the rest of it went,
  // which is the way deeper and what the makers died for there (the story, and with it the aim). Said once the buyer
  // keeps some, never before: a reason to go down again that grows from the first descent.
  private static brought(purpose: DeepPurpose, values: Record<string, string>): string[] {
    const q = this.q, w = values.w!, m = values.merchant!, said = purpose.hook.trade?.brought, ore = purpose.ore;
    if (!said || !ore) { return []; }
    const [ask, says] = [said.ask, said.says].map(t => t.replaceAll('{merchant}', `{${m}}`).replaceAll('{name}', values.name!));
    return this.kyr('brought', { w, merchant: m, ask: q(ask!), kind: ore.kind, says: q(says!),
      story: purpose.objective.goal ? ` Assert knows(actor, ${w}_story).` : '' });
  }
  // The town answering what the company did below (sprint 3: a settlement that responds): what it sold (the ore, or
  // what the makers left), shown where the buyer keeps it while he does; and the keeper of the inn hearing, once, that
  // the company has been below the first level, where the town says nobody goes.
  static answers(purpose: DeepPurpose, values: Record<string, string>, layout: DeepLayout): string[] {
    const q = this.q, w = values.w!, m = values.merchant!, k = values.keeper!, hook = purpose.hook, ore = purpose.ore;
    const below = layout.levels[1]?.rooms[0]?.id, at = values.keeperat;
    const kinds = ore ? [ore.kind] : Object.values(purpose.valuables ?? {}).flat().map(v => v.id);
    const sold = kinds.map(x => `itemKind(?o, ${x})`).join(' or ');
    return [...hook.trade?.shown && kinds.length ? this.kyr('shown', { w, merchant: m, sold,
      shown: q(this.named(hook.trade.shown, values)) }) : [],
    ...hook.below && below && at ? this.kyr('below', { w, below, at, keeper: k, said: q(this.named(hook.below, values)) })
      : []];
  }
  private static named(text: string, values: Record<string, string>): string {
    return text.replaceAll('{merchant}', `{${values.merchant!}}`).replaceAll('{keeper}', `{${values.keeper!}}`)
      .replaceAll('{name}', values.name ?? '');
  }
  // Where the innkeeper says it is: out in the country, or under the town ("It is out in under Lowmouth" was said).
  private static lies(where: string): string {
    return /^under /.test(where) ? `It is ${where}, below the vault.` : `It is out in ${where}.`;
  }
  // When it is brought home: the innkeeper who told of it hears what the company brought up, and keeps it a night.
  // Their words hold it in their hands, so they are said only while the company has it: Kynes had looked a long while
  // at a crown sold an hour before to the company's head (cold play 2, CL-09). Sold, it is heard of, not handled.
  private static home(purpose: DeepPurpose, values: Record<string, string>): string[] {
    const q = this.q, w = values.w!, k = values.keeper!, home = purpose.hook.home, kind = purpose.objective.kind;
    if (!home || !purpose.objective.goal) { return []; }
    const gone = `{${k}} hears it all out, and asks where it is now, and is told. 'Well. Tonight you eat and sleep on`
      + ` the house all the same. I will be telling this for a year.'`;
    return this.kyr('home', { w, keeper: k, kind, tell: q(`Tell {${k}} what you brought up out of ${values.name}`),
      home: q(home.replaceAll('{keeper}', `{${k}}`).replaceAll('{name}', values.name!)), gone: q(gone) });
  }
  // What a deep site holds that no catalog does: its ore, and what the makers died for.
  private static kinds(purpose: DeepPurpose, left: Valuable[]): string[] {
    const q = this.q;
    const ore = purpose.ore, o = purpose.objective, b = purpose.bane;
    return [...ore ? this.treasure(ore.kind, ore) : [],
      ...b?.like ? this.kyr('like', { kind: b.item, name: q(b.like.name), base: b.like.base, text: q(b.like.text),
        grants: b.like.grants ? ` granting ${b.like.grants}` : '', worn: b.like.worn ? ` worn as ${b.like.worn}` : '' })
        : [],
      ...this.treasure(o.kind, { name: o.item, worth: o.worth ?? DeepRivals.worth, weight: o.weight ?? 30,
        text: o.text }),
      ...[...Object.values(purpose.valuables ?? {}).flat(), ...left].flatMap(v => this.treasure(v.id, v))];
  }
  private static treasure(kind: string, t: { name: string; worth: number; weight: number; text: string }): string[] {
    return this.kyr('treasure', { kind, name: this.q(t.name), worth: String(t.worth), weight: String(t.weight),
      text: this.q(t.text) });
  }
  // What a wonder met in it tells of its makers (RegionMarvels.fragmentOf), where they are the country's.
  private static fragment(region: Region, purpose: DeepPurpose): { fragment?: Fragment } {
    const fragment = RegionMarvels.fragmentOf(region, purpose.art);
    return fragment ? { fragment } : {};
  }
  // A catalog item by its own name: "a lantern".
  static called(id: string): string { return ItemNames.called(Canon.item(id)?.name ?? id.replace(/_/g, ' ')); }
}
