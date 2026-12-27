import { ModuleWriter } from './module-writer';
import { SceneHeads } from './scene-heads';
import { SceneNames } from './scene-names';
import { SceneValues } from './scene-values';
import { PersonFields } from './person-fields';
import type { Beat, SceneFile } from './scene-types';

// The script's cast, each who they are in words (OR-8097, slice 4;
// doc/design/proposal-2026-12-09-script-dialect.md (archived: docs-prune-2026-12-28)):
// a `## Cast` section, an entry each, its head `NAME: Their Name, what they are (in the cellar)` (or `(nowhere)`, one
// who comes on later), its parts on the lines below in words, `;` and `,` apart:
//   a human warrior of the second level · two rats of the first level · six human warriors   (who, how many, how good)
//   two midden rats   (a breed before its kind: Variant midden)
//   in leather · with a light flail   (what they carry)   · he, she, they   · peaceable · territorial, wary… (temper)
//   · grim (manner)
//   keeps the yard (their lair) · yields (beaten, never killed) · worth 60 experience · beside Morrow
// and their lines (`joins: …`, `warns: …`, `comes: …`, `pleads: …`, `arrives: …`), and when they come
// (`arrives in the cellar when <words>`). Each lowers to the Person the engine holds, and what is so of them at the
// start.
type Part = { kyr: string; field?: { field: string; value: unknown } };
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
  // Who they are and how many: `a human warrior of the second level`, `two rats`, `six human warriors`. A beast whose
  // name is two words is written with a hyphen (`a hook-claw`: hook_claw): two words apart are a breed and its kind.
  private static readonly who = new RegExp(String.raw`^(an?|one|two|three|four|five|six|seven|eight|nine|ten)\s+([\w-]+)`
    + String.raw`(?:\s+([\w-]+))?(?:\s+of\s+the\s+(\w+)\s+level)?$`);
  static readonly lines: Record<string, string> = { joins: 'Joins', warns: 'Warns', comes: 'Comes', pleads: 'Pleads',
    arrives: 'Arrives', greets: 'Greets', farewell: 'Farewell' };
  static lower(file: SceneFile, names: SceneNames): string[] {
    const page = file.pages.find(p => p.kind === 'CAST');
    if (!page) { return []; }
    return this.entries(file, page.beats, names).flatMap(e => this.person(e, { file, names }));
  }
  // A cast heading uses a colon. After a warning, charge or plea the speaker's line uses a stop,
  // as on a scene page. Its preceding direction and speech travel as one passage.
  static cry(previous: Beat | undefined, next: Beat | undefined): Extract<Beat, { kind: 'speech' }> | undefined {
    return previous?.kind === 'plain' && /^(warns|comes|pleads):/.test(previous.text)
      && next?.kind === 'speech' && !next.colon ? next : undefined;
  }
  private static entries(file: SceneFile, beats: readonly Beat[], names: SceneNames): Entry[] {
    const out: Entry[] = [];
    for (const b of beats) {
      if (b.kind === 'speech' && b.words && !this.cry(out.at(-1)?.parts.at(-1), b)) {
        const id = names.person(b.speaker);
        if (!id) { throw new Error(`${file.file}:${b.line}: ${b.speaker}: no one the front matter's cast names`); }
        const [name, ...role] = b.words.split(/,\s*/);
        const at = b.acts.map(a => a.text).find(t => /^(in|on|at)\s|^nowhere$/.test(t)) ?? 'nowhere';
        out.push({ id, name: name!.trim(), role: role.join(', ').trim(), at, line: b.line, parts: [] });
      } else if (out.length) { out.at(-1)!.parts.push(b); }
    }
    return out;
  }
  // Each part as its Kyr and as the parser's own field (PersonFields, OR-8413): the Person handed over as values.
  private static person(e: Entry, by: { file: SceneFile; names: SceneNames }): string[] {
    const { file } = by, place = e.at === 'nowhere' ? undefined : this.placed(e.at.replace(/^(in|on|at)\s+/, ''), e, by);
    const parts: Part[] = [...e.role ? [{ kyr: `Role ${JSON.stringify(e.role)}.`, field: PersonFields.role(e.role) }] : []];
    const initially: string[] = [];
    for (let i = 0; i < e.parts.length; i++) {
      const b = e.parts[i]!, cry = this.cry(b, e.parts[i + 1]);
      if (cry && b.kind === 'plain') {
        const id = by.names.person(cry.speaker);
        if (!id || cry.acts.length || cry.guards.length || cry.parentheticals.length) {
          throw new Error(`${file.file}:${cry.line}: expected the plain speech of a person in the cast`);
        }
        const word = this.lines[b.text.split(':')[0]!]!, before = b.text.slice(b.text.indexOf(':') + 1).trim();
        const lines = [...before ? [{ text: before }] : [], { text: `'${cry.words}'`, by: id },
          ...cry.directions.map(text => ({ text }))];
        const words = ModuleWriter.passage(lines);
        parts.push({ kyr: `${word} ${words}.`,
          field: PersonFields.words(word, lines.map(l => l.text).join(' '), undefined, lines) });
        i++; continue;
      }
      const text = b.kind === 'plain' ? b.text : b.kind === 'speech' ? `${b.speaker}. ${b.words}` : '';
      // How they are seen near them, and while what holds (OR-8436): `seen when <words>: …` (theirs, <id>_seen), or
      // `seen <name> when <words>: …` (<id>_<name>), each an observation of them, its condition in the glossary's
      // words.
      const seen = /^seen(?:\s+([a-z]\w*))?(?:\s+when\s+(.+?))?:\s*(.+)$/.exec(text);
      if (seen) { initially.push(this.seen(e, seen, { file, line: b.line })); continue; }
      // What they say as they are spoken to and as they are left, and while what holds: `greets when <words>: …`,
      // `greets again when …`, `farewell when …`.
      const address = /^(greets|greets again|farewell)(?:\s+when\s+(.+?))?:\s*(.+)$/.exec(text);
      if (address) { parts.push(this.address(address, { file, line: b.line })); continue; }
      const said = /^(\w+)(?:\s+(in|on|at)\s+(.+?)\s+when\s+(.+)|:\s*(.+))$/.exec(text);
      if (said && this.lines[said[1]!.toLowerCase()]) {
        const word = this.lines[said[1]!.toLowerCase()]!;
        if (said[5] !== undefined) {
          parts.push({ kyr: `${word} ${JSON.stringify(said[5].trim())}.`, field: PersonFields.words(word, said[5].trim()) });
          continue;
        }
        const at = this.placed(said[3]!, e, by);
        const when = SceneHeads.said(said[4]!, file.file, b.line).replace(/\byou\b/g, 'party');
        // `arrives in … when …` is their coming; any other line's place and condition, no part a Person has.
        parts.push({ kyr: `${word} at ${at} when ${when}.`,
          ...word === 'Arrives' ? { field: PersonFields.arrival(at, SceneValues.condition(when)) } : {} });
        continue;
      }
      for (const part of text.split(/[;,]\s*/).map(p => p.trim()).filter(Boolean)) {
        this.part(part, { e, file, names: by.names, line: b.line, parts, initially });
      }
    }
    return [SceneValues.person({ id: e.id, name: e.name, where: place ? `at ${place}` : 'nowhere', lines: parts.map(p =>
      p.kyr), ...parts.every(p => p.field) ? { values: { place, parts: parts.map(p => p.field!) } } : {} }),
    ...initially];
  }
  private static address([, kind, held, told]: RegExpExecArray, at: { file: SceneFile; line: number }): Part {
    const word = kind![0]!.toUpperCase() + kind!.slice(1), words = told!.trim();
    const when = held && SceneHeads.said(held, at.file.file, at.line).replace(/\byou\b/g, 'party');
    return { kyr: `${word} ${JSON.stringify(words)}${when ? ` when ${when}` : ''}.`, field: PersonFields.words(
      word === 'Greets again' ? 'GreetsAgain' : word, words, when ? SceneValues.condition(when) : undefined) };
  }
  private static part(part: string, by: { e: Entry; file: SceneFile; names: SceneNames; line: number; parts: Part[];
    initially: string[] }): void {
    const { e, parts, initially } = by;
    const who = SceneCast.who.exec(part);
    if (who) {
      const n = this.counts.indexOf(who[1]!), level = who[4] ? this.levels.indexOf(who[4]) : 0;
      if (n > 1) { SceneCast.add(parts, `Numbers ${n}.`, PersonFields.count(n)); }
      const [a, c] = [who[2]!, who[3]].map(w => w?.replace(/s$/, '').replaceAll('-', '_')) as [string, string?];
      // A breed before its kind (`two midden rats`): the kind and its variant (Variant midden).
      if (c && !this.ancestries.has(a) && !this.callings.has(c)) {
        SceneCast.add(parts, `Species ${c}.`, PersonFields.species(c)); SceneCast.add(parts, `Variant ${a}.`, PersonFields.variant('Variant', a));
      }
      else if (this.ancestries.has(a)) { SceneCast.add(parts, `Ancestry ${a}.`, PersonFields.race(a)); }
      else { SceneCast.add(parts, `Species ${a}.`, PersonFields.species(a)); }
      if (c && this.callings.has(c)) { SceneCast.add(parts, `Calling ${c}.`, PersonFields.calling(c)); }
      if (level > 0) { SceneCast.add(parts, `Level ${level}.`, PersonFields.level(level)); }
      return;
    }
    // What they carry, in words: `in chainmail`, `with a light flail` (OR-9900: what they hold is what they fight with,
    // never their calling's kit drawn over it; Aled's flail had been "Attack with the battleaxe").
    const m = new RegExp(String.raw`^(in|with)\s+(?:an?\s+)?([a-z][\w ]*)$|^keeps\s+(.+)$|^worth\s+(\d+)\s+experience$|`
      + String.raw`^beside\s+(.+)$|^holds\s+(.+)$|^held by\s+(.+)$`).exec(part);
    if (/^(he|she|they|it)$/.test(part)) { SceneCast.add(parts, `Pronouns ${part}.`, PersonFields.pronouns(part)); }
    else if (part === 'peaceable') { SceneCast.add(parts, 'Peaceable.', PersonFields.peaceable()); }
    else if (this.tempers.has(part)) { SceneCast.add(parts, `Temperament ${part}.`, PersonFields.temperament(part)); }
    else if (this.untempered[part]) {
      throw new Error(`${by.file.file}:${by.line}: ${part}: no temperament the rules hold (say ${this.untempered[part]}; `
        + `the rules' own: ${[...this.tempers].join(', ')})`);
    }
    else if (part === 'yields') { initially.push(SceneValues.initially(SceneValues.assert('yields', e.id))); }
    // What is so of them from the start, said in words (OR-8433): a place theirs (`holds the yard`), and their piece
    // said already, so that they are not met as strangers (`has spoken to you`); and whose captive they are (`held by
    // Morrow`), until what frees them says so.
    else if (part === 'has spoken to you') {
      initially.push(SceneValues.initially(SceneValues.assert('spokenTo', e.id, 'party')));
    }
    else if (m?.[7]) {
      initially.push(SceneValues.initially(SceneValues.assert('captured', this.someone(m[7], by), e.id)));
    }
    else if (m?.[6]) {
      initially.push(SceneValues.initially(SceneValues.assert('holds', e.id, this.placed(m[6], e, by))));
    }
    else if (m?.[1]) {
      const kind = SceneNames.ident(m[2]!);
      SceneCast.add(parts, `Carries ${kind}.`, PersonFields.carries(kind));
    }
    else if (m?.[3]) { SceneCast.add(parts, `Lair ${SceneNames.ident(m[3])}.`, PersonFields.haunt('Lair', SceneNames.ident(m[3]))); }
    else if (m?.[4]) { initially.push(SceneValues.initially(SceneValues.set('encounterXp', [e.id], Number(m[4])))); }
    else if (m?.[5]) { initially.push(SceneValues.initially(SceneValues.assert('beside', e.id, this.someone(m[5], by)))); }
    else if (/^[a-z]+$/.test(part)) { SceneCast.add(parts, `Manner ${part}.`, PersonFields.manner(part)); }
    else { throw new Error(`${by.file.file}:${by.line}: ${part}: no part of who they are reads it`); }
  }
  private static add(parts: Part[], kyr: string, field: Part['field']): void { parts.push({ kyr, field }); }
  private static seen(e: Entry, m: RegExpExecArray, at: { file: SceneFile; line: number }): string {
    const when = m[2] ? SceneHeads.said(m[2], at.file.file, at.line).replace(/\byou\b/g, 'party') : 'true';
    return SceneValues.observe({ id: `${e.id}_${m[1] ?? 'seen'}`, place: e.id, near: true, when, text: m[3]!.trim() });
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
