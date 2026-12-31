import { EntityIndex, type Entity } from 'kyr-lang';
import { BandFaces } from './band-faces';
import { Likeness, type Asked } from './likeness';
import { LikenessWords } from './likeness-words';
import { Sitters } from './sitters';
import { CompanyPortraits } from './company-portraits';
import { CompanySitters } from './company-sitters';
import { Joiners } from './joiners';
import type { Hung, Peopled } from '../ports/presentation-resources';

type Creature = Peopled['readout']['creatures'][number];
// What painting the world's people goes by (Sittings.sitting): who is given what, and in what country, so far.
interface Painting {
  chosen: Map<string, string | undefined>; given: Map<string, string>; taken: Set<string>[]; of: Map<string, number>;
  placed: (id: string) => boolean; creatures: Map<string, Creature>; sole: Map<string, string>; shun?: Set<string>;
  // What is seen of each of the world's people when they are met, by whom it is of.
  seen: Map<string, string[]>;
  // Whoever could come to be of the company, and the sitters the company and these are painted as (Joiners, DR-487).
  joining: ReadonlySet<string>; kept: Set<string>;
}

// Those painted, and the painting of the rest (an adventure's people, and a country's beyond), done when one of them is
// first asked after: they take nothing from anyone painted before them.
interface Sat { chosen: Map<string, string | undefined>; rest?: () => void }

// Who in a world is painted in what, the same wherever they are met: their own likeness, a sitter that fits them (see
// Sitters), or one for their work and what they are to others (see Likeness). No two people of one country hang in
// one painting: a country (all that is within the place its people's places are within: a generated country, an
// authored world) has its people's own likenesses taken first, then each of its people in the order the world holds
// them is given the best left that fits, or none. A widow in black and a sick child's mother of two villages had been
// one smiling woman gutting a fish (the cold evaluation), and the drover's wife a chandler's painting two towns off
// (M17-65): each home had been painted apart. Whoever comes later (a story begun in a town, a country beyond the
// march) takes nothing from anyone met before, and a painting held in a country before is given again only where
// nothing else fits as well, a march away; a country drawn beyond the march is drawn apart from them too (see held).
// It had been chosen apart from whoever else was on the page, so a brother met on the landing among five others was
// an old man in a window, and a young shepherd once he had joined (play 10). One of the company's own family is
// painted as what they are to the company (your mother), as well as what the world says of them.
interface Cast extends Sat { asked: Map<string, string | undefined> }
// work: one not yet done, gone on with by whoever asks first; chosen: those painted so far, each for good.
interface Casting { done?: Cast; work: Generator<void, Sat>; chosen: Cast['chosen'] }
export class Sittings {
  private static readonly cast = new WeakMap<object, Casting>();
  // How many are painted between two turns.
  private static readonly few = 12;
  // The painting someone is met in, if any; someone the world's people are not (one asked of by name alone) is given
  // one none of them hangs in. Worked out no further than to whoever is asked after, since what one is given turns only
  // on those before them: a life's first frame had waited while everybody in the country was painted (OR-14053).
  static of(campaign: Peopled, id: string): string | undefined {
    const at = this.begun(campaign);
    while (!at.done && !at.chosen.has(id)) { this.step(at); }
    if (at.chosen.has(id)) { return at.chosen.get(id); }
    const sat = this.sat(campaign), { chosen, asked } = sat;
    this.whole(sat);
    if (chosen.has(id)) { return chosen.get(id); }
    if (!asked.has(id)) {
      const taken = new Set([...chosen.values(), ...asked.values()].filter((p): p is string => !!p));
      asked.set(id, this.fit(campaign, id, { taken }));
    }
    return asked.get(id);
  }
  // Who is painted in what, worked out for the world as it stands a few at a time (EngineTakeUp.cast): in one piece it
  // had held a press for a tenth of a second (OR-10803).
  static *ready(campaign: Peopled): Generator<void, void> {
    const { module } = campaign, at = this.begun(campaign);
    // Left where someone asked meanwhile (sat, which finished it), or where the world has grown.
    while (!at.done && campaign.module === module) { if (!this.step(at)) { yield; } }
  }
  // Everyone's painting as worked out for the world as it stands, to be kept with it; and those kept, hung again in the
  // same world without being worked out (StartSnapshots: a sixth of a second of a first screen, OR-11262).
  static written(campaign: Peopled): Hung {
    return Array.from(this.whole(this.sat(campaign)).chosen, ([id, painting]) => [id, painting ?? null] as const);
  }
  static given(campaign: Peopled, hung: Hung): void {
    const chosen = new Map(hung.map(([id, painting]) => [id, painting ?? undefined]));
    this.cast.set(campaign.module,
      { done: { chosen, asked: new Map() }, chosen, work: this.sitting(campaign, chosen) });
  }
  private static begun(campaign: Peopled): Casting {
    const known = this.cast.get(campaign.module);
    if (known) { return known; }
    const chosen: Cast['chosen'] = new Map(), at = { chosen, work: this.sitting(campaign, chosen) };
    this.cast.set(campaign.module, at);
    return at;
  }
  private static step(at: Casting): Cast | undefined {
    const step = at.work.next();
    return step.done ? at.done = { ...step.value, asked: new Map<string, string | undefined>() } : undefined;
  }
  // Every painting the world's people hang in: what the world holds, not whom a page has asked after, so the same
  // commands draw the same country beyond the march (see Frontier).
  static held(campaign: Peopled): string[] {
    return [...new Set([...this.whole(this.sat(campaign)).chosen.values()].filter((p): p is string => !!p))].sort();
  }
  private static sat(campaign: Peopled): Cast {
    const at = this.begun(campaign);
    for (;;) { const cast = at.done ?? this.step(at); if (cast) { return cast; } }
  }
  private static whole(sat: Cast): Cast {
    sat.rest?.();
    delete sat.rest;
    return sat;
  }
  // Everyone the paintings are of, in the order the world came to hold them: each country's own likenesses taken
  // first, then each person given the next that fits their country, apart from what was given before them elsewhere.
  // Painted country by country, a country drawn later beyond the march, sharing the world's outermost place with the
  // first, had been painted before a ship's crew held long before it, and changed their faces (Aggie Nunn, when the
  // Wapshotts' fourth act came in): whoever the world holds later is painted after everyone it held before.
  // A placement that may wait (PendingPlacements.waits) is painted after everyone the world holds from the start,
  // from what they leave, apart from every other that may wait: so that whether and when it is taken up changes no
  // face but its own people's, the world installed whole and one that takes it up late alike. The traveller recruited
  // in the first taproom had changed face when the tinkers far off were taken up (OR-8742). A country drawn beyond the
  // march is painted after these too, so that its coming changes none of theirs (a1's tower's necromancer had lost
  // his scholar's painting to it).
  // One that waits through the first frame alone (last: the raiders' camp) is painted after all of these, with the
  // adventures' people: a story's faces do not turn on whether it was taken up before the camp or after it (OR-7850).
  // An adventure's people after all of these but those beyond: they are in the world from its start (AdventureHeads),
  // and take nothing the country's own were given before they were.
  private static *sitting(campaign: Peopled, chosen: Cast['chosen']): Generator<void, Sat> {
    const given = new Map<string, string>();
    const creatures = new Map(campaign.readout.creatures.map(c => [c.id, c]));
    const late = this.late(campaign), last = this.lastly(campaign);
    const countries = this.countries(campaign, creatures), of = new Map<string, number>();
    const taken: Set<string>[] = [], joining = this.joining(campaign, creatures);
    const kept = Joiners.ours(campaign, creatures);
    countries.forEach((people, n) => {
      taken.push(new Set([...kept, ...people.flatMap(id => late.has(this.module(id)) || last.has(this.module(id)) ? []
        : this.own(campaign, id) ?? [])]));
      for (const id of people) { of.set(id, n); }
    });
    const all = campaign.module.entities.map(e => e.id).filter(x => of.has(x));
    const eager = all.filter(id => !late.has(this.module(id))), mine = eager.filter(id => last.has(this.module(id))
      || this.adventure(campaign, id));
    const adventures = new Set(mine), own = eager.filter(id => !adventures.has(id)), work = new Map<string, string>();
    const at: Painting = { chosen, given, taken, of, creatures, placed: this.placing(campaign, creatures),
      sole: this.sole(campaign, own, creatures, work), seen: this.seen(campaign), joining, kept };
    yield;
    // Whoever could come along first, for the sitters of their callings; then everyone else, from who is left.
    const near = own.filter(id => !this.drawn(id));
    yield* this.paint(campaign, this.order(near.filter(id => joining.has(id)), at.placed), at);
    yield;
    yield* this.paint(campaign, this.order(near.filter(id => !joining.has(id)), at.placed), at);
    yield* this.waited(campaign, all.filter(x => late.has(this.module(x))), late, at);
    return { chosen, rest: this.last.bind(this, campaign, { at, mine, work, beyond: own.filter(this.drawn) }) };
  }
  private static last(campaign: Peopled, { at, mine, work, beyond }: { at: Painting; mine: string[];
    work: Map<string, string>; beyond: string[] }) {
    const sole = new Map([...at.sole, ...this.sole(campaign, mine, at.creatures, work)]);
    const ids = [...this.order(mine, at.placed), ...this.order(beyond, at.placed)];
    Array.from(this.paint(campaign, ids, { ...at, sole }));
  }
  // Whether anything says what someone is painted as (see order), worked out for each as they are come to.
  private static placing(campaign: Peopled, creatures: Map<string, Creature>): Painting['placed'] {
    return this.placed.bind(this, campaign, creatures, new Map<string, boolean>());
  }
  private static placed(campaign: Peopled, creatures: Map<string, Creature>, known: Map<string, boolean>, id: string):
    boolean {
    const placed = known.get(id) ?? (this.portrayed(campaign, id, creatures)
      || Likeness.placed(this.asked(campaign, id, creatures)));
    known.set(id, placed);
    return placed;
  }
  // Those that may wait, each placement from what the world's first people left, in a share of the paintings of its
  // own (shares), never one another holds: painted from the same leavings in sorted order, the brood's shepherd and a
  // story's bailiff had been one painting in cov11, and two placements could share one, whichever was taken up first.
  // Where its share has none of their station, the nearest of their sex and years in it; where none is left there,
  // they are met by their emblem, as a country beyond the march's people are. Never one of another's share: whoever
  // their own did not fit had been given any no one held at the start, and in five worlds of eight two or three people
  // of two stories hung in one painting (OR-11098). What they are given the country beyond avoids.
  private static *waited(campaign: Peopled, ids: readonly string[], late: Map<string, string>, at: Painting):
    Generator<void, void> {
    const left = at.taken.map(t => new Set(t)), kept = new Map(at.given), units = new Map<string, string[]>();
    for (const id of ids) {
      const unit = late.get(this.module(id))!;
      units.set(unit, [...units.get(unit) ?? [], id]);
    }
    const all = [...new Set(late.values())].sort();
    for (const unit of [...units.keys()].sort()) {
      const people = units.get(unit)!, own = people.flatMap(id => this.own(campaign, id) ?? []);
      const taken = left.map(t => new Set([...t, ...own]));
      yield* this.paint(campaign, this.order(people, at.placed),
        { ...at, given: new Map(kept), taken, kept: new Set(at.kept), shun: this.shares(campaign, all, unit) });
      for (const id of people) {
        const painting = at.chosen.get(id), n = at.of.get(id)!;
        if (!painting) { continue; }
        at.taken[n]!.add(painting);
        if (!at.given.has(painting)) { at.given.set(painting, String(n)); }
      }
    }
  }
  // Every painting but those of one placement's share: each painting (the old masters' and the peoples' portraits)
  // the share of one of the placements that may wait, by a hash of the world's seed and its id, the same whichever
  // of them the world holds yet.
  private static shares(campaign: Peopled, units: readonly string[], unit: string): Set<string> {
    const seed = campaign.readout.seed;
    const every = [...Likeness.ids, ...CompanyPortraits.all.map(p => `${CompanyPortraits.prefix}${p.id}`)];
    return new Set(every.filter(p => units[this.hash(`${seed}\u0000${p}`) % units.length] !== unit));
  }
  // The module someone is of, by their id (tinker2Apprentice__tomos), and the placements that may wait by module.
  private static module(id: string): string { return id.slice(0, Math.max(0, id.indexOf('__'))); }
  private static late(campaign: Peopled): Map<string, string> {
    return new Map((campaign.waits ?? []).filter(u => !u.last).flatMap(u => u.modules.map(m => [m, u.id] as const)));
  }
  private static lastly(campaign: Peopled): Set<string> {
    return new Set((campaign.waits ?? []).flatMap(u => u.last ? u.modules : []));
  }
  // Each in turn given the best left that fits their country, apart from what was given before them elsewhere.
  // One that may wait (shun: the paintings of the others' shares) is given one of its share none holds, else none:
  // met by their emblem, as the country beyond's are (see waited).
  private static *paint(campaign: Peopled, ids: readonly string[], at: Painting): Generator<void, void> {
    const { chosen, given, taken, of, joining, kept } = at;
    for (const [i, id] of ids.entries()) {
      if (i && !(i % this.few)) { yield; }
      const n = of.get(id)!, painting = joining.has(id) ? this.joiner(campaign, id, at) : this.person(campaign, id, at);
      chosen.set(id, painting);
      if (!painting) { continue; }
      taken[n]!.add(painting);
      if (!given.has(painting)) { given.set(painting, String(n)); }
      if (joining.has(id)) { kept.add(painting); for (const t of taken) { t.add(painting); } }
    }
  }
  // The painting of one of the world's people who is none of the company's and could not come to be.
  private static person(campaign: Peopled, id: string, at: Painting): string | undefined {
    const { given, taken, of, placed, creatures, sole, shun, seen, kept } = at, n = of.get(id)!;
    const held = new Set([...given].filter(([, c]) => c !== String(n)).map(([p]) => p));
    // A country drawn beyond the march gives its own people none the world holds already: where none is left,
    // they are met by their emblem (a ship's cook and an eel-man over the march had shared one). Nor does one whose
    // words place them nowhere, but a life's own cast (see order).
    const apart = this.beyond(id) || this.grown(id) || (!placed(id) && !this.life(id));
    const strict = new Set([...taken[n]!, ...given.keys()]), by = { creatures, sole, seen, kept };
    const share = shun && { taken: new Set([...strict, ...shun]), ...by };
    return share ? this.fit(campaign, id, share) ?? this.fit(campaign, id, { ...share, near: true })
      : this.fit(campaign, id, apart ? { taken: strict, ...by } : { taken: taken[n]!, held, ...by });
  }
  // The sitter of one who could come along (DR-487): of those nobody is painted in yet, the best for them, were it one
  // the country's writing gave somebody else (CommunityWriter.likenessOf), who is then given another; where the world
  // holds every one (a country far beyond the march), one of the townsfolk's and never one of another who could come.
  private static joiner(campaign: Peopled, id: string, at: Painting): string | undefined {
    const m = this.member(campaign, id, at.creatures)!, held = [...at.kept, ...at.given.keys()];
    const who = { ...this.asked(campaign, id, at.creatures), seen: at.seen.get(id) ?? [],
      key: this.key(campaign, id), raceId: m.raceId,
      ...m.classId ? { classId: m.classId } : {}, ...m.backgroundId ? { backgroundId: m.backgroundId } : {} };
    const apart = new Set([...held, ...at.shun ?? []]);
    // A child who could come along is met as a child, before any other child is (OR-12900).
    if (LikenessWords.small(who)) {
      return Likeness.of({ ...who, taken: apart }) ?? Likeness.of({ ...who, taken: new Set(held) });
    }
    return CompanySitters.of(who, apart) ?? CompanySitters.of(who, new Set(held)) ?? CompanySitters.of(who, at.kept);
  }
  // Whoever could come along and is of a people that has sat.
  private static joining(campaign: Peopled, creatures: Map<string, Creature>): Set<string> {
    return new Set([...Joiners.of(campaign)].filter(id =>
      CompanySitters.peoples.has(this.member(campaign, id, creatures)?.raceId ?? '')));
  }
  // What a choice among paintings is drawn by. A generated country's people are keyed by its world too: by id alone,
  // the first town's innkeeper of every world (region__s1_innkeeper) had been one face, the art-dealer's (CO-03).
  private static key(campaign: Peopled, id: string): string {
    return id.startsWith('region__') ? `${campaign.readout.seed}:${id}` : id;
  }
  // The order the world's people are painted in: the order the world holds them, but a life's own cast first (its
  // origin's people: the pedlar robbed on the road in, the boy in the bracken, the wagoner), met in its first steps
  // though the world holds them last (a country of two hundred had left them none: OR-1764); and whoever no word
  // places (painted only as one of the middling folk of their sex: OR-1761) after everyone it places, from what is
  // left, so that they never take a pedlar's painting nor hang in one another holds. A country drawn beyond the march
  // after all of these, so that its coming changes no face held before.
  static order(ids: readonly string[], placed: (id: string) => boolean): string[] {
    const rank = new Map(ids.map(id => [id, (this.life(id) ? 0 : this.drawn(id) ? 6 : this.grown(id) ? 4 : 2)
      + (placed(id) ? 0 : 1)]));
    return ids.map((id, i) => [id, i] as const).sort((a, b) => rank.get(a[0])! - rank.get(b[0])! || a[1] - b[1])
      .map(([id]) => id);
  }
  // One of a life's own cast: its origin's people.
  private static life(id: string): boolean { return id.startsWith('origin__'); }
  // One of the people the land grew (RegionElements: a lake's fisher, and whoever the fisher's story brings), painted
  // after everyone the country had before them and never in a painting one of those holds, so that a lake changes no
  // other face (OR-10375: cov11's cook and a circus hand had been left one painting between them).
  private static grown(id: string): boolean { return /^(region|x[mp]?\d+y[mp]?\d+)(__)?lk\d+/.test(id); }
  // One of an adventure's, whose way in the country has (their ids by RegionIds' grammar: province).
  private static adventure(campaign: Peopled, id: string): boolean {
    return id.startsWith('p') && this.entities(campaign).has(`region__gate_${this.module(id).slice(1)}`);
  }
  private static beyond(this: void, id: string): boolean { return /^x[mp]\d+y[mp]?\d+__/.test(id); }
  // Whoever came with a country drawn beyond the march, a story's people there with its own (xm1y0arcology__salvager,
  // who had been painted before the lake's fisher at home and taken his face from him).
  private static drawn(this: void, id: string): boolean { return /^x[mp]\d+y[mp]?\d+\w*__/.test(id); }
  // The people of each country, as the world holds them: a country by the first of its people, and its people in
  // turn, so that whoever the world comes to hold later is painted after everyone it held before.
  private static countries(campaign: Peopled, creatures: Map<string, Creature>): string[][] {
    const { entities } = campaign.module, all = this.entities(campaign);
    const start = new Map<string, string>(), by = new Map<string, string[]>(), groups = campaign.readout.inhabitants;
    for (const c of campaign.module.initial) {
      if (c.kind === 'assert' && c.call.name === 'at' && !start.has(c.call.args[0]!)) {
        start.set(c.call.args[0]!, c.call.args[1]!);
      }
    }
    for (const e of entities) {
      if (!Object.hasOwn(groups, e.id) || !this.member(campaign, e.id, creatures)) { continue; }
      let place = start.get(e.id) ?? '';
      for (let at = all.get(place)?.space; at?.parent && at.kind !== 'region'; at = all.get(place)?.space) {
        place = at.parent;
      }
      // One who begins nowhere (offstage, to come aboard later) is a country of their own, painted where the world
      // first held them: lumped with everyone else who begins nowhere, a country drawn later beyond the march had
      // taken a circus cook's painting from her (Aggie Nunn, when the Wapshotts' fourth act came in).
      const country = place || `@${e.id}`;
      by.set(country, [...by.get(country) ?? [], e.id]);
    }
    return [...by.values()];
  }
  // The one person a painting would be of: of a people the paintings are of (not a band, not a goblin), and not the
  // company itself. Whoever has joined the company is still the person they were met as.
  private static member(campaign: Peopled, id: string, creatures?: Map<string, Creature>): Creature | undefined {
    const members = campaign.readout.inhabitants[id];
    if (!members || members.length > 1 || id === campaign.playerActor) { return undefined; }
    const body = members[0] ?? `${id}_person`;
    const member = creatures ? creatures.get(body) : campaign.readout.creatures.find(c => c.id === body);
    const painted = member && (this.masters.has(member.raceId) || CompanyPortraits.peoples.has(member.raceId));
    return painted ? member : undefined;
  }
  // The peoples the old masters painted (data/paintings/likeness.json): humans. Every other people's one person is
  // painted in a portrait of their own people, their calling and how they present (CompanyPortraits: an elf
  // innkeeper had been a Dutch burgher, a lizardfolk guide his people's emblem), unless the world names their likeness.
  static readonly masters = new Set(['human']);
  // Whether someone is painted in a portrait of their own people (see masters): where their people's sheets paint
  // their calling at all; where none does, by the old masters by their work, as one of the folk the masters painted
  // is, never by their emblem alone. No people's sheets show a child of it (an elf boy of ten had been a grown elf):
  // a child is painted as the masters' children are, or by nobody (Likeness.child).
  private static portrayed(campaign: Peopled, id: string, creatures?: Map<string, Creature>): boolean {
    const member = this.member(campaign, id, creatures);
    return !!member && !this.masters.has(member.raceId) && !this.own(campaign, id) && CompanyPortraits.covers(member)
      && !LikenessWords.small(this.asked(campaign, id, creatures));
  }
  // The portrait of their own people for one who is not of the folk the old masters painted: of their calling, their
  // station, how the world says they present (else drawn from who they are), one none of their country hangs in
  // (pcs/<id>: see CompanyPortraits.prefix). Where every one of them is taken, none here (two elves of one green had
  // been one face): they are painted by the old masters by their work instead (see fit).
  private static portrait(campaign: Peopled, id: string, at: { key: string; taken: Set<string>;
    creatures?: Map<string, Creature> }): string | undefined {
    const member = this.member(campaign, id, at.creatures)!, sex = this.asked(campaign, id, at.creatures).sex;
    const prefix = CompanyPortraits.prefix, taken = new Set([...at.taken].filter(p => p.startsWith(prefix))
      .map(p => p.slice(prefix.length)));
    const face = CompanyPortraits.of({ raceId: member.raceId, ...member.classId ? { classId: member.classId } : {},
      ...member.backgroundId ? { backgroundId: member.backgroundId } : {}, ...sex ? { presentation: sex } : {},
      key: at.key }, taken, true);
    return face && `${prefix}${face.id}`;
  }
  private static own(campaign: Peopled, id: string): string | undefined {
    const w = campaign.world, own = w.relates('likeness') ? w.one('likeness', id) : undefined;
    return own ? this.entities(campaign).get(own)?.name ?? own : undefined;
  }
  // A world's entities by id (EntityIndex), for the readings above, each of which had gone through all of them for each
  // person (a world's thousands, for each of its hundreds of people: a third of the first look at a new life's world).
  private static entities(campaign: Peopled): ReadonlyMap<string, Entity> {
    return EntityIndex.of(campaign.module.entities).byId;
  }
  // Who of each work with a painting of its own is painted in it (CO-03): one worker in a world, the first in the
  // order the world holds them whom the world's seed favours (a hash of it and their id, one in four), so that it is
  // not the first town's innkeeper in every world, and those the world comes to hold later (a country drawn beyond
  // the march) change no one's held before. The first town's innkeeper had been the tavernkeeper's in every world.
  // first: those found already, by their work.
  private static sole(campaign: Peopled, ids: string[], creatures: Map<string, Creature>, first: Map<string, string>):
    Map<string, string> {
    const { seed } = campaign.readout;
    for (const id of ids) {
      if (Sittings.hash(`${seed}\u0000${id}`) % 4) { continue; }
      const work = Likeness.work(this.asked(campaign, id, creatures));
      if (work && !first.has(work)) { first.set(work, id); }
    }
    return new Map([...first].map(([work, id]) => [id, work]));
  }
  private static hash(text: string): number {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 16777619); }
    return h >>> 0;
  }
  private static fit(campaign: Peopled, id: string, at: { taken: Set<string>; held?: Set<string>;
    creatures?: Map<string, Creature>; sole?: Map<string, string>; seen?: Map<string, string[]>; near?: boolean;
    kept?: ReadonlySet<string> }): string | undefined {
    const asked = this.asked(campaign, id, at.creatures);
    // The likeness the country's writing gave them, unless one who could come along is painted in it (joiner).
    if (asked.own && at.kept?.has(asked.own)) { delete asked.own; }
    const sole = !at.sole || !Likeness.work(asked) ? undefined : at.sole.has(id);
    const key = this.key(campaign, id);
    const seen = (at.seen ?? this.seen(campaign)).get(id) ?? [];
    const masters = { ...asked, key, seen, taken: at.taken, ...at.held ? { held: at.held } : {},
      ...sole !== undefined ? { sole } : {}, ...at.near ? { near: true } : {} };
    // A sitter painted for the talk page first, where one fits (DR-379).
    const folk = this.member(campaign, id, at.creatures)?.raceId ?? '';
    const sitter = asked.own ? undefined : Sitters.of({ ...masters, folk });
    if (sitter) { return sitter; }
    // No child's painting is a lizardfolk's, nor another's whose people have a beast's head.
    if (!asked.own && LikenessWords.small(asked) && CompanyPortraits.beasts.has(folk)) { return undefined; }
    // Their own people's portrait, else, where every one of them is taken in their country, the old masters' by their
    // work (an elf innkeeper of a green of elves had been met by her emblem, a talk with no portrait: the world gate's
    // paintings, 22 of 834 first frames, once portraits-1129 painted every other people by their own sheets).
    if (this.portrayed(campaign, id, at.creatures)) {
      return this.portrait(campaign, id, { key, taken: new Set([...at.taken, ...at.held ?? []]),
        ...at.creatures ? { creatures: at.creatures } : {} }) ?? Likeness.of(masters);
    }
    const own = Likeness.of(masters);
    if (own || asked.before || !Likeness.plain(asked)) { return own; }
    // Where nobody is left who could be of their work, one of the country, plainly dressed; then the nearest of their
    // sex and years: a portrait before none, now that no velvet is given them.
    return Sitters.of({ ...masters, folk }, true) ?? Likeness.of({ ...masters, near: true });
  }
  // The lines a player reads of someone met, by whom they are of: what is seen of them where they stand, and how they
  // greet, what they say themselves left out (OR-11096: "A small grey woman sits on the tail-board …").
  static seen(campaign: Pick<Peopled, 'module'>): Map<string, string[]> {
    const told = new Map<string, string[]>(), { module } = campaign;
    for (const o of module.observations ?? []) {
      if (o.about) { told.set(o.about, [...told.get(o.about) ?? [], o.text]); }
    }
    const greets = new Map(module.initial.flatMap(x => x.kind === 'assert' && x.call.name === 'greeting'
      ? [[x.call.args[1]!, x.call.args[0]!] as const] : []));
    for (const e of greets.size ? module.entities : []) {
      const who = greets.get(e.id);
      const own = e.name.replace(/(?:^|(?<=\s))['‘"].*?['’"](?=\s|$)/g, ' ').trim();
      if (who) { told.set(who, [...told.get(who) ?? [], own]); }
    }
    return told;
  }
  private static asked(campaign: Peopled, id: string, creatures?: Map<string, Creature>): Asked {
    const w = campaign.world, entities = this.entities(campaign), member = this.member(campaign, id, creatures);
    const [name, ...rest] = entities.get(id)?.name.split(', ') ?? [];
    const kinship = w.relates('kinship') ? w.one('kinship', id) : undefined;
    // As it is written, its commas kept: they end its first clause ("a girl of eight, Lusk's daughter" is eight).
    const role = [rest.join(', '), kinship && entities.get(kinship)?.name].filter(Boolean).join(', ');
    const pronoun = w.relates('pronouns') ? w.one('pronouns', id) : undefined;
    const sex = /pron_he$/.test(pronoun ?? '') ? 'man' as const : /pron_she$/.test(pronoun ?? '') ? 'woman' as const
      : undefined;
    const own = this.own(campaign, id);
    return { ...campaign.plainFaces ? {} : { before: true as const },
      ...own ? { own } : {}, ...member?.backgroundId ? { background: member.backgroundId } : {},
      ...member?.professionId ? { profession: member.professionId } : {}, ...role ? { role } : {},
      ...name ? { name } : {}, ...sex ? { sex } : {} };
  }
  // The faces of a band in its fight (BandFaces), each of it of a people the paintings are of; none of a setting of its
  // own (painted, below).
  static band(campaign: Peopled, id: string, called?: string): ReadonlyMap<string, string> {
    const ids = new Set(campaign.readout.inhabitants[id] ?? []), name = this.entities(campaign).get(id)?.name ?? '';
    const members = campaign.canonless ? [] : campaign.readout.creatures.filter(c => ids.has(c.id)
      && (this.masters.has(c.raceId) || CompanyPortraits.peoples.has(c.raceId)));
    if (!members.length) { return new Map(); }
    // Whoever stands where the band does, or goes with the company (nowhere of their own): never one of these faces.
    const w = campaign.world, here = w.one('at', id);
    const near = [...this.whole(this.sat(campaign)).chosen].flatMap(([who, painting]) =>
      painting && [undefined, here].includes(w.one('at', who)) ? [painting] : []);
    return BandFaces.of({ name, ...called ? { called } : {} }, members, campaign.readout.seed, near);
  }
  // Whether someone is painted at all: one person, of a people who look like the folk in the paintings (a band of
  // goblins is not, nor a lizardfolk). The one gate of every reading above, so that whoever is met by their emblem is
  // never given a painting elsewhere: Gesk, a lizardfolk met by his emblem in Gatesend's taproom, had been the
  // ascetic's painting on his page and in a fight, and a bare glyph on the scene once he joined (OR-1070).
  // Nor anyone of a setting of its own (OR-9209): the old masters are the canon's people, never a panhuman future's
  // (Tethys's captain and station chief had been a squire and a lutenist); none, until its own are commissioned.
  static painted(campaign: Peopled, id: string): boolean {
    return !campaign.canonless && !!this.member(campaign, id);
  }

}
