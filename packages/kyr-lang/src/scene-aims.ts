import { SceneHeads } from './scene-heads';
import { SceneNames } from './scene-names';
import type { SceneFile } from './scene-types';

// The aims the script offers, in words (OR-8097; ## Aims): each what the company is told it might do next, when, and
// toward what, its condition in the glossary's words; and, where that does not say it, what it is for (until …). The
// next step of another may say so, by that one's id (after o_pit; Objective … after).
//   ## Aims
//   o_pit: Climb out of the pit, through the grate.; when the grate is forced and you have yet to see the cellar;
//       toward the cellar
//   o_yard: Get the yard back from Morrow.; when you have heard of the yard; until the yard is yours
//   o_captain: Ask Morrow what he wants.; when you have heard of the yard; toward Morrow by the mill
// Each lowers to the Objective the engine holds (its id as written, kept as the aims' own names are).
export class SceneAims {
  static lower(file: SceneFile, names: SceneNames): string[] {
    const beats = file.pages.find(p => p.kind === 'AIMS')?.beats ?? [];
    return beats.flatMap(b => {
      if (b.kind !== 'plain' || !b.text.trim()) { return []; }
      const m = /^(\w+):\s*(.+?);(?:\s*after\s+(\w+);)?\s*when\s+(.+?)(?:;\s*until\s+(.+?))?(?:;\s*toward\s+(.+))?$/
        .exec(b.text.trim());
      if (!m) { throw new Error(`${file.file}:${b.line}: an aim is <id>: <what it says>[; after <aim>]; when <words>`
        + '[; until <words>][; toward <what>]'); }
      const until = m[5] ? ` until ${this.said(m[5], file, b.line)}` : '';
      const toward = m[6] ? ` toward ${this.led(m[6], names, { file, line: b.line })}` : '';
      const id = `${m[1]}${m[3] ? ` after ${m[3]}` : ''}`;
      return [`Objective ${id} when ${this.said(m[4]!, file, b.line)}${until}${toward} ${JSON.stringify(m[2]!.trim())}.`];
    });
  }
  private static said(words: string, file: SceneFile, line: number): string {
    return SceneHeads.said(words, file.file, line).replace(/\byou\b/g, 'party');
  }
  // Whom an aim is toward and, where they are not yet found, by where they are gone in after (toward Idris by the inn),
  // as Kyr says it (OR-13208). A name with the word in it is read whole.
  private static led(words: string, names: SceneNames, at: { file: SceneFile; line: number }): string {
    const by = names.toward(words) ? null : /^(.+?)\s+by\s+(.+)$/.exec(words.trim());
    return by ? `${this.toward(by[1]!, names, at)} by ${this.toward(by[2]!, names, at)}` : this.toward(words, names, at);
  }
  // What an aim leads toward: someone of the cast, a thing, or a place of the sets, by its words.
  static toward(words: string, names: SceneNames, at: { file: SceneFile; line: number }): string {
    const bare = words.trim().replace(/^the\s+/, '');
    const id = names.toward(words) ?? SceneNames.ident(bare);
    if (!id) { throw new Error(`${at.file.file}:${at.line}: toward ${words}: no one, nothing and nowhere it names`); }
    return id;
  }
}
