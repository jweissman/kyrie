import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Glob } from 'bun';
import { DeclaredLines, MercyPhrases, SceneLowering, SceneScript, type SceneText } from 'kyr-lang';

// The edits an author makes that say nothing new of the play, made in memory to every script of a folder and lowered
// beside it as it stands (OR-11259): each choice's label with a word more, the pages in the other order, a phrase more
// in the glossary that nothing says. The word is one no script holds, so that it is found again wherever it went: in a
// label, and in a name made of one.
const root = join(import.meta.dir, '../..'), word = 'zqx';
export interface Folder { dir: string; scenes: SceneText[]; kyr: string[] }
export class HarmlessEdits {
  static readonly phrases =
    MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'), 'scene.mercy');
  // Each folder of scripts under data/ whose path passes, with the Kyr beside them.
  static folders(of: (dir: string) => boolean): Folder[] {
    const dirs = new Set([...new Glob('data/**/*.{scene,persona}').scanSync(root)].map(f => dirname(f)).filter(of));
    const read = (dir: string, kinds: string) => [...new Glob(`*.${kinds}`).scanSync(join(root, dir))].sort()
      .map(f => ({ file: `${dir}/${f}`, text: readFileSync(join(root, dir, f), 'utf8') }));
    return [...dirs].sort().map(dir => ({ dir, scenes: read(dir, '{scene,persona}'), kyr: read(dir, 'kyr').map(k => k.text) }));
  }
  static lowered(f: Folder, scenes = f.scenes): string[] {
    return SceneLowering.lower(scenes, this.phrases, undefined, f.kyr).modules.map(m => DeclaredLines.text(m.kyr));
  }
  // Each choice's label with a word more: the module as it was but for that word, and every act read by its name still
  // there under it.
  static labels(f: Folder): string[] {
    const was = this.lowered(f), is = this.lowered(f, f.scenes.map(s => this.relabelled(s)));
    const acts = (kyr: string[]) => new Set(kyr.join('\n').match(/(?<=^ {2}Action )\w+/gm)), now = acts(is);
    const read = [...f.scenes.map(s => s.text), ...f.kyr].flatMap(t => t.match(/(?<=\bdone\()\w+(?=\))/g) ?? []);
    return [...is.flatMap((k, i) => k.replaceAll(new RegExp(`[ _]${word}`, 'g'), '') === was[i] ? [] : [f.scenes[i]!.file]),
      ...[...acts(was)].filter(a => read.includes(a) && !now.has(a)).map(a => `${f.dir}: done(${a}) reads no act`)];
  }
  private static relabelled(s: SceneText): SceneText {
    const lines = s.text.split('\n');
    for (const b of SceneScript.read(s.text, s.file).pages.flatMap(p => p.beats)) {
      if ((b.kind !== 'option' && b.kind !== 'choice') || /^when\s/.test(b.label)) { continue; }
      const line = lines[b.line - 1]!, end = line.lastIndexOf(b.label) + b.label.length;
      if (end < b.label.length) { throw new Error(`${s.file}:${b.line}: ${b.label}: not found on its line`); }
      lines[b.line - 1] = `${line.slice(0, end)} ${word}${line.slice(end)}`;
    }
    return { ...s, text: lines.join('\n') };
  }
  // The pages in the other order (a person's own file keeps theirs, whose first page they are): the same declarations,
  // each with the same ids and changes, in whatever order. The words told are apart: who a line is said by, where two
  // of the cast share a name, turns on who is met first (OR-11275).
  static pages(f: Folder): string[] {
    const was = this.lowered(f).map(k => this.declared(k));
    return this.lowered(f, f.scenes.map(s => this.turned(s))).flatMap((k, i) =>
      Bun.deepEquals(this.declared(k), was[i]) ? [] : [f.scenes[i]!.file]);
  }
  private static turned(s: SceneText): SceneText {
    if (s.file.endsWith('.persona')) { return s; }
    const front = /^---\n[\s\S]*?\n---\n/.exec(s.text)?.[0] ?? '';
    // A script may end on the bar that closes its last page, which is no page's own.
    const parts = s.text.slice(front.length).trimEnd().replace(/\n---$/, '').split(/^---\n/m);
    const pages = parts.flatMap((p, i) => /^## /m.test(p) || !/^[A-Z]{5,9}\b/m.test(p) ? [] : [i]), from = [...parts];
    pages.forEach((at, i) => { parts[at] = from[pages.at(-1 - i)!]!; });
    return { ...s, text: `${front}${parts.map(p => `${p.trimEnd()}\n`).join('---\n')}` };
  }
  private static declared(kyr: string): string[] {
    return kyr.replace(/\n\}\s*$/, '').replace(/"(?:[^"\\]|\\.)*"/g, '""').split(/\n(?= {2}[^\s}])/)
      .map(d => d.trimEnd()).sort();
  }
  // A phrase more in the glossary, which nothing says: the module as it was.
  static phrase(f: Folder): string[] {
    const was = this.lowered(f), is = this.lowered(f, f.scenes.map(s => ({ ...s,
      text: s.text.replace('## Glossary\n', `## Glossary\nnobody says ${word}: at(you, nowhere)\n`) })));
    return is.flatMap((k, i) => k === was[i] ? [] : [f.scenes[i]!.file]);
  }
}
