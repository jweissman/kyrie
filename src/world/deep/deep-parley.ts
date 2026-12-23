import text from '../../../data/generation/deep/parley.kyrt' with { type: 'text' };
import { KyrTemplates } from '../kyr-template';
import { DeepKnown } from './deep-known';
import type { DeepLayout, DeepLink } from './deep-layout';
import type { DeepContent } from './deep-pacing';
import type { DeepGroup } from './deep-purposes';
import { Canon } from '../../canon/canon';

// What a band that talks says, and what comes of each answer to it (OR-1392, the thinking inhabitants' grammar): a
// problem with more than one answer, each read later by the place or by the band itself.
// - Talked round (talk_round), it lets the company be, and says what it has found when asked: the way it dug.
// - Lied to (pass_off), it takes the company for its own and lets the same slip at once; but after a night it knows
//   it was lied to, and falls on the company the next time it is met (data/rules/inhabitants.kyr).
// - Warned off (face_down), with nowhere of its own to fall back to, it quits the place once the company has gone,
//   and leaves what it had where it was.
// - Fought, it is dead, as any band.
// The way it dug is hidden until told, or found by searching where it starts.
export interface Parley {
  // The topic's label and the band's answer; the way it tells of ([level, role] of the connector's upper room), what
  // knowing it says, and what the band lets slip to one it takes for its own; its place once it has quit, and the
  // band again after a night to think, lied to.
  ask: string; tells: string; way: [string, string]; found: string; slips: string; quit: string; known: string;
  // What shows at the way onto its level once it has quit (OR-1449).
  sign?: string;
}
export class DeepParley {
  static readonly q = JSON.stringify;
  static readonly template = KyrTemplates.parse(text);
  private static kyr(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'deep parley');
  }
  // The connectors the bands met there hide (written here, not as a plain way).
  static ways(layout: DeepLayout, content: DeepContent[]): DeepLink[] {
    return content.flatMap(c => c.dwellers?.group.parley ? this.way(layout, c.dwellers.group.parley) ?? [] : []);
  }
  // Whether a band has speech (a people, or a kind whose record says its tongues) and a temper that hears words
  // (inhabitants.kyr, hears): the singing halls' cantors had none to say, being written by their kind (OR-10690).
  static speaks(g: DeepGroup): boolean {
    const spoken = !!g.ancestry || !!(Canon.creature(g.species!) as { tongues?: string[] }).tongues;
    return spoken && ['territorial', 'defensive', 'wary', 'proud'].includes(g.temperament);
  }
  // What it lets the company by for: as many coin as newcomers who bargain give a company that outmatches them
  // (DeepTime). Never a level's warden or keeper: what holds the bottom is not bought.
  static coin(count: number, level: number): number { return 5 * count * level; }
  static spoken(b: string, g: DeepGroup, level: number): string[] {
    if (!this.speaks(g)) { return []; }
    return [...g.ancestry ? [] : this.kyr('speaks', { b }), ...this.kyr('toll', { b, toll: String(this.coin(g.count, level)) })];
  }
  static lines(layout: DeepLayout, content: DeepContent[]): string[] {
    return content.flatMap(c => [...c.dwellers ? this.spoken(c.dwellers.id, c.dwellers.group, c.dwellers.level) : [],
      ...this.told(layout, c)]);
  }
  private static told(layout: DeepLayout, c: DeepContent): string[] {
    const p = c.dwellers?.group.parley, b = c.dwellers?.id;
    const level = layout.levels[c.room.level], entry = level && DeepKnown.entry(layout, level)?.id;
    return p && b ? [...this.band(layout, { b, room: c.room.id, p }),
      ...p.sign && entry ? this.kyr('gone', { b, entry, sign: this.say(b, p.sign) }) : []] : [];
  }
  private static way(layout: DeepLayout, p: Parley): DeepLink | undefined {
    const level = layout.levels.find(l => l.id === `${layout.site}_${p.way[0]}`);
    const from = level?.rooms.find(r => r.role === p.way[1]);
    return from && layout.links.find(l => l.between && l.a === from.id);
  }
  // A line of the band's, with the band named where it says {band}.
  private static say(b: string, s: string): string { return this.q(s.replaceAll('{band}', `{${b}}`)); }
  private static band(layout: DeepLayout, at: { b: string; room: string; p: Parley }): string[] {
    const { b, room, p } = at, told = `${b}_told`, way = this.way(layout, p), say = this.say.bind(this, b);
    return [...way ? this.kyr('hidden', { told, found: p.found, a: way.a, way: way.id, name: way.name, kind: way.kind,
      to: way.b, minutes: String(way.minutes) }) : this.kyr('open', { told, found: p.found }),
    ...this.kyr('band', { b, room, told, ask: say(p.ask), tells: say(p.tells), slips: say(p.slips), quit: say(p.quit),
      known: say(p.known) })];
  }
}
