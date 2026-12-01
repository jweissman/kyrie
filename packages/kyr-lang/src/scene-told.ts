import type { SceneWhere } from './scene-acts';
import type { Beat, SceneAct } from './scene-types';

// What a run of beats tells, as one passage of the engine's (a Says, a Result, a Greets): narration as written, and
// each line said in the prose's own convention, tagged at its first sentence the first time its speaker speaks in
// the passage and untagged after (`'It rings,' says Ysmay. 'Where it rings high it will hold you.'`). The player's
// lines are "you say". A parenthetical is how it is said (`says Rabin, low`). A direction that brings on a cast member
// by name in capitals and moves them to a place the sets know is that move (`*DIEGO … lumbers down the street.*`);
// what is only heard (O.S., V.O.), a name the engine does not hold, and a direction that moves someone to no place it
// knows are seams.
export interface Told { text: string; acts: SceneAct[]; moves: string[] }
const going = new RegExp(String.raw`\b(lumbers|walks|comes|goes|runs|steps|strides|wanders|climbs|arrives|enters|limps|`
  + String.raw`hurries|heads|crosses|moves)\b(?:\s+(?:down|up|into|to|onto|across|along|through|towards?|over|out to|`
  + String.raw`back to|in to))?\s+(?:the\s+)?([a-z][\w-]*(?:\s+[a-z][\w-]*)?)`);
const leaving = /\b(leaves|exits|goes out|walks out|walks off|is gone)\b/;
export class SceneTold {
  static told(beats: readonly Beat[], at: SceneWhere): Told {
    const parts: string[] = [], acts: SceneAct[] = [], moves: string[] = [], tagged = new Set<string>();
    for (const b of beats) {
      if (b.kind === 'speech') {
        parts.push(this.said(b.speaker, b.parentheticals, b.words, { at, tagged, line: b.line }));
        parts.push(...b.directions.map(d => this.direction(d, at, b.line, moves)));
        acts.push(...b.acts);
      } else if (b.kind === 'narration') {
        parts.push(this.direction(b.text, at, b.line, moves)); acts.push(...b.acts);
      } else if (b.kind === 'plain') {
        parts.push(this.names(b.text, at, b.line));
      } else if (b.kind === 'acts') {
        acts.push(...b.acts);
      }
    }
    return { text: parts.filter(Boolean).join(' '), acts, moves };
  }
  static sentences(words: string): string[] {
    return words.split(/(?<=[.?!])\s+(?=['"(A-Z])/).map(s => s.trim()).filter(Boolean);
  }
  private static said(speaker: string, parentheticals: readonly string[], words: string,
    by: { at: SceneWhere; tagged: Set<string>; line: number }): string {
    const { at, tagged, line } = by, you = /^(PROTAGONIST|YOU)$/.test(speaker);
    const who = you ? { id: 'you', tag: 'you' } : at.names.speaker(speaker);
    if (!who) {
      const cast = at.names.cast.map(c => c.id).join(', ') || 'none';
      throw new Error(`${at.file}:${line}: ${speaker} is no one the cast names (cast: ${cast})`);
    }
    const how = parentheticals.flatMap(p => {
      if (/^(O\.S\.|V\.O\.|O\.C\.)$/.test(p)) {
        at.seams.push({ file: at.file, line, kind: 'heard', text: `${speaker} (${p})`,
          wants: 'a said line\'s sense (heard, not seen): the narratology of 1 December' });
        return [p === 'V.O.' ? 'in voice-over' : 'out of sight'];
      }
      return [p];
    });
    const text = this.names(words, at, line);
    if (tagged.has(who.id)) { return `'${text}'`; }
    tagged.add(who.id);
    const [first = '', ...rest] = this.sentences(text);
    const verb = you ? 'you say' : `says ${who.tag}`;
    const head = /[?!]$/.test(first) ? first : `${first.replace(/[.,;:]$/, '')},`;
    return `'${head}' ${verb}${how.map(h => `, ${h}`).join('')}.${rest.length ? ` '${rest.join(' ')}'` : ''}`;
  }
  // A direction told as written; one that brings on someone by name and moves them is also that move.
  private static direction(text: string, at: SceneWhere, line: number, moves: string[]): string {
    const who = at.names.introduced(text);
    if (who) {
      const to = going.exec(text), off = leaving.test(text);
      const place = to ? at.names.place(to[2]!.split(/\s+/)[0]!) ?? at.names.place(to[2]!) : undefined;
      if (place && at.names.sets.some(s => s.id === place)) {
        moves.push(`Assert at(${who}, ${place}).`);
      } else if (off && at.here) {
        moves.push(`Retract at(${who}, ${at.here}).`);
      } else if (to || off) {
        at.seams.push({ file: at.file, line, kind: 'direction', text: `*${text}*`,
          wants: `a place the sets know for ${who} to go to (told only)` });
      }
    }
    const caps = /^([A-Z][A-Z' -]*[A-Z])\b/.exec(text)?.[1];
    const tag = caps && who ? at.names.speaker(caps)?.tag : undefined;
    return this.names(tag ? `${tag}${text.slice(caps!.length)}` : text, at, line);
  }
  // The protagonist named as the engine names the company; a part of them it does not hold (a nickname) is a seam.
  private static names(text: string, at: SceneWhere, line: number): string {
    return text.replace(/\{\{\s*Protagonist(?:\.(\w+))?\s*\}\}/gi, (_all, part: string | undefined) => {
      if (part && part !== 'name') {
        at.seams.push({ file: at.file, line, kind: 'name', text: `{{Protagonist.${part}}}`,
          wants: `the protagonist's ${part}: the engine names the company, not a ${part}` });
      }
      return '{party}';
    });
  }
}
