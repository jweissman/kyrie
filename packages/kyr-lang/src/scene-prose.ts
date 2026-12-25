import { SceneCast } from './scene-cast';
import { SceneScript } from './scene-script';
import type { Beat } from './scene-types';
import { SceneVoice } from './scene-voice';

// The words a scene script tells, each at the line and column its author wrote it (OR-5635): every speaker's line
// (its words between marks, as the prose rules on dialogue read them), every narration, and every choice's told
// words and directions. The prose ratchets and lints read a script by these, as they read a .kyr's strings, so that a
// fault is said at the script's own line. A person's or a thing's Kyr parts, guards, acts and fences are not words
// told; a thing's states are descriptions, read as narration.
export interface ScriptLine { line: number; column: number; text: string; kind: 'speech' | 'narration' }
export class SceneProse {
  static lines(text: string, file = 'scene'): ScriptLine[] {
    const rows = text.split('\n'), script = SceneScript.read(text, file);
    // A thing's state is written as a line under its name, but it is a description, not a saying.
    return script.pages.flatMap(page => {
      // The glossary's words are conditions, never told; the cast's are who they are, but for their lines (`warns: …`).
      // So are the sets', but for a way's refusal and a thing's states (descriptions, read as narration). A stake and
      // an aim have words of their own, before their conditions.
      if (page.kind === 'GLOSSARY' || page.kind === 'PLACES') { return []; }
      const told = {
        CAST: /^(?:joins|warns|comes|pleads|arrives|(?:greets(?: again)?|farewell)(?: when [^:]+)?):\s*(.+)$/,
        WAYS: /^shut:\s*(.+)$/,
        THINGS: /^\w+:\s*(.+)$/,
        // Of a stake and an aim, its words, never the conditions after them.
        STAKES: /^(?:core\s+)?[\w-]+:\s*([^;]+)/, AIMS: /^\w+:\s*(.+?);\s*when\s/ }[page.kind as string];
      if (told) {
        return page.beats.flatMap((b, i) => {
          if (page.kind === 'CAST' && SceneCast.cry(page.beats[i - 1], b)) { return this.told(b, rows, false); }
          const said = b.kind === 'plain' ? told.exec(b.text) : null;
          return said ? [{ ...this.at(rows, b.line, said[1]!, 'narration'), text: said[1]! }] : [];
        });
      }
      const parts = page.kind === 'PERSON' || page.kind === 'THING';
      return page.beats.flatMap(b => page.kind === 'THING' && b.kind === 'speech'
        ? [{ ...this.at(rows, b.line, b.words, 'narration'), text: b.words }] : this.told(b, rows, parts));
    });
  }
  // Where on its line the words begin (the column of their first words), else where the line does.
  private static at(rows: readonly string[], line: number, words: string, kind: ScriptLine['kind']): ScriptLine {
    const row = rows[line - 1] ?? '', found = row.indexOf(words.slice(0, 20));
    return { line, column: found >= 0 ? found + 1 : row.search(/\S/) + 1, text: words, kind };
  }
  private static told(b: Beat, rows: readonly string[], person: boolean): ScriptLine[] {
    const at = this.at.bind(this, rows);
    switch (b.kind) {
      case 'speech': {
        // A line with a beat is two sayings, as it is told (`'Rye, water,' says Gert, 'in that order.'`).
        const words = SceneVoice.beat.test(b.words) ? SceneVoice.said(b.words, 'says', []) : `'${b.words}'`;
        return [{ ...at(b.line, b.words, 'speech'), text: words }, ...b.directions.map(d => at(b.line, d, 'narration'))];
      }
      case 'narration': return [at(b.line, b.text.split(' ').slice(0, 4).join(' '), 'narration')]
        .map(l => ({ ...l, text: b.text }));
      case 'choice': return [...b.told ? [at(b.line, b.told, 'narration')] : [],
        ...b.directions.map(d => at(b.line, d, 'narration'))];
      case 'plain': return person ? [] : [at(b.line, b.text, 'narration')];
      default: return [];
    }
  }
}
