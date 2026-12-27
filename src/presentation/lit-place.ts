import type { Observation } from 'kyr-lang';
import { AskedAbout } from './asked-about';
import { GlanceLines, type Lighting } from './glance-lines';
import type { Exchange, ExchangeLine } from './narrator';
import type { PlayerSnapshot } from './player-view';
import { Presence } from './presence';
import { SceneBudget } from './scene-budget';
import { SpeechTurns } from './speech-turns';

type Seen = { line: ExchangeLine; def: Observation };
// A place first seen by a light lit where the company stands is told as a place come to is, in its three sentences
// (SceneBudget) with what lies here by name (GlanceLines.contents), and the rest waits for a look. All that a candle
// showed on the ledge under the fallen stones had been told at once as what the act changed: the hall, the door and
// its makers' name, the roots, the bell and the marks, nineteen clauses, the heaviest page of four first hours. What
// bears on anything the company may come to know is told whole, and so is a danger. A place seen before is recalled
// (Readings.again).
export class LitPlace {
  // Whether an act brought light to where the company stood in the dark.
  static lit(before: PlayerSnapshot, after: PlayerSnapshot): { lit?: true } {
    const [was, now] = [before, after].map(s => s.observations.some(o => o.id === Presence.darkness.id));
    return before.location?.id === after.location?.id && was && !now ? { lit: true } : {};
  }
  // What came of an act (exchange), its lines so told where it lit the place, and as they are anywhere else. Whoever
  // the light has shown is said to be there: on the ledge under talirawe's stones "Talk to someone" had become "Talk to
  // Laucian Siannodel", and the page had not said that anyone was there (OR-12443).
  static told(at?: Lighting, exchange?: Exchange): ExchangeLine[] {
    if (!exchange) { return []; }
    if (at) {
      exchange.lines = [...this.glanced(at, exchange.lines), ...at.who ? [{ text: at.who, kind: 'change' as const }] : []];
    }
    return exchange.lines;
  }
  private static glanced(at: Lighting, lines: ExchangeLine[]): ExchangeLine[] {
    const seen = this.seen(at, lines), scene = seen.find(s => this.scene(s.def, at.here));
    if (!scene || at.recall.saw(scene.def.id)) { return lines; }
    const others = seen.filter(s => s !== scene);
    // A trap set harms as it stands, and a band's leavings warn of it: said, as a clue is. And a sound is not shown by
    // the light: one first heard now is somebody's words, as the bitten hand's, whose rows had stood here with no word
    // of a hand (OR-12450).
    const whole = others.filter(s => this.bears(at, s) || at.warns(s.def) || s.def.aspect === 'sound'
      || (!!s.def.about && at.traps.get(s.def.about)));
    // So is anything that came of it besides (a hall beheld), and the place then by its first sentence.
    const news = lines.filter(l => !l.update && l.kind !== 'telling' && !seen.some(s => s.line === l));
    const spent = [...news, ...whole.map(s => s.line)].reduce((n, l) => n + SceneBudget.count(l.text), 0);
    const trimmed = GlanceLines.trim(scene.line.text);
    const text = spent + SceneBudget.count(trimmed) > SceneBudget.sentences ? SpeechTurns.part(trimmed, 0) : trimmed;
    let room = SceneBudget.sentences - spent - SceneBudget.count(text);
    const held = new Set(others.filter(s => {
      const fits = whole.includes(s) || SceneBudget.count(s.line.text) <= room;
      room -= fits && !whole.includes(s) ? SceneBudget.count(s.line.text) : 0;
      return !fits;
    }).map(s => s.line));
    if (!held.size && text === trimmed) { return lines; }
    const contents = at.contents({ defs: at.defs,
      told: seen.filter(s => !held.has(s.line)).flatMap(s => [s.def.about, s.def.place]) });
    const last = lines.findLastIndex(l => seen.some(s => s.line === l) && !held.has(l));
    return lines.flatMap((l, i) => held.has(l) ? [] : [l === scene.line ? { ...l, text } : l,
      ...i === last && contents ? [{ text: contents.text, kind: 'change' as const }] : []]);
  }
  // The lines told of what was seen, each with its observation, by what it was made from.
  private static seen(at: Lighting, lines: ExchangeLine[]): Seen[] {
    return lines.flatMap(line => {
      const def = at.defs.get((line.source ?? '').split('@')[0]!.replace('observation:', ''));
      return def ? [{ line, def }] : [];
    });
  }
  private static scene(def: Observation, here: string): boolean {
    return def.place === here && !def.about && (def.anchor ?? 'at') === 'at' && (def.aspect ?? 'fixture') === 'fixture';
  }
  private static bears(at: Lighting, { line, def }: Seen): boolean {
    const part = { text: line.text, ...def.teaches ? { teaches: def.teaches } : {},
      ...def.aspect ? { aspect: def.aspect } : {} };
    return AskedAbout.marked(at, [{ parts: [part] }]).some(p => p.parts.some(x => SceneBudget.bears(x)));
  }
}
