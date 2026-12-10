import { SceneHeads } from './scene-heads';
import { SceneNames } from './scene-names';
import type { Beat, SceneFile } from './scene-types';

// The script's cast, each who they are in words (OR-8097, slice 4; doc/design/proposal-2026-12-09-script-dialect.md):
// a `## Cast` section, an entry each, its head `NAME: Their Name, what they are (in the cellar)` (or `(nowhere)`, one
// who comes on later), its parts on the lines below in words, `;` and `,` apart:
//   a human warrior of the second level · two rats of the first level · six human warriors   (who, how many, how good)
//   two midden rats   (a breed before its kind: Variant midden)
//   in leather   (what they carry)   · he, she, they   · peaceable · territorial, wary, tame… (temper) · grim (manner)
//   keeps the yard (their lair) · yields (beaten, never killed) · worth 60 experience · beside Morrow
// and their lines (`joins: …`, `warns: …`, `comes: …`, `pleads: …`, `arrives: …`), and when they come
// (`arrives in the cellar when <words>`). Each lowers to the Person the engine holds, and what is so of them at the
// start.
interface Entry { id: string; name: string; role: string; at: string; line: number; parts: Beat[] }
export class SceneCast {
  static readonly ancestries = new Set(['human', 'elf', 'dwarf', 'halfling', 'gnome', 'orc', 'goblin', 'hob']);
  static readonly callings = new Set(['warrior', 'mage', 'thief', 'ranger', 'monk', 'mystic', 'priest', 'commoner']);
  // The temperaments the rules define (data/rules/inhabitants.kyr: temper_<word>), and no others: a word the rules
  // do not hold had lowered to a temperament nothing reads (test/small/scene-traps holds the two lists the same).
  static readonly tempers = new Set(['territorial', 'defensive', 'wary', 'ambush', 'proud', 'obedient', 'savage',
    'seizing', 'tame']);
  // Words for a temper the rules do not hold, each with the rules' nearest: said at the line, never a manner.
  static readonly untempered: Record<string, string> = { aggressive: 'savage or territorial', hungry: 'savage',
    cowardly: 'wary', fierce: 'savage', timid: 'wary', ambushing: 'ambush' };
  static readonly levels = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
  static readonly counts = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  // Who they are and how many: `a human warrior of the second level`, `two rats`, `six human warriors`.
  private static readonly who = new RegExp(String.raw`^(an?|one|two|three|four|five|six|seven|eight|nine|ten)\s+(\w+)`
    + String.raw`(?:\s+(\w+))?(?:\s+of\s+the\s+(\w+)\s+level)?$`);
  static readonly lines: Record<string, string> = { joins: 'Joins', warns: 'Warns', comes: 'Comes', pleads: 'Pleads',
    arrives: 'Arrives', greets: 'Greets', farewell: 'Farewell' };
  static lower(file: SceneFile, names: SceneNames): string[] {
    const page = file.pages.find(p => p.kind === 'CAST');
    if (!page) { return []; }
    return this.entries(file, page.beats, names).flatMap(e => this.person(e, { file, names }));
  }
  private static entries(file: SceneFile, beats: readonly Beat[], names: SceneNames): Entry[] {
    const out: Entry[] = [];
    for (const b of beats) {
      if (b.kind === 'speech' && b.words) {
        const id = names.person(b.speaker);
        if (!id) { throw new Error(`${file.file}:${b.line}: ${b.speaker}: no one the front matter's cast names`); }
        const [name, ...role] = b.words.split(/,\s*/);
        const at = b.acts.map(a => a.text).find(t => /^(in|on|at)\s|^nowhere$/.test(t)) ?? 'nowhere';
        out.push({ id, name: name!.trim(), role: role.join(', ').trim(), at, line: b.line, parts: [] });
      } else if (out.length) { out.at(-1)!.parts.push(b); }
    }
    return out;
  }
  private static person(e: Entry, by: { file: SceneFile; names: SceneNames }): string[] {
    const { file } = by, where = e.at === 'nowhere' ? 'nowhere' : `at ${this.placed(e.at.replace(/^(in|on|at)\s+/, ''), e, by)}`;
    const parts: string[] = [...e.role ? [`Role ${JSON.stringify(e.role)}.`] : []], initially: string[] = [];
    for (const b of e.parts) {
      const text = b.kind === 'plain' ? b.text : b.kind === 'speech' ? `${b.speaker}. ${b.words}` : '';
      const said = /^(\w+)(?:\s+(in|on|at)\s+(.+?)\s+when\s+(.+)|:\s*(.+))$/.exec(text);
      if (said && this.lines[said[1]!.toLowerCase()]) {
        const word = this.lines[said[1]!.toLowerCase()]!;
        if (said[5] !== undefined) { parts.push(`${word} ${JSON.stringify(said[5].trim())}.`); continue; }
        const at = this.placed(said[3]!, e, by);
        parts.push(`${word} at ${at} when ${SceneHeads.said(said[4]!, file.file, b.line).replace(/\byou\b/g, 'party')}.`);
        continue;
      }
      for (const part of text.split(/[;,]\s*/).map(p => p.trim()).filter(Boolean)) {
        this.part(part, { e, file, names: by.names, line: b.line, parts, initially });
      }
    }
    return [`Person ${e.id} ${JSON.stringify(e.name)} ${where} {`, ...parts.map(p => `  ${p}`), '}', ...initially];
  }
  private static part(part: string, by: { e: Entry; file: SceneFile; names: SceneNames; line: number; parts: string[];
    initially: string[] }): void {
    const { e, parts, initially } = by;
    const who = SceneCast.who.exec(part);
    if (who) {
      const n = this.counts.indexOf(who[1]!), level = who[4] ? this.levels.indexOf(who[4]) : 0;
      if (n > 1) { parts.push(`Numbers ${n}.`); }
      const a = who[2]!.replace(/s$/, ''), c = who[3]?.replace(/s$/, '');
      // A breed before its kind (`two midden rats`): the kind and its variant (Variant midden).
      if (c && !this.ancestries.has(a) && !this.callings.has(c)) { parts.push(`Species ${c}.`, `Variant ${a}.`); }
      else { parts.push(this.ancestries.has(a) ? `Ancestry ${a}.` : `Species ${a}.`); }
      if (c && this.callings.has(c)) { parts.push(`Calling ${c}.`); }
      if (level > 0) { parts.push(`Level ${level}.`); }
      return;
    }
    const m = /^(in)\s+(\w+)$|^keeps\s+(.+)$|^worth\s+(\d+)\s+experience$|^beside\s+(.+)$/.exec(part);
    if (/^(he|she|they|it)$/.test(part)) { parts.push(`Pronouns ${part}.`); }
    else if (part === 'peaceable') { parts.push('Peaceable.'); }
    else if (this.tempers.has(part)) { parts.push(`Temperament ${part}.`); }
    else if (this.untempered[part]) {
      throw new Error(`${by.file.file}:${by.line}: ${part}: no temperament the rules hold (say ${this.untempered[part]}; `
        + `the rules' own: ${[...this.tempers].join(', ')})`);
    }
    else if (part === 'yields') { initially.push(`Initially Assert yields(${e.id}).`); }
    else if (m?.[1]) { parts.push(`Carries ${m[2]}.`); }
    else if (m?.[3]) { parts.push(`Lair ${SceneNames.ident(m[3])}.`); }
    else if (m?.[4]) { initially.push(`Initially Set encounterXp(${e.id}) to ${m[4]}.`); }
    else if (m?.[5]) { initially.push(`Initially Assert beside(${e.id}, ${this.someone(m[5], by)}).`); }
    else if (/^[a-z]+$/.test(part)) { parts.push(`Manner ${part}.`); }
    else { throw new Error(`${by.file.file}:${by.line}: ${part}: no part of who they are reads it`); }
  }
  private static someone(words: string, by: { file: SceneFile; names: SceneNames; line: number }): string {
    const id = by.names.person(words);
    if (!id) { throw new Error(`${by.file.file}:${by.line}: ${words}: no one the cast names`); }
    return id;
  }
  // A place the sets know, or the module's own by its words (the pit: pit).
  private static placed(words: string, e: Entry, by: { file: SceneFile; names: SceneNames }): string {
    const at = by.names.place(words) ?? SceneNames.ident(words);
    if (!at) { throw new Error(`${by.file.file}:${e.line}: ${words}: no place the script names`); }
    return at;
  }
}
