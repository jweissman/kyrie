import type { Observation } from 'kyr-lang';
import { InstalledBy } from '../installed-by';
import { FictionalTime } from '../time';
import type { Part } from './asked-about';
import { GlanceLines } from './glance-lines';
import type { TrapsTold } from './made-out';

// The lines one installation tells of its own place run on as one paragraph; a feature or a sign stands alone.
// Paragraphs, each with its observations as parts and what each is (its facets), for the scene's budget (see
// SceneBudget.typed).
// What a trap that would hurt the company as it stands says of itself is told whole (asked), never held for a look:
// "A wire catches the light low across the way, at the height of an ankle" had been held where "Look closely at the
// wire across the way" stood first of the rows, and so had the wall carved all over (OR-12442). Made out by this very
// command, it is told by that, and its sign is held (over: MadeOut).
export class PlaceParagraphs {
  static of(lines: readonly { id: string; text: string }[], defs: Map<string, Observation>,
    certain: ReadonlySet<string> = new Set(), traps?: TrapsTold): { text: string; parts: Part[] }[] {
    const out: { text: string; from: string; parts: Part[] }[] = [];
    const signs = traps && GlanceLines.signs(lines, defs, traps.harms);
    const over = traps && GlanceLines.signs(lines, defs, traps.made);
    for (const line of lines) {
      const def = defs.get(line.id.split('@')[0]!), text = FictionalTime.prose(line.text);
      const runs = !certain.has(line.id)
        && (!def?.aspect || def.aspect === 'fixture' || def.aspect === 'weather' || def.aspect === 'ambience');
      const from = (runs && InstalledBy.of(def)) || '';
      const prior = out.at(-1);
      const part = { text, ...def?.teaches ? { teaches: def.teaches } : {},
        ...def?.aspect ? { aspect: def.aspect } : {}, ...def?.aspect === 'sound' ? this.heard(def) : {},
        ...signs?.has(line.id) ? { asked: true as const } : {}, ...over?.has(line.id) ? { over: true as const } : {} };
      if (prior && from && prior.from === from) { prior.text = `${prior.text} ${text}`; prior.parts.push(part); }
      else { out.push({ text, from, parts: [part] }); }
    }
    return out.map(({ text, parts }) => ({ text, parts }));
  }
  // Whose story a thing heard is of, by its installation: what one of the company asks is heard so (AskedAbout).
  private static heard(def: Observation): { story?: string } {
    const story = InstalledBy.of(def);
    return story ? { story } : {};
  }
}
