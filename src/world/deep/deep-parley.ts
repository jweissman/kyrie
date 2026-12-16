import text from '../../../data/generation/deep/parley.kyrt' with { type: 'text' };
import { KyrTemplates } from '../kyr-template';
import { DeepKnown } from './deep-known';
import type { DeepLayout, DeepLink } from './deep-layout';
import type { DeepContent } from './deep-pacing';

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
// What a lie believed lets slip of a way: in whose words, by whichever of the bands that tell of it (by).
interface Slip { b: string; slips: string; by: string[]; way?: string }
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
  // A way two bands tell of (the barrow's captain and his men, the robbers' tunnel) is written once, hidden until
  // the first of them tells it; the second's telling teaches the same, and a lie believed by either lets it slip, in
  // the first one's words (DeepTalkers, OR-9120).
  static lines(layout: DeepLayout, content: DeepContent[]): string[] {
    const told = new Map<string, Slip>();
    const bands = content.flatMap(c => {
      const p = c.dwellers?.group.parley, b = c.dwellers?.id;
      const level = layout.levels[c.room.level], entry = level && DeepKnown.entry(layout, level)?.id;
      return p && b ? [...this.band(layout, { b, room: c.room.id, p }, told),
        ...p.sign && entry ? this.kyr('gone', { b, entry, sign: this.say(b, p.sign) }) : []] : [];
    });
    return [...bands, ...[...told].flatMap(([t, f]) => this.kyr('slip', { b: f.b, told: t, slips: f.slips,
      deceived: `(${f.by.map(b => `deceived(${b}, party)`).join(' or ')})` }))];
  }
  private static way(layout: DeepLayout, p: Parley): DeepLink | undefined {
    const level = layout.levels.find(l => l.id === `${layout.site}_${p.way[0]}`);
    const from = level?.rooms.find(r => r.role === p.way[1]);
    return from && layout.links.find(l => l.between && l.a === from.id);
  }
  // A line of the band's, with the band named where it says {band}.
  private static say(b: string, s: string): string { return this.q(s.replaceAll('{band}', `{${b}}`)); }
  private static band(layout: DeepLayout, at: { b: string; room: string; p: Parley },
    ways: Map<string, Slip>): string[] {
    const { b, room, p } = at, way = this.way(layout, p), say = this.say.bind(this, b);
    const first = [...ways].find(([, f]) => way && f.way === way.id), told = first?.[0] ?? `${b}_told`;
    if (first) { first[1].by.push(b); } else { ways.set(told, { b, slips: say(p.slips), by: [b], way: way?.id }); }
    return [...first ? [] : way ? this.kyr('hidden', { told, found: p.found, a: way.a, way: way.id, name: way.name,
      kind: way.kind, to: way.b, minutes: String(way.minutes) }) : this.kyr('open', { told, found: p.found }),
    ...this.kyr('band', { b, room, told, ask: say(p.ask), tells: say(p.tells), quit: say(p.quit),
      known: say(p.known) })];
  }
}
