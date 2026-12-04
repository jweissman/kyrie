import { Attending } from '../presentation/attending';
import type { Choice } from '../presentation/choice-list';
import type { SceneSubject } from '../presentation/scene';

// The acts that bear on a threat, for its gentle way past (Affordances.threat): those whose success changes it
// (settles, avoids or answers it: the raising ended, the hobs let be), by what their effects name. Never a talk that
// only begins (its talk_to addresses whoever it is), nor a question whose answer changes nothing of them: "Ask the man
// with the black candle who he is" had been led as the danger's way past him, red, and brought none (OR-6902).
export class ThreatBearing {
  static acts(s: SceneSubject, r: { schema: Map<string, string>; touches?: Map<string, Set<string>> }): Choice[] {
    return Attending.all(s.choices).filter(c => !!c.command && r.schema.get(c.command) !== 'talk_to'
      && !!r.touches?.get(c.command)?.has(s.id));
  }
  // Any of the place's own ways of ending a danger here, wherever it hangs (Affordances.ending): an act of its own or
  // its author's whose success changes a threat's standing. None where nothing threatens.
  static ending(s: SceneSubject, r: { authored: Set<string>; touches?: Map<string, Set<string>> },
    threats: Set<string>): Choice[] {
    if (!threats.size) { return []; }
    return Attending.all(s.choices).filter(c => c.command && !c.disabled && (c.own || r.authored.has(c.command))
      && [...r.touches?.get(c.command) ?? []].some(t => threats.has(t)));
  }
}
