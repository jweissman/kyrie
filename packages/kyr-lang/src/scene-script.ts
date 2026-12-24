import * as ohm from 'ohm-js';
import scene from './Scene.recipe.json';
import { Caches } from './caches';
import { FrontMatter } from './front-matter';
import type { Module } from './module';
import { KeptFiles } from './kept-files';
import { ParseCache } from './parse-cache';
import { PersonaScript } from './persona-script';
import { TextHash } from './text-hash';
import type { Beat, PageKind, PersonaParts, SceneAct, SceneFile, ScenePage } from './scene-types';

// The scene script read (Scene.ohm; doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28)):
// front matter and pages, each page a
// run of beats as written, with its line. What a beat means is SceneLowering's; a text that is not a script is said
// at the line where it stops being one.
type Node = ohm.Node;
interface Tail { acts: SceneAct[]; directions: string[]; link?: string }
export class SceneScript {
  private static made?: { grammar: ohm.Grammar; semantics: ohm.Semantics };
  private static get scene() {
    if (this.made) { return this.made; }
    const grammar = (ohm as unknown as { makeRecipe(recipe: unknown): ohm.Grammar }).makeRecipe(scene);
    const semantics = grammar.createSemantics().addOperation<unknown>('read', {
      script: SceneScript.script, front: SceneScript.front, frontEntries: SceneScript.entries, page: SceneScript.page,
      blank: SceneScript.blank, comment: SceneScript.comment, fence: SceneScript.fence, choice: SceneScript.choice,
      option: SceneScript.option, branch: SceneScript.branch,
      slug: SceneScript.slug, transition: SceneScript.transition, speech: SceneScript.speech,
      narration: SceneScript.narration, acts: SceneScript.acts, plain: SceneScript.plain, _iter: SceneScript.iter,
      persona: SceneScript.persona, personaFront: SceneScript.personaFront, personaPages: SceneScript.personaPages });
    return this.made = { grammar, semantics };
  }
  static get grammar(): ohm.Grammar { return this.scene.grammar; }
  // A script, or a person's own file (.persona) read as the script it is (PersonaScript).
  // Kept by the file, its words and the language's edition (OR-8665): the grammar's match is about 85 ms a script, and
  // the corpus's readers (the speech census, the lints) read every script again. Each reader is given its own copy.
  static read(text: string, file = 'scene'): SceneFile {
    // The file by its path within the root (KeptFiles), the read handed back naming the reader's.
    const key = `\u0004read:${ParseCache.store?.edition ?? ''}:${TextHash.of(`${KeptFiles.within(file)}\u0000${text}`)}`;
    const kept = this.reads.get(key) ?? ParseCache.store?.get(key) as unknown as SceneFile | undefined;
    if (kept) {
      this.reads.set(key, kept);
      return kept.file === file ? structuredClone(kept) : KeptFiles.rebased(kept, new Map([[kept.file, file]]));
    }
    const read = this.parse(text, file);
    this.reads.set(key, read);
    ParseCache.store?.set(key, read as unknown as Module);
    return structuredClone(read);
  }
  private static readonly reads = Caches.make<string, SceneFile>({ name: 'scene reads', layer: 'kyr', scope: 'process',
    weigh: SceneScript.weight });
  private static weight(this: void, key: string, value: SceneFile): number {
    return Caches.parse(key.length + JSON.stringify(value).length / 2);
  }
  private static parse(text: string, file: string): SceneFile {
    if (PersonaScript.is(file)) { return PersonaScript.read(this.parts(text, file), file); }
    const { grammar, semantics } = this.scene;
    const match = grammar.match(text.endsWith('\n') ? text : `${text}\n`, 'script');
    if (match.failed()) { throw new Error(`${file}: not a scene script: ${match.shortMessage ?? match.message}`); }
    const read = (semantics(match) as unknown as { read(): Omit<SceneFile, 'file'> }).read();
    return { file, ...read };
  }
  // A .persona's parts as written (Scene.ohm's persona): what they mean is PersonaScript's.
  static parts(text: string, file: string): PersonaParts {
    const { grammar, semantics } = this.scene;
    const match = grammar.match(text.endsWith('\n') ? text : `${text}\n`, 'persona');
    if (match.failed()) { throw new Error(`${file}: not a scene script: ${match.shortMessage ?? match.message}`); }
    return (semantics(match) as unknown as { read(): PersonaParts }).read();
  }
  private static persona(this: void, front: Node, lines: Node, pages: Node): PersonaParts {
    return { entries: SceneScript.value(front) as PersonaParts['entries'], lines: SceneScript.beats(lines),
      pages: SceneScript.value(pages) as ScenePage[] };
  }
  private static personaPages(this: void, _s: Node, pages: Node, _b: Node, _e: Node): unknown {
    return SceneScript.value(pages);
  }
  // Each entry of the front matter, at its line, and the column its value begins at.
  private static personaFront(this: void, _lead: Node, front: Node): PersonaParts['entries'] {
    return front.children[2]!.children[0]!.children.map(e => {
      const [key, value] = e.children as [Node, Node], text = value.children[2]!, words = text.sourceString;
      return { key: key.sourceString, value: SceneScript.said(e), line: SceneScript.at(e),
        column: text.source.getLineAndColumn().colNum + (words.length - words.trimStart().length) };
    });
  }
  private static value(this: void, n: Node): unknown { return (n as Node & { read(): unknown }).read(); }
  // A node's line, by the starts of the lines of the text it was read from, counted once a text (ohm's own
  // getLineAndColumn counts the text again for every node: a sixth of lowering a large adventure).
  private static starts?: { text: string; at: number[] };
  private static at(this: void, n: Node): number {
    const text = n.source.sourceString;
    if (SceneScript.starts?.text !== text) {
      const at = [0];
      for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) { at.push(i + 1); }
      SceneScript.starts = { text, at };
    }
    const at = SceneScript.starts.at, i = n.source.startIdx;
    let lo = 0, hi = at.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (at[mid]! <= i) { lo = mid; } else { hi = mid - 1; } }
    return lo + 1;
  }
  private static iter(this: void, ...children: Node[]): unknown[] { return children.map(SceneScript.value); }
  private static blank(this: void, _s: Node, _n: Node): undefined { return undefined; }
  private static comment(this: void, _s: Node, _c: Node, _t: Node, _e: Node): undefined { return undefined; }
  private static beats(this: void, n: Node): Beat[] {
    return (SceneScript.value(n) as (Beat | undefined)[]).filter((b): b is Beat => !!b);
  }
  private static optional<T>(this: void, n: Node): T | undefined {
    return n.numChildren ? SceneScript.value(n.children[0]!) as T : undefined;
  }
  // A bracketed, parenthesised or starred part's words, without its marks and the space after it.
  private static between(this: void, n: Node): string { return n.sourceString.trimEnd().slice(1, -1).trim(); }
  private static guards(this: void, n: Node): string[] { return n.children.map(SceneScript.between); }
  // The acts and directions after a line's words, and where it goes on to.
  private static tail(this: void, n: Node): Tail {
    const [, items, link] = n.children as [Node, Node, Node];
    const parts = items.children.map(c => ({ text: SceneScript.between(c), act: c.sourceString.startsWith('('),
      line: SceneScript.at(c) }));
    return { acts: parts.filter(p => p.act).map(p => ({ text: p.text, line: p.line })),
      directions: parts.filter(p => !p.act).map(p => p.text),
      link: link.numChildren ? link.children[0]!.children[2]!.sourceString.trim() : undefined };
  }
  private static script(this: void, head: Node, pages: Node, _b: Node, _e: Node): Omit<SceneFile, 'file'> {
    const [, front, lead] = head.children as [Node, Node, Node];
    const [first, , rest] = pages.children as [Node, Node, Node];
    const one = SceneScript.optional<ScenePage>(first);
    return { front: SceneScript.optional<Record<string, string>>(front) ?? {}, lead: SceneScript.beats(lead),
      pages: [...one ? [one] : [], ...SceneScript.value(rest) as ScenePage[]] };
  }
  private static front(this: void, _d: Node, _e: Node, entries: Node): unknown { return SceneScript.value(entries); }
  private static entries(this: void, entries: Node, _d: Node, _e: Node): Record<string, string> {
    return Object.fromEntries(entries.children.map(e => [e.children[0]!.sourceString, SceneScript.said(e)]));
  }
  // A front matter's entry in its words: its own line's, and those set in below it (FrontMatter).
  private static said(this: void, entry: Node): string {
    const [, value, more] = entry.children as [Node, Node, Node];
    return FrontMatter.value(value.children[2]!.sourceString, more.children.map(m => m.children[1]!.sourceString));
  }
  private static page(this: void, _b: Node, header: Node, _e: Node, lines: Node): ScenePage {
    const line = SceneScript.at(header), beats = SceneScript.beats(lines), head = header.children[0]!;
    if (head.ctorName === 'glossaryHead') {
      const word = head.sourceString.replace(/^\s*##\s*/, '').trim().toUpperCase() as PageKind;
      return { kind: word, id: word.toLowerCase(), head: '', line, beats };
    }
    const [, kind, , id] = head.children as [Node, Node, Node, Node];
    const named = SceneScript.named(`${id.children[0]!.sourceString}${id.children[1]!.sourceString}`);
    return { kind: kind.sourceString as PageKind, ...named ?? { id: id.children[0]!.sourceString,
      head: id.children[1]!.sourceString.trim() }, line, beats };
  }
  // A page named in its own words, in capitals (`THE PIT, LIT at pit when …`): its name to the first word of its head
  // (at, when, with, heard, once), its id that name as a Kyr name is made (the pit_lit a link `-> the pit, lit` finds).
  private static named(this: void, text: string): { id: string; head: string } | undefined {
    const m = /^([A-Z][A-Z'’,\- ]*[A-Z])(?=$|\s+(?:at|when|with|heard|once)\b)(.*)$/.exec(text.trim());
    return m && /^[A-Z]{2,}/.test(m[1]!) ? { id: m[1]!.trim(), head: m[2]!.trim() } : undefined;
  }
  private static fence(this: void, open: Node, lines: Node, _close: Node): Beat {
    return { kind: 'fence', text: lines.sourceString, line: SceneScript.at(open) + 1, lines: lines.numChildren };
  }
  private static choice(this: void, start: Node, guards: Node, rest: Node): Beat {
    const [label, told, tail] = rest.children as [Node, Node, Node];
    return { kind: 'choice', line: SceneScript.at(start), guards: SceneScript.guards(guards),
      label: label.sourceString.trim().replace(/^"(.*)"$/, '$1'),
      told: told.numChildren ? told.sourceString.slice(1).trim() : '', ...SceneScript.tail(tail) };
  }
  private static option(this: void, start: Node, label: Node, end: Node): Beat {
    const [guards, link] = end.children as [Node, Node];
    return { kind: 'option', line: SceneScript.at(start), label: label.sourceString.trim(),
      guards: SceneScript.guards(guards),
      ...link.numChildren ? { link: link.children[0]!.children[2]!.sourceString.trim() } : {} };
  }
  private static branch(this: void, start: Node, words: Node, tail: Node, _e: Node): Beat {
    return { kind: 'branch', line: SceneScript.at(start),
      outcome: start.children[1]!.sourceString as 'success' | 'failure', words: words.sourceString.trim(),
      ...SceneScript.tail(tail) };
  }
  private static slug(this: void, start: Node, word: Node, text: Node, _e: Node): Beat {
    return { kind: 'slug', text: `${word.sourceString} ${text.sourceString.trim()}`, line: SceneScript.at(start) };
  }
  private static transition(this: void, start: Node, word: Node, text: Node, _e: Node): Beat {
    return { kind: 'transition', word: word.sourceString, text: text.sourceString.trim(), line: SceneScript.at(start) };
  }
  private static speech(this: void, start: Node, speaker: Node, parentheticals: Node, rest: Node): Beat {
    const [words, tail] = rest.children[3]!.children as [Node, Node];
    return { kind: 'speech', line: SceneScript.at(start), guards: SceneScript.guards(start.children[1]!),
      speaker: speaker.sourceString.trim(), ...rest.children[1]!.sourceString === ':' ? { colon: true as const } : {},
      parentheticals: parentheticals.children.map(p => p.sourceString.trim().slice(1, -1).trim()),
      words: words.sourceString.trim(), ...SceneScript.tail(tail) };
  }
  private static narration(this: void, start: Node, guards: Node, directions: Node, end: Node): Beat {
    const { acts, directions: more, link } = SceneScript.tail(end.children[0]!);
    return { kind: 'narration', line: SceneScript.at(start), guards: SceneScript.guards(guards),
      text: [...directions.children.map(SceneScript.between), ...more].map(t => t.replace(/\s*\n\s*/g, ' '))
        .join(' '), acts, ...link ? { link } : {} };
  }
  private static acts(this: void, start: Node, acts: Node, link: Node, _e: Node): Beat {
    return { kind: 'acts', line: SceneScript.at(start),
      acts: acts.children.map(a => ({ text: SceneScript.between(a), line: SceneScript.at(a) })),
      ...link.numChildren ? { link: link.children[0]!.children[2]!.sourceString.trim() } : {} };
  }
  private static plain(this: void, start: Node, guards: Node, text: Node, _e: Node): Beat {
    return { kind: 'plain', line: SceneScript.at(start), guards: SceneScript.guards(guards),
      text: text.sourceString.trim() };
  }
}
