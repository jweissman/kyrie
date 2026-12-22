import { SceneAims } from './scene-aims';
import { SceneHeads } from './scene-heads';
import { SceneNames } from './scene-names';
import type { SceneFile } from './scene-types';

// What is at stake in the script, in words (OR-8097; ## Stakes): its Situation, each thing contested and what
// settles it, the turn it takes, and when it is done.
//   ## Stakes
//   MILL HELD: The mill at the ford (at the pit)                (the situation, called mill_held, where it begins)
//       dark: the dark of the oubliette, a light made; of you; resolved when you can see
//       core captain: Captain Morrow in the mill yard; of Morrow; resolved when you have beaten Morrow or …
//       wenna will: Wenna Hale, behind the grille; of Wenna; after means; resolved when Wenna is with you   (OR-9506)
//       turn: Morrow is gone from the mill; when you have beaten Morrow or you have paid Morrow
//       done when you slipped out or you were thrown out or …
//       left: Captain Morrow still holds the mill.; toward the yard   (done, its core unresolved: an aim; OR-10480)
// Each lowers to the Situation the engine holds (an Incident each, the core's Core, its Turn and its Done); every
// condition in the glossary's words.
export class SceneStakes {
  static lower(file: SceneFile, names: SceneNames, origins: Record<string, { file: string; line: number }>): string[] {
    const beats = file.pages.find(p => p.kind === 'STAKES')?.beats ?? [];
    const out: { id: string; head: string; parts: string[] }[] = [];
    for (const b of beats) {
      if (b.kind === 'speech') {
        const at = b.acts.map(a => a.text).find(t => /^(in|on|at)\s/.test(t));
        const where = at ? ` at ${SceneNames.ident(at.replace(/^(in|on|at)\s+(the\s+)?/, ''))}` : '';
        const id = SceneNames.ident(b.speaker);
        origins[`situation:${id}`] = { file: file.file, line: b.line };
        out.push({ id, head: `Situation ${id} ${JSON.stringify(b.words.trim())}${where}`, parts: [] });
      } else if (b.kind === 'plain' && out.length) {
        const situation = out.at(-1)!, part = this.part(b.text.trim(), { file, line: b.line, names });
        origins[`situation:${situation.id}:${part.id}`] = { file: file.file, line: b.line };
        situation.parts.push(part.text);
      }
    }
    return out.map(s => [`${s.head} {`, ...s.parts.map(p => `  ${p}`), '}'].join('\n'));
  }
  private static part(text: string, at: { file: SceneFile; line: number; names: SceneNames }) {
    const done = /^done\s+when\s+(.+)$/.exec(text);
    if (done) { return { id: 'done', text: `Done when ${this.said(done[1]!, at)}.` }; }
    const turn = /^turn:\s*(.+?);\s*when\s+(.+)$/.exec(text);
    if (turn) {
      return { id: 'turned', text: `Turn ${JSON.stringify(turn[1]!.trim())} when ${this.said(turn[2]!, at)}.` };
    }
    const left = /^left:\s*(.+?);\s*toward\s+(.+)$/.exec(text);
    if (left) {
      return { id: 'left', text: `Left ${JSON.stringify(left[1]!.trim())} toward ${SceneAims.toward(left[2]!, at.names,
        { file: at.file, line: at.line })}.` };
    }
    const m = /^(core\s+)?([\w ]+?):\s*(.+?);\s*of\s+(.+?);\s*(?:after\s+(.+?);\s*)?resolved\s+when\s+(.+)$/.exec(text);
    if (!m) {
      throw new Error(`${at.file.file}:${at.line}: a stake is <its name>: <what it is>; of <who>; [after <stakes>;] `
        + 'resolved when <words> (or core <name>: …, turn: <what>; when <words>, done when <words>, left: <what stands>; toward <what>)');
    }
    const of = m[4]!.split(/\s*(?:,|\band\b)\s*/).filter(Boolean).map(w => {
      const who = w === 'you' ? 'party' : at.names.person(w) ?? at.names.thing(w);
      if (!who) { throw new Error(`${at.file.file}:${at.line}: ${w}: no one the front matter's cast names`); }
      return who;
    });
    // What it waits on (OR-9506): other stakes, by their names (`after means`, `after the rats and the grate`).
    const after = m[5] ? m[5].split(/\s*(?:,|\band\b)\s*/).filter(Boolean).map(w => SceneNames.ident(w)) : [];
    const id = SceneNames.ident(m[2]!);
    return { id, text: `${m[1] ? 'Core' : 'Incident'} ${id} ${JSON.stringify(m[3]!.trim())} of ${of.join(', ')} `
      + `${after.length ? `after ${after.join(', ')} ` : ''}resolved when ${this.said(m[6]!, at)}.` };
  }
  private static said(words: string, at: { file: SceneFile; line: number }): string {
    return SceneHeads.said(words, at.file.file, at.line).replace(/\byou\b/g, 'party');
  }
}
