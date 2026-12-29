import { Harm } from '../rules/harm';
import { WrittenKyr } from './written-kyr';
import { Canon } from '../canon/canon';
import { type VocabularyContext, parseAbility, type Effect } from 'kyr-lang';
import { EffectShadows } from '../ports/effects';
import { Draw } from './land/draw';
import { Atlases } from './land/atlas';
import { RegionGeography } from './region-geography';
import { RegionZones } from './region-zones';
import type { Region, Site } from './region-writer';
import world from '../../data/generation/scenes/orsino-world.json';
import met from '../../data/generation/scenes/wonders.json';
import snares from '../../data/generation/scenes/snares.json';
import marvels from '../../data/generation/scenes/marvels.kyrt' with { type: 'text' };
import { KyrTemplates } from './kyr-template';
import { RegionKey } from './region-key';
import { MathematicalTraces } from './mathematical-traces';
import { RegionBooks } from './region-books';

interface Piece { name: string; text: string; effect?: string; omits?: Record<string, string>; source: string }
export interface Trap extends Piece { mechanism: string; sign: string; dc?: { alert: number; disable: number } }
// How a wonder stands in a country (data/generation/scenes/wonders.json): where, what it is called, how it is met,
// how it looks before anyone meets it, what it does to whoever does, and how it is after.
interface Met { where: 'wild' | 'within'; name: string; verb: string; seen: string; taken: string; after: string;
  // How it is noticed from the place before it (the edge of its wild country, the room before a work's inner way).
  sign?: string }
// A fragment of the country's history a wonder carries: the fact it teaches, and how the makers ended, as told.
export interface Fragment { fact: string; fate: string }
export type Wonder = [string, Piece & Met];
// How a mechanism is understood and dealt with (data/generation/scenes/snares.json).
interface Snare {
  called: string; sign: string; seen: string; ways: { id: string; label: string; needing: string; to: string }[];
}

// Orsino's wonders and traps in a generated country (data/generation/scenes/orsino-world.json): a wonder or two deep
// in its wild country, and within some of the makers' works, past their inner ways, things that do what Orsino says
// they do to whoever meets them, once; and on a work's inner way, a mechanism that goes off on whoever crosses it
// unless they see it and deal with it first. Only those whose effect Kyr can run are drawn. How each stands is the
// author's Kyr, in data/generation/scenes/marvels.kyrt (OR-2560); this draws them and fills it.
export class RegionMarvels {
  static readonly template = KyrTemplates.parse(marvels);
  static readonly wonders: Wonder[] = Object.entries((world as unknown as { wonders: Record<string, Piece> }).wonders)
    .filter(([key, w]) => w.effect && (met.wonders as Record<string, Met>)[key])
    .map(([key, w]) => [key, { ...w, ...(met.wonders as Record<string, Met>)[key]! }]);
  // Every trap there is and the harm it does, read of its effect's words once: read again of all hundred at each trap
  // a deep site set, twice over, they had been a quarter of its drawing (OR-13306).
  private static readonly harmful = Object.entries((world as unknown as { traps: Record<string, Trap> }).traps)
    .filter(([, t]) => t.effect).map(([key, t]) => ({ key, trap: t, harm: RegionMarvels.harm(t.effect!) }));
  // No trap in a work does more harm than a fall down a short stair would: three dice of six at the most. Deeper in
  // a deep site, worse ones are set (see within).
  static readonly traps = RegionMarvels.within(10.5);
  // A trap by its name and its article: "a tripwire", "an arrow", and "falling rocks", not "a falling rocks".
  static counted(name: string): string {
    return /[^s]s$/.test(name) ? name : `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;
  }
  // The traps that do no more harm than so much on an average roll, and more than so little where it is said.
  static within(cap: number, over = -1): [string, Trap][] {
    return this.harmful.filter(t => t.harm <= cap && t.harm > over).map(t => [t.key, t.trap]);
  }
  // The inner way of each plan a trap is set on, and past which a wonder may be.
  static readonly inner: Record<string, string> = { barrow: 'far', cistern: 'down', galleries: 'iron',
    abbey: 'cellar_stair', keep: 'cellar_door', singing_hall: 'through', tollhouse: 'strong_door', watchtower: 'spiral' };
  // The wild country's wonders: one in each of up to two of its parts, at the heart or the deep of it.
  static lines(region: Region): string[] {
    const atlas = RegionGeography.atlas(region);
    // None within two hexes of the reference game's town (see Atlas.clear).
    const deep = atlas.zones.map(z => RegionZones.landmarks(region, z))
      .map(marks => ({ at: marks.find(l => /_(heart|deep)$/.test(l.id)), edge: marks[0]?.id }))
      .filter(l => l.at && Atlases.clear(atlas, l.at.cell));
    const wild = new Draw(`${RegionKey.of(region)}:wonders`).shuffle(this.wonders.filter(([, w]) => w.where === 'wild'));
    return wild.slice(0, Math.min(2, deep.length))
      .flatMap((w, i) => this.wonder(w, deep[i]!.at!.id, 'wonder', { near: deep[i]!.edge }));
  }
  // What is in a work past its inner way: a trap on the way, more often than not; and in half the works that have
  // one, a wonder in the room beyond it, no two works of a country the same.
  static work(region: Region, site: Site,
    at: { plan: string; written: string[]; vocabulary: VocabularyContext }): string[] {
    const { plan, written, vocabulary } = at;
    const suffix = this.inner[plan], way = `${site.id}_${suffix}`;
    const ends = suffix ? WrittenKyr.of(written, vocabulary).ends(way) : undefined;
    if (!ends) { return []; }
    const draw = new Draw(`${RegionKey.of(region)}:${site.id}:within`), beyond = ends[1];
    const works = region.sites.filter(s => s.work).map(s => s.id), index = works.indexOf(site.id);
    const within = new Draw(`${RegionKey.of(region)}:within`).shuffle(this.wonders.filter(([, w]) => w.where === 'within'));
    const wonder = beyond && draw.chance(0.5) ? within[index % within.length] : undefined;
    return [...this.trap(region, site, way),
      ...RegionBooks.first(region) ? []
        : MathematicalTraces.lines(`${RegionKey.of(region)}:${site.id}:mathematics`, beyond!, `${site.id}_remainder`),
      ...wonder ? this.wonder(wonder, beyond!, 'wonder',
        { fragment: this.fragmentOf(region, site.work?.art), near: ends[0] }) : []];
  }
  // near: the place before it, where it is noticed from (see sign).
  static wonder([key, w]: Wonder, room: string, prefix = 'wonder', at: { fragment?: Fragment; near?: string } = {})
    : string[] {
    const { fragment, near } = at;
    const q = JSON.stringify, id = `${prefix}_${key}`, power = this.runs(w.effect!);
    // How it looks is told with the place, until it is met: a wonder is the first thing anyone would see there. One
    // whose power the game cannot yet bring about (Orsino's arcane symbols, whose focus also gives spell slots) is
    // met, and does nothing, rather than fail when it is touched.
    const said = { id, room, name: q(w.name), seen: q(w.seen), after: q(w.after), meet: q(`${w.verb} ${w.name}`) };
    return [...power ? this.kyr('power', { id, name: q(this.upper(w.name)), effect: q(w.effect!) }) : [],
      ...this.kyr('wonder', said), ...this.fragment(id, room, fragment),
      ...near && near !== room && w.sign ? this.sign(id, { near, room }, w.sign) : [],
      ...power ? this.kyr('answers', { id, room, taken: q(w.taken) }) : []];
  }
  // A group of the template, filled as values: its lines, or the lines given in its place (a mechanism's, with a line
  // for each of its ways written inside it).
  private static kyr(group: string, values: Record<string, string>,
    lines = this.section(group)): string[] {
    return KyrTemplates.declared(lines, values, `marvels ${group}`);
  }
  // A group's lines as written.
  private static section(group: string): string[] {
    return this.template.sections.filter(s => s.group === group).flatMap(s => s.lines);
  }
  // How a wonder is noticed from the place before it, until it is met: told there, and known from then as heard of,
  // its place on the company's map. Nothing had pointed at one, and no unguided walk of the first hour met any (the
  // boredom census, BO-01: none of 9 in a1).
  private static sign(id: string, at: { near: string; room: string }, sign: string): string[] {
    return this.kyr('sign', { id, room: at.room, near: at.near, sign: JSON.stringify(sign) });
  }
  // Met, a wonder within a work or a deep site shows how its makers ended, once, and the company keeps it (the sites
  // commission, item 3): the fact the great work's inference waits on. A company that never meets it never knows.
  private static fragment(id: string, room: string, f?: Fragment): string[] {
    if (!f) { return []; }
    const said = (met as unknown as { fragment: string }).fragment.replace('{fate}', f.fate);
    return this.kyr('fragment', { id, room, fact: f.fact, said: JSON.stringify(said) });
  }
  // A work's makers' fate, for a wonder within it to carry: only a people of makers the country's history has (the
  // kingdom's keeps and abbeys were not theirs).
  static fragmentOf(region: Region, art?: string): Fragment | undefined {
    const makers = region.history?.makers.find(m => m.art === art);
    return makers ? { fact: `history_${makers.art}_fate`, fate: makers.fate } : undefined;
  }
  // Whether every condition an effect applies is one the game runs.
  static runs(effect: string): boolean {
    return parseAbility('wonder', 'wonder', effect, EffectShadows.verb()).effects.flatMap(e => this.applied(e))
      .every(id => { const c = Canon.conditions[Canon.resolve('conditions', id)]; return !!c && !c.unsupported; });
  }
  private static applied(e: Effect): string[] {
    return e.kind === 'apply' ? [e.status] : e.kind === 'random' || e.kind === 'cycle' ? e.effects.flatMap(x => this.applied(x)) : [];
  }
  // A trap on a work's inner way: the mechanism, as anyone can see it; what looking closely at it shows, and the
  // ways of dealing with it that knowing that opens; what it does when it goes off; and the way after.
  private static trap(region: Region, site: Site, way: string): string[] {
    const draw = new Draw(`${RegionKey.of(region)}:${site.id}:trap`);
    if (!draw.chance(0.6)) { return []; }
    return this.snare({ id: site.id, way, trap: draw.pick(this.traps)[1] });
  }
  // A mechanism on a way, as a thing with its sign, what looking closely shows, the ways of dealing with it, what it
  // does when it goes off, and the way after; its ids begin with id (id_snare, id_trap). Under rock, Orsino's vines
  // are roots: nothing grows under a chalk mound (played in cov13's barrow). Set off from a pole's length away, it is
  // drawn, and says it went off on nothing ("a psychic scream assaults the mind" had been said, and nothing came of
  // it: the play-structure investigation's PT-34).
  // It is told by its way's own name, from either end ("across the way", in a hall of four ways: OR-12469). between:
  // the ends of a way whose name others there share (a deep site's passages), told with it.
  static snare(at: { id: string; way: string; trap: Trap; under?: boolean; between?: [string, string] }): string[] {
    const { way, trap: t, between } = at, site = { id: at.id }, id = `${at.id}_snare`;
    const how = (snares.mechanisms as Record<string, Snare>)[t.mechanism]!;
    const q = JSON.stringify, on = `{${way}}${between ? ` between {${between[0]}} and {${between[1]}}` : ''}`;
    const values = { id, site: site.id, way, mechanism: t.mechanism, effect: q(t.effect!),
      seen: q(how.seen.replace('{way}', on)), sign: q(how.sign.replace('{way}', on)), called: q(how.called),
      counted: RegionMarvels.counted(t.name),
      goes: q(`${at.under ? t.text.replace(/^Vines erupt/, 'Roots burst out') : t.text}.`) };
    const ways = how.ways.flatMap(w => KyrTemplates.fill(this.section('way'), { id, change: w.id, label: q(w.label),
      to: w.to, needing: w.needing }));
    return [...this.kyr('snare', values, [...this.section('snare'), ...ways, ...this.section('sprung')]),
      ...this.knowing(id, way, { how, seen: values.seen }), ...this.beyond(id, way, how)];
  }
  // Looked at closely by a company that can take none of the ways of dealing with it: what would (snares.json's
  // beyond and needs), any one of them.
  private static beyond(id: string, way: string, how: Snare): string[] {
    const s = snares as unknown as { beyond: string; needs: Record<string, string> };
    const needs = [...new Set(how.ways.map(w => w.needing))];
    const said = needs.map(n => s.needs[n] ?? n), list = said.length < 2 ? said.join('')
      : `${said.slice(0, -1).join(', ')} or ${said.at(-1)}`;
    return this.kyr('beyond', { id, way, needs: needs.map(n => `not meets(party, ${n})`).join(' and '),
      said: JSON.stringify(s.beyond.replace('{needs}', list)) });
  }
  // Whoever has a skill that both reads and deals with a mechanism knows it on sight (snares.json's reads).
  private static knowing(id: string, way: string, { how, seen }: { how: Snare; seen: string }): string[] {
    const reads = new Set((snares as { reads: string[] }).reads);
    const skills = [...new Set(how.ways.map(w => w.needing).filter(n => reads.has(n)))];
    if (!skills.length) { return []; }
    return this.kyr('knew', { id, way, skills: skills.map(k => `capable(party, ${k})`).join(' or '), seen });
  }
  // The harm an effect does on an average roll (see Harm).
  static harm(effect: string): number { return Harm.average(effect); }
  private static upper(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
}
