import { Draw } from './land/draw';
import { Foundings } from './founding';
import sites from '../../data/generation/scenes/sites.json';
import { Terrain } from './land/terrain';
import { Histories } from './history/histories';
import { RegionEcology } from './region-ecology';
import { RegionGeography, type Seat } from './region-geography';
import { RegionRoads } from './region-roads';
import { RegionZones } from './region-zones';
import type { Region } from './region-writer';
import { KyrTemplates } from './kyr-template';
import text from '../../data/generation/scenes/sites.kyrt' with { type: 'text' };
import { RegionKey } from './region-key';

// The sites of a generated region as a stranger meets them. A site is seen for what it looks like (a lone tower, a
// grassed mound) until the company learns its name: from the people of the settlement it is reached from, who know
// what it is called and what is said of it, or, at the old sites, from the name cut over the door in the old script.
// A site in wild country stands in it, reached from the part it is in; deeper in, its track is not seen until
// someone finds it by searching there or is told the way. A site in open country stands in a stretch of its own,
// reached from the nearest road or settlement.
export class RegionSites {
  // How each kind of site is seen, what the folk say of it, and where an old one carries its name: the author's
  // (data/generation/scenes/sites.json).
  static readonly table = sites as { kinds: Record<string, { seen: string; look: string; said: string; cut?: string }>;
    gloss: { work: string; old: string; plain: string } };
  static readonly seen = this.pick('seen');
  // What the people nearby say of each kind of site.
  static readonly said = this.pick('said');
  // Where an old site carries its name.
  static readonly cut = this.pick('cut');
  static pick(field: 'seen' | 'look' | 'said' | 'cut'): Record<string, string> {
    return Object.fromEntries(Object.entries(this.table.kinds).flatMap(([k, v]) => v[field] ? [[k, v[field]!]] : []));
  }
  // What a site is called until its name is known: how it looks, and, where the region has others that look the
  // same, where it is (a grassed mound north of Faennslím; a cave in the hillside deep in Bruinforwest).
  static seenAs(seat: Seat, region: Region): string {
    const { site } = seat, seen = this.look(site, region);
    const like = region.sites.filter(s => s !== site && this.look(s, region) === seen);
    if (!like.length) { return seen; }
    const zone = RegionGeography.atlas(region).zones.find(z => z.id === site.zone);
    if (zone) {
      // Two alike in the same part of the same wild country: the eastern old workings, the western.
      const twin = like.find(s => s.zone === zone.id && s.part === site.part);
      const side = twin && RegionGeography.compass(RegionGeography.spot(region, twin.cell!), seat.spot);
      const which = side && side !== 'here' ? seen.replace(/^(a|an|the) /, `the ${side}ern `) : seen;
      // A side tells twins apart, and the wild country they are in tells them from others: "the north-western cave
      // in the hillside in the heart of Rhawtaur" was twelve words in every topic and aim that named it (play 10).
      const near = which !== seen ? `${({ heath: 'on', fell: 'on' } as Record<string, string>)[zone.wild] ?? 'in'} ${zone.naming.name}`
        : RegionZones.where(zone, site.part ?? 0);
      return like.some(s => s.zone === zone.id) ? `${which} ${near}` : `${seen} in ${zone.naming.name}`;
    }
    // Told apart from its likes by the side of the country it is on, and the land it stands in: never by the town it
    // lies from, which the company may not know ("a long mound south of Gatesend" had named a town nobody had told
    // of: OR-812).
    const side = this.side(seat, region), land = RegionGeography.country[region.terrain] ?? 'country';
    return `${side === 'here' ? seen : seen.replace(/^(a|an|the) /, `the ${side}ern `)} in the ${land}`;
  }
  // How a site looks from outside: a makers' work as its plan says, in the shape it has; anything else by its kind.
  static look(site: Region['sites'][number], region: Region): string {
    if (!site.work) { return this.seen[site.kind] ?? 'a place'; }
    const plan = Histories.plan(site.work.plan);
    return plan.looks?.[this.shape(region, site)] ?? plan.seen;
  }
  // Of the works of one plan in a country no two are laid out alike: each has the next of its plan's three shapes,
  // from a start drawn for the country.
  static shape(region: Region, site: Region['sites'][number]): number {
    const same = region.sites.filter(s => s.work?.plan === site.work!.plan);
    return (same.indexOf(site) + new Draw(`${RegionKey.of(region)}:${site.work!.plan}:shapes`).int(3)) % 3;
  }
  static readonly template = KyrTemplates.parse(text);
  private static group(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'sites');
  }
  static lines(region: Region, taken: Record<string, string> = {}): string[] {
    return RegionGeography.seats(region).flatMap(seat => this.seat(seat, region, !!taken[seat.site.id]));
  }
  private static seat(seat: Seat, region: Region, claimed: boolean): string[] {
    const q = JSON.stringify, { site } = seat, id = site.id;
    const where = this.where(seat, region), seen = this.look(site, region), said = this.toldWhere(seat, region);
    const great = !!site.work?.great, zone = RegionGeography.atlas(region).zones.find(z => z.id === site.zone);
    const hidden = great || (!claimed && (site.part ?? 0) > 0), tells = hidden || !!zone;
    const lines = [...this.stand(seat, region, { where, hidden }),
      // A work's own plan says how it looks; what is said here of it is the life of the place, told after.
      ...this.group('named', { id, told: q(`${site.name}: ${seen} in ${said}.${site.work ? '' : RegionGeography.meaning(site)}`),
        ambience: site.work ? ' as ambience' : '', scene: q(this.scene(seat, region)) }),
      // Where the name is cut over the door, the stone says it; elsewhere the place is known for what it is called.
      ...this.cut[site.kind] && !site.work ? [] : this.group('known', { id,
        told: q(`This is ${site.name}${this.worn(region, site) ? ', as the folk call it' : ''}.`) }),
      // A work's own people tell of it in its plan's words (RegionWorks); anything else, the innkeeper knows.
      ...site.work ? [] : this.asked(seat, region, said, tells)];
    // Every site's way can be learned, told landmark by landmark where it is in wild country; one deep in wild country
    // can also be found by searching where it starts. Told, it is a way the company can set out along (leadsVia).
    const ways = [...zone ? RegionZones.told(region, zone, site.part ?? 0) : [], `${id}_track`];
    lines.push(...this.group('leads', { id }), ...ways.flatMap(way => this.group('via', { id, way })));
    // Found by searching where its track starts, it is told from there, not from the wild's far edge as a teller would
    // (the cold play searched the old bank and was told the way from the edge of the wood: M17-22).
    const told = this.way(seat, region), here = `A track you had not seen goes off from here: the way to {${id}}.`;
    lines.push(...hidden && !great
      ? this.group('hiddenway', { id, told: q(told), room: RegionZones.room(zone!, site.part!), here: q(here) })
      : this.group('found', { id, told: q(told) }), ...hidden && !great ? this.hint(region, seat) : []);
    if (this.cut[site.kind] && !site.work) {
      const cut = (site.old ?? site.name).toUpperCase();
      lines.push(...this.group('letters', { id, cut: q(`${this.cut[site.kind]}: ${cut}.`) }));
    }
    return [...lines, ...this.old(site)];
  }
  // The innkeeper asked of a site, and asked again: the same answer, until the company has been there and seen for
  // itself what the folk say of it (WM-04: a den cleared, "There is always something living in it" was still the
  // answer, with the way there). Written here, not as the topic's own copy, which knows nothing of the place.
  private static asked(seat: Seat, region: Region, where: string, tells: boolean): string[] {
    const q = JSON.stringify, { site, town } = seat, id = site.id, keeper = `${town.id}_innkeeper`;
    const says = q(`'${site.name},' says {${keeper}}.${this.gloss(site)} '${this.saying(region, site)}'${tells
      ? ` And {${keeper}} tells you how to find it in ${where}.` : ''}`);
    return this.group('asked', { id, keeper, ask: q(`Ask {${keeper}} about {${id}}`), says,
      also: tells ? ` Assert knows(actor, ${id}_found).` : '', again: q(`Ask {${keeper}} again about {${id}}`) });
  }
  // An old place called by its Common meaning (see OldPlaces) has its old name cut on it, in its makers' letters: read
  // there, on arriving, it is learned, and said with the place from then on (T24-20).
  private static old(site: Region['sites'][number]): string[] {
    if (!site.old) { return []; }
    const q = JSON.stringify, id = site.id, letters = !!this.cut[site.kind] && !site.work;
    const cut = site.work ? 'Cut deep over the way in, in the makers\' letters'
      : 'Cut in the old stone, in the old letters';
    // Where its letters are what names it (a barrow's), they are read as its old name once they have named it, without
    // giving the name again: the letters had been told twice running, cut and then read (BL-09: WĪDBRYCG twice).
    return this.group('old', { id, told: q(`${site.name}: its makers called it ${site.old}.`),
      before: letters ? `knows(party, ${id}_named) and ` : '',
      cut: q(letters ? 'The letters are its makers\' own name for it.' : `${cut}: ${site.old.toUpperCase()}.`),
      known: q(`Its makers called it ${site.old}.`) });
  }
  // Where a track goes off unseen, something noticed there before anyone searches, once for the place, until the
  // way is found: searching had been a lottery played everywhere in case (REV-02).
  private static hint(region: Region, seat: Seat): string[] {
    const zone = RegionGeography.atlas(region).zones.find(z => z.id === seat.site.zone)!, part = seat.site.part!;
    const hint = RegionZones.table[zone.wild]?.hint, id = seat.site.id, room = RegionZones.room(zone, part);
    const first = region.sites.find(s => s.zone === zone.id && s.part === part && !s.work?.great) === seat.site;
    return hint && first ? this.group('hint', { id, room, hint: JSON.stringify(hint) }) : [];
  }
  // The way to a site, as the innkeeper tells it or as it is seen from somewhere high (see RegionSights): through its
  // wild country landmark by landmark to where its track starts, or where its track goes from. Named as the company
  // knows it when it reads it: the way to a timbered adit, or to Obscurusport once named.
  // Where another's track starts there too, it says so: from the tower the dam and the long mound had been told by the
  // same words, and read as a copy (cold play 3, CL-19).
  static way(seat: Seat, region: Region): string { return `The way to {${seat.site.id}}: ${this.route(seat, region)}.`; }
  // The way itself, landmark by landmark: what a view from up high says of it (RegionSights).
  static route(seat: Seat, region: Region): string {
    const id = seat.site.id, zone = RegionGeography.atlas(region).zones.find(z => z.id === seat.site.zone);
    const beside = zone && region.sites.find(s => s.id !== id && !s.work?.great && s.zone === zone.id
      && (s.part ?? 0) === (seat.site.part ?? 0));
    return zone ? `${RegionZones.route(region, zone, seat.site.part ?? 0)}, where the track to it starts`
      + `${beside ? `, beside the track to {${beside.id}}` : ''}`
      : `the track to it goes from {${this.start(seat, region).from}}`;
  }
  // The site's place and the track to it.
  private static stand(seat: Seat, region: Region, at: { where: string; hidden: boolean }): string[] {
    const q = JSON.stringify, { site } = seat, id = site.id, seen = this.seenAs(seat, region);
    const zone = RegionGeography.atlas(region).zones.find(z => z.id === site.zone), { where, hidden } = at;
    if (zone) {
      const from = RegionZones.room(zone, site.part ?? 0);
      const [x, y] = seat.spot;
      return this.group('zone', { id, name: q(site.name), zone: zone.id, x: `${x}`, y: `${y}`, seen: q(seen), from,
        track: q(`the track to {${id}}`), hidden: hidden ? ` hidden until ${id}_found` : '' });
    }
    const [x, y] = seat.spot, start = this.start(seat, region);
    // Known by the town it lies from only once that town is seen (OR-812): till then by its side of the country ("the
    // south-eastern fen"), or, in the middle of it, by what stands there.
    const country = RegionGeography.country[region.terrain] ?? 'country', side = this.side(seat, region);
    const land = side === 'here' ? `the ${country} about ${seen}` : `the ${side}ern ${country}`;
    return this.group('wild', { id, land: seat.land, where: q(where), x: `${x}`, y: `${y}`, country: q(land),
      town: seat.town.id, name: q(site.name), seen: q(seen), track: q(`the track to {${id}}`), from: start.from,
      taking: RegionRoads.time(start.minutes), hidden: hidden ? ` hidden until ${id}_found` : '' });
  }
  // Which of the sites in the same part of the same wild country this is, for its place on the chart.
  private static rank(region: Region, seat: Seat): number {
    return region.sites.filter(s => s.zone === seat.site.zone && s.part === seat.site.part).indexOf(seat.site);
  }
  // Where a track to a site in open country starts: the nearer of the nearest settlement and the nearest road.
  private static start(seat: Seat, region: Region): { from: string; minutes: number } {
    const land = RegionGeography.atlas(region).land, cell = seat.site.cell!;
    const town = { from: `${seat.town.id}_green`, gap: Terrain.distance(land, seat.town.cell!, cell) };
    const road = RegionGeography.roads(region).map(r => {
      const meet = r.route.cells
        .reduce((m, c) => Terrain.distance(land, c, cell) < Terrain.distance(land, m, cell) ? c : m);
      return { from: r.way, gap: Terrain.distance(land, meet, cell), along: RegionRoads.along(region, r, meet) };
    }).sort((a, b) => a.gap - b.gap)[0];
    // From a road, the road walked from its way room to where the track leaves it besides (see RegionRoads.along).
    const best = road && road.gap < town.gap ? road : { ...town, along: 0 };
    const track = Math.max(30, Math.round(best.gap * RegionRoads.minutesPerHour / 10) * 10);
    return { from: best.from, minutes: track + Math.round(best.along / 10) * 10 };
  }
  // Where a site is, as a fact or a teller says it: its land as the company knows it (by reference, so that a town
  // not yet seen is not named in the telling: "Black Keep: a walled keep on its rise in the fen east of Sedgebrook",
  // told at Brightford, had named Sedgebrook before it was seen: OR-942), or the wild country it stands in.
  private static toldWhere(seat: Seat, region: Region): string {
    return RegionGeography.atlas(region).zones.some(z => z.id === seat.site.zone) ? this.where(seat, region)
      : `{${seat.land}}`;
  }
  // The side of the country a site stands on, from the middle of the land (see seenAs).
  private static side(seat: Seat, region: Region): string {
    const { width, height } = RegionGeography.atlas(region).land;
    const centre = RegionGeography.spot(region, width * Math.floor(height / 2) + Math.floor(width / 2));
    return RegionGeography.compass(centre, seat.spot);
  }
  // Where a site is, as people say it: the wild country it stands in, or which way it lies from the settlement.
  // A site in its own stretch of country names that stretch, and no two stretches are called alike: where an earlier
  // site's stretch is already called by its way from the town (the woods south of Riverview), this one is called by
  // its way from the next nearest settlement, then by how it looks (OR-9213: two places called the woods south of
  // Riverview in one country).
  static where(seat: Seat, region: Region): string {
    const zone = RegionGeography.atlas(region).zones.find(z => z.id === seat.site.zone);
    if (zone) { return zone.naming.name; }
    const taken = new Set<string>();
    for (const other of RegionGeography.seats(region)) {
      if (other.site.zone !== undefined && RegionGeography.atlas(region).zones.some(z => z.id === other.site.zone)) {
        continue;
      }
      const name = this.ways(other, region).find(n => !taken.has(n))
        ?? `the ${RegionGeography.country[region.terrain] ?? 'country'} about ${this.seenAs(other, region)}`;
      if (other.site.id === seat.site.id) { return name; }
      taken.add(name);
    }
    return this.ways(seat, region)[0]!;
  }
  // A site's stretch of country by its way from each settlement, the one it is reached from first, then the nearest.
  private static ways(seat: Seat, region: Region): string[] {
    const land = RegionGeography.atlas(region).land, country = RegionGeography.country[region.terrain] ?? 'country';
    const cell = seat.site.cell!, towns = [seat.town, ...region.settlements
      .filter(s => s !== seat.town && s.cell !== undefined)
      .sort((a, b) => Terrain.distance(land, a.cell!, cell) - Terrain.distance(land, b.cell!, cell))];
    return towns.map(town => {
      const side = RegionGeography.compass(RegionGeography.spot(region, town.cell!), seat.spot);
      return `the ${country} ${side === 'here' ? 'around' : `${side} of`} ${town.name}`;
    });
  }
  // Whether the folk call a work by something other than what its letters say.
  private static worn(region: Region, site: Region['sites'][number]): boolean {
    const old = region.history?.works.find(w => w.id === site.id)?.old.name;
    return !!site.work && !!old && old.toLowerCase() !== site.name.toLowerCase();
  }
  // How a site looks, before or after its name is known: what it is, and its animals.
  private static scene(seat: Seat, region: Region): string {
    const { site } = seat, zone = RegionGeography.atlas(region).zones.find(z => z.id === site.zone);
    const habitat = zone ? RegionZones.habitat[zone.wild] : RegionEcology.habitat(region, site);
    const fen = habitat === 'fen' ? ' Reeds hiss in the wind.' : '';
    // A work's plan says how it looks; the place around it is the region's.
    const look = site.work ? '' : RegionGeography.looks[site.kind] ?? '';
    return `${look}${fen} ${RegionEcology.sign(habitat, site.id)}`.trim();
  }
  // What the folk say of a site: of a work, what they say of its makers' works; of anything else, of its kind.
  private static saying(region: Region, site: Region['sites'][number]): string {
    const makers = site.work && region.history?.makers.find(m => m.art === site.work!.art);
    return makers ? makers.said[Number(site.id.slice(1)) % makers.said.length]! : this.said[site.kind] ?? '';
  }
  // What a name means, as the people who say it would put it.
  private static gloss(site: { gloss?: string; tongue?: string; work?: object }): string {
    if (!site.gloss) { return ''; }
    const g = this.table.gloss;
    if (site.work) { return ` '${g.work}'`; }
    return ` '${Foundings.fill(site.tongue === 'Aenean' ? g.old : g.plain, { gloss: site.gloss })}'`;
  }
}
