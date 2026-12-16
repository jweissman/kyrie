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
// It comes out to the company the first time the company is in a room by its own, to see who is there (OR-9080;
// data/rules/inhabitants.kyr, comesOut):
// kept in a room off the way through, the captain had been gone round by every careful company that heard him (s0,
// five expeditions), so his words were never met; come out, it can be answered in the open, and left.
// The way it dug is hidden until told, or found by searching where it starts.
export interface Parley {
  // The topic's label and the band's answer; the way it tells of ([level, role] of the connector's upper room), what
  // knowing it says, and what the band lets slip to one it takes for its own; its place once it has quit, and the
  // band again after a night to think, lied to.
  ask: string; tells: string; way: [string, string]; found: string; slips: string; quit: string; known: string;
  // How it comes out to the company the first time the company is in a room by its own.
  comes: string;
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
  static lines(layout: DeepLayout, content: DeepContent[]): string[] {
    return content.flatMap(c => {
      const p = c.dwellers?.group.parley, b = c.dwellers?.id;
      const level = layout.levels[c.room.level], entry = level && DeepKnown.entry(layout, level)?.id;
      return p && b ? [...this.band(layout, { b, room: c.room.id, p }),
        ...p.sign && entry ? this.kyr('gone', { b, entry, sign: this.say(b, p.sign) }) : []] : [];
    });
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
    ...this.kyr('band', { b, room, told, ask: say(p.ask), tells: say(p.tells), slips: say(p.slips),
      quit: say(p.quit), known: say(p.known), comes: say(p.comes) })];
  }
}
