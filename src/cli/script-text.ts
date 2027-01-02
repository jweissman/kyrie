import type { PluginBuilder } from 'bun';
import { readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import type { PaintingLook } from '../ports/presentation-resources';

// How a script is written so that a browser is soonest done reading it (OR-13480): it is read whole before anything in
// it is run, the engine's before its worker answers anything, and a new life's first press waits on what is left
// of that. The authored files' texts were most of it, and are a script of their own (AuthoredTexts, OR-13481); a
// quarter of what is left is the catalog's data, which the bundler writes as objects, several times as long read as
// script than as JSON; and one letter past ASCII anywhere has the whole of it held at two bytes a letter.
export class ScriptText {
  private static readonly root = resolve(import.meta.dir, '../..');
  // The fewest letters of data worth parsing apart.
  private static readonly least = 8000;
  // For the bundler: data of any size is a string the script parses as it is run, where it is read at all.
  static parsed(this: void, build: PluginBuilder) {
    build.onLoad({ filter: /\.json$/ }, async ({ path }) => {
      const value = ScriptText.unsaid(ScriptText.played(path, JSON.parse(await readFile(path, 'utf8'))));
      const json = JSON.stringify(value);
      return typeof value === 'object' && json.length > ScriptText.least
        ? { contents: `export default /* @__PURE__ */ JSON.parse(${JSON.stringify(json)});`, loader: 'js' }
        : { contents: json, loader: 'json' };
    });
  }
  // A file's own word of what it is for (`about`, at its head) is for whoever writes in it: nothing at play reads it.
  static unsaid(value: unknown): unknown {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) { return value; }
    const { about, ...said } = value as Record<string, unknown>;
    return typeof about === 'string' ? said : value;
  }
  // What play reads of each painting's record (PaintingLook). What else was written of it, who it could sit for and
  // when it was painted, is for the tool that files the paintings, and had been a third of it in both scripts.
  static readonly looked = ['form', 'shows', 'light', 'season', 'weather'] as const satisfies (keyof PaintingLook)[];
  private static played(path: string, value: unknown): unknown {
    if (ScriptText.at(path) !== 'data/paintings/seen.json') { return value; }
    const { paintings } = value as { paintings: Record<string, PaintingLook> };
    return { paintings: Object.fromEntries(Object.entries(paintings).map(([id, look]) =>
      [id, Object.fromEntries(ScriptText.looked.flatMap(k => look[k] === undefined ? [] : [[k, look[k]]]))])) };
  }
  // For the bundler: the authored files are no part of the engine's script (web/bundled-files.ts), which has none
  // (Scenarios.texts) until their own is read in.
  static apart(this: void, build: PluginBuilder) {
    build.onLoad({ filter: /[\\/]bundled-files\.ts$/ },
      () => ({ contents: 'export class BundledFiles { static bytes() { return undefined; } }', loader: 'js' }));
  }
  // For the bundler: the page's script is without the grammars, a tenth of what it had been (OR-14085): its title reads
  // no Kyr. What it asks the rules for may be written in it (an ability's effect), so each is with their tables, read
  // as it is first needed: ohm calls a recipe that is a function.
  static grammars(this: void, build: PluginBuilder) {
    build.onLoad({ filter: /\.recipe\.json$/ }, ({ path }) => ({ loader: 'js', contents: ScriptText.recipe(path) }));
  }
  static recipe(path: string): string {
    return `export default function () { return this.fromRecipe(JSON.parse(self.kyrieTables[${
      JSON.stringify(ScriptText.at(path))}])); }`;
  }
  // The page's data that it draws its title with, or shows wherever it is; what else its rules read is in a script of
  // its own (tables, OR-14085). One more here is a table read before the title: test/small/page-imports holds them.
  static readonly shown = [/^data\/rules\/atlas\.mercy$/,
    /^data\/(?:paintings|voice|imbar|structures|editorial)\//, /^data\/arcana\/faces\.json$/,
    /^data\/catalog\/(?:backgrounds|vocabulary|items\/arcana)\.json$/,
    /^data\/generation\/scenes\/(?:folk|occupations|tracts)\.json$/,
    /^data\/generation\/town\/quarters\.json$/, /^data\/origins\/making\.json$/];
  // For the bundler: a table of the rules, or a text of theirs, is read where the rules are, from the tables' script
  // (web/page-rules.ts).
  static tabled(this: void, build: PluginBuilder) {
    build.onLoad({ filter: /[\\/]data[\\/].*\.(?:json|kyrt?|mercy)$/ }, async ({ path }) => {
      const at = ScriptText.at(path);
      if (!at.startsWith('data/') || ScriptText.shown.some(s => s.test(at))) { return undefined; }
      if ((await ScriptText.table(at)).length <= ScriptText.least) { return undefined; }
      const as = at.endsWith('.json') ? 'JSON.parse' : 'String';
      return { contents: `export default /* @__PURE__ */ ${as}(self.kyrieTables[${JSON.stringify(at)}]);`, loader: 'js' };
    });
  }
  private static at(path: string): string { return relative(ScriptText.root, path).replaceAll('\\', '/'); }
  // One, as the page is given it: data as the JSON it parses, a text as it stands.
  private static async table(at: string): Promise<string> {
    const text = await readFile(join(ScriptText.root, at), 'utf8');
    return at.endsWith('.json') ? JSON.stringify(JSON.parse(text)) : text;
  }
  // The tables' script: those the page's script asks for.
  static async tables(script: string): Promise<string> {
    const named = script.matchAll(/kyrieTables\[["'`]([^"'`]+)["'`]\]/g);
    const asked = [...new Set([...named].map(m => m[1]!))].sort();
    const read = await Promise.all(asked.map(async at =>
      `${JSON.stringify(at)}:${JSON.stringify(await ScriptText.table(at))}`));
    return ScriptText.plain(`self.kyrieTables={${read.join(',\n')}};\n`);
  }
  // Every letter past ASCII written by its number, as a script may write it in a string, a pattern or a name; but not
  // in a template told raw, where the number would be read as it stands.
  static plain(script: string): string {
    if (/String\.raw`[^`]*[\u0080-\uffff]/.test(script)) {
      throw new Error('A letter past ASCII stands in a String.raw template: it cannot be written by its number');
    }
    return script.replace(/[\u0080-\uffff]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  }
}
