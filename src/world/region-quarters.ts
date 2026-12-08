import table from '../../data/generation/town/quarters.json';
import type { Region } from './region-writer';
import { ModuleSource } from 'kyr-lang';
import { KyrTemplates } from './kyr-template';
import community from '../../data/generation/town/community.kyrt' with { type: 'text' };

interface Street { name: string; scene: string }
interface Quarter { name: string; heart: string; roles: string[]; street?: Street }
// A quarter laid on a town: its places (by role), the role of its heart, and the street made for it where it had no
// open place of its own.
interface Laid { quarter: Quarter; places: string[]; heart: string; street?: Street }
const quarters = table as unknown as { least: number; quarters: Record<string, Quarter> };

// The quarters of a generated town (the owner, 6 November: a town of navigable organization, not a directory of
// places): what data/generation/town/quarters.json says of each, laid on the places the town was written with. Each
// place a town has is written by its writer as the town's id and its role (s1_shop, s1_waterside, s1_u_store), and
// keeps its containment in the town; a quarter is where it lies (inQuarter) and where it is walked to (heartOf). A town
// of fewer places than the table's least has none; a quarter the town has no place for is not one.
// A quarter is come into at an open place of its own, a square, a street, a bank, never by a shop's door (the owner's
// play of 7 November, in Reedford: Go… sent the company to "the market", and it came into the herb-shop). Where the
// table names a street for a quarter with no open place (the market street), it is made, and the quarter is come into
// there; with none, its places are the heart's, where their doors are. And the heart's quarter is called as the town
// calls its heart ("the market-place"), not by the table's word for every town's ("the green").
// Ways follow topology (the owner, 9 December: "we should never show more than four items"; the lead's call): a place
// of the town in another quarter opens off that quarter's heart, not off the green, so the green holds its own few
// places, a way to each other quarter, and the roads; Lowmouth's landing had held twenty ways, a directory again.
export class RegionQuarters {
  // Each quarter declared as values (ModuleSource: the parser's fields for its lines, their Kyr beside them), never
  // read back as text (3 December).
  private static by(construct: string): { generator: string; construct: string } {
    return { generator: 'region-quarters', construct };
  }
  // The country's lines with each town's quarters laid on them: each place in a quarter apart from the green re-pointed
  // to open off its heart, the streets made, and each quarter's facts.
  static laidOut(region: Region, lines: string[]): string[] {
    const kyr = this.text(lines), out = [...lines], added: string[] = [];
    for (const [town, laid] of this.towns(region, kyr)) {
      this.repoint(town.id, laid, { lines: out, kyr });
      for (const [id, { quarter, places, heart, street }] of Object.entries(laid)) {
        if (street) { added.push(...this.street(town.id, id, street)); }
        added.push(ModuleSource.entity(this.by('Entity'), `${town.id}_q_${id}`, 'quarter',
          this.named(quarter.name, { town, heart, written: kyr })),
        ModuleSource.asserted(this.by('Initially'), 'heartOf', `${town.id}_q_${id}`, `${town.id}_${heart}`),
        ...[...places, ...street ? [heart] : []]
          .map(r => ModuleSource.asserted(this.by('Initially'), 'inQuarter', `${town.id}_${r}`, `${town.id}_q_${id}`)));
      }
    }
    return [...out, ...added];
  }
  // Lines written into the country apart from its own (the undertown under the company's home, its Hall and hill, in a
  // part of their own: RegionWriter.company), each place of them in a quarter the town has apart from the green made
  // to open off that quarter's heart, as the country's own are (laidOut): the corn-store off the market street.
  static repointed(region: Region, body: string[], lines: string[]): string[] {
    const kyr = this.text(body), own = this.text(lines), out = [...lines];
    for (const [town, laid] of this.towns(region, kyr)) { this.repoint(town.id, laid, { lines: out, kyr: own }); }
    return out;
  }
  // Lines as their Kyr, a value's by its Kyr.
  private static text(lines: string[]): string[] {
    return lines.map(l => ModuleSource.is(l) ? ModuleSource.read(l).kyr : l);
  }
  // Each town of the country with its quarters laid, where it has places enough for them.
  private static towns(region: Region, kyr: string[]): [Region['settlements'][number], Record<string, Laid>][] {
    return region.settlements.flatMap(s => {
      const roles = this.roles(s.id, kyr);
      return roles.filter(r => !r.includes('_')).length < quarters.least ? []
        : [[s, this.laid(roles, this.open(s.id, kyr))] as const];
    }) as [Region['settlements'][number], Record<string, Laid>][];
  }
  // The street made for a quarter with no open place of its own: a way to it from the green, and what is seen there
  // (community.kyrt's `street`).
  private static street(town: string, id: string, street: Street): string[] {
    return KyrTemplates.declaredWhere(this.template, 'street', { t: town, q: id, name: street.name,
      scene: street.scene }, 'quarters');
  }
  private static readonly template = KyrTemplates.parse(community);
  // The heart a place of the town opens off, by its role (its id less the town's): that of the quarter apart from the
  // green it was laid in, else of the one its role names (a room of the Hall, the corn-store under the company's home);
  // none for the green's own, and for a quarter's heart.
  private static heart(role: string, laid: Record<string, Laid>): string | undefined {
    const [green, ...others] = Object.values(laid);
    if (green!.places.includes(role) || green!.quarter.roles.includes(role)) { return undefined; }
    const q = others.find(o => o.places.includes(role)) ?? others.find(o => this.of(role, o.quarter));
    return q && q.heart !== role ? q.heart : undefined;
  }
  // Each passage between the green and a place of another quarter, made to go from that quarter's heart instead.
  private static repoint(town: string, laid: Record<string, Laid>, at: { lines: string[]; kyr: string[] }) {
    const green = `${town}_green`, way = /^\s*Passage \S+ .*? is \w+ between (\S+) and (\S+?)\b/;
    const token = new RegExp(`\\b${green}\\b`, 'g'), own = `${town}_`;
    at.kyr.forEach((k, i) => {
      const m = way.exec(k), other = m && (m[1] === green ? m[2] : m[2] === green ? m[1] : undefined);
      const heart = other?.startsWith(own) && this.heart(other.slice(own.length), laid);
      if (heart) {
        at.lines[i] = at.lines[i]!.replace(token, `${own}${heart}`); at.kyr[i] = k.replace(token, `${own}${heart}`);
      }
    });
  }
  // The roles of the places a town was written with, directly within it (its rooms and buildings). A town has
  // quarters by its own places' (one word: s1_shop), as it had before what is under and above it was placed in them.
  static roles(town: string, written: string[]): string[] {
    const within = new RegExp(`^ {2}Place ${town}_([a-z]+(?:_[a-z]+)*) "[^"]*" is (?:room|building) within ${town}\\b`);
    return [...new Set(written.flatMap(l => within.exec(l)?.[1] ?? []))];
  }
  // The roles of the town's open places: those a way goes to that is not a door (a path to the waterside, a road to
  // the heart), as against a room come into by its door.
  static open(town: string, written: string[]): Set<string> {
    const way = new RegExp(`^ {2}Passage \\S+ "[^"]*" is (\\w+) between (\\S+) and (\\S+)\\b`), out = new Set<string>();
    for (const line of written) {
      const m = way.exec(line);
      if (!m || ['door', 'doorway'].includes(m[1]!)) { continue; }
      for (const side of [m[2]!, m[3]!]) {
        const role = side.startsWith(`${town}_`) ? side.slice(town.length + 1) : '';
        if (/^[a-z]+$/.test(role)) { out.add(role); }
      }
    }
    return out;
  }
  // Whether a role is a quarter's by the table: by the whole role, else by its last word (u_store is a store).
  private static of(role: string, quarter: Quarter): boolean {
    return quarter.roles.includes(role) || quarter.roles.includes(role.split('_').at(-1)!);
  }
  // Each quarter the town has an open place for, with them, come into at its own heart where that is open, else at the
  // first of its open places, else at the street the table makes for it; the rest with the first (the green), whose
  // heart is always the town's heart. A role the green names whole is the green's, whatever its last word (u_yard).
  static laid(roles: string[], open: Set<string>): Record<string, Laid> {
    const all = Object.entries(quarters.quarters), out: Record<string, Laid> = {};
    const [first, main] = all[0]!;
    out[first] = { quarter: main, places: roles.filter(r => main.roles.includes(r)), heart: main.heart };
    const taken = new Set(out[first].places);
    for (const [id, quarter] of all.slice(1)) {
      const places = roles.filter(r => !taken.has(r) && this.of(r, quarter));
      const heart = [quarter.heart, ...places].find(r => places.includes(r) && open.has(r));
      if (heart) {
        out[id] = { quarter, places, heart };
      } else if (quarter.street && places.length) {
        out[id] = { quarter, places, heart: `q_${id}_way`, street: quarter.street };
      }
      places.forEach(r => taken.add(r));
    }
    const placed = new Set(Object.values(out).flatMap(o => o.places));
    out[first]!.places.push(...roles.filter(r => !placed.has(r)));
    return out;
  }
  // A quarter's name, or where the table says "{heart}", the name of its heart as the town was written with it, less
  // the town's own name ("the market-place of Reedford" is the market-place).
  private static named(name: string, at: { town: { id: string; name: string }; heart: string; written: string[] }):
    string {
    if (!name.includes('{heart}')) { return name; }
    const line = at.written.find(l => l.startsWith(`  Place ${at.town.id}_${at.heart} "`));
    const heart = /^ {2}Place \S+ "([^"]*)"/.exec(line ?? '')?.[1] ?? 'the green';
    const town = at.town.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return name.replace('{heart}', heart.replace(new RegExp(` (?:at|of|in|by) ${town}$`), ''));
  }
}
