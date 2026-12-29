import type { PluginBuilder } from 'bun';
import { readFile } from 'node:fs/promises';

// How a script is written so that a browser is soonest done reading it (OR-13480): it is read whole before anything in
// it is run, the engine's 33 MB before its worker answers anything, and a new life's first press waits on what is left
// of that. Two thirds of the engine's is the authored files' texts, which the bundler writes as templates, each letter
// of one read twice over (as written, and as meant); a sixth is the catalog's data, written as objects, which are
// several times as long read as script than as JSON; and one letter past ASCII anywhere has the whole of it held at two
// bytes a letter.
export class ScriptText {
  // The fewest letters of data worth parsing apart.
  private static readonly least = 8000;
  // For the bundler: data of any size is a string the script parses as it is run, where it is read at all.
  static parsed(this: void, build: PluginBuilder) {
    build.onLoad({ filter: /\.json$/ }, async ({ path }) => {
      const value = JSON.parse(await readFile(path, 'utf8')) as unknown, json = JSON.stringify(value);
      return typeof value === 'object' && json.length > ScriptText.least
        ? { contents: `export default /* @__PURE__ */ JSON.parse(${JSON.stringify(json)});`, loader: 'js' } : undefined;
    });
  }
  // What stands for the authored files in the script until they are written in.
  private static readonly files = 'KYRIE_FILES';
  // For the bundler: the files are not its to write (web/bundles.generated.json).
  static apart(this: void, build: PluginBuilder) {
    build.onLoad({ filter: /bundles\.generated\.json$/ },
      () => ({ contents: `export default ${ScriptText.files};`, loader: 'js' }));
  }
  // The script with the files written in, as the JSON they are kept in: each a string between quotes.
  static written(script: string, files: string): string {
    const [before, after, ...more] = script.split(ScriptText.files);
    if (after === undefined || more.length) { throw new Error('The engine\'s script names its files other than once'); }
    return ScriptText.plain(before + files + after);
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
