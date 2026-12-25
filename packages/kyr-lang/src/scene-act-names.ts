import { SceneNames } from './scene-names';
import type { Beat, SceneFile } from './scene-types';

type Option = Extract<Beat, { kind: 'option' }>;
interface Named { file: string; line: number; words: string }
// What a choice is called in Kyr where its script gives it no name (`[id <name>]`): by its label (Strike a match, two
// left is strike_a_match_two_left); a beat the page plays itself, by the first words told in it (Light in the hole,
// Captain! is light_in_the_hole_captain). Words are changed as a script is written, and two edits that say nothing new
// of the play leave every act who it was (OR-11259):
//   - a page moved. Words said on two pages name each act by its page as well (wait_cellar, wait_yard): numbered in the
//     order they came, the two had changed places with their pages.
//   - a label changed. The act it names is another, which matters only where something reads it: `done(<act>)`, in the
//     folder's scripts or its Kyr. Such an act must have a name of its own, and is refused at its line until it does,
//     the name to write given.
export class SceneActNames {
  private readonly made = new Map<string, Named>();
  private readonly shared = new Set<string>();
  constructor(files: readonly SceneFile[]) {
    const on = new Map<string, object>();
    for (const page of files.flatMap(f => f.pages)) {
      for (const [i, b] of page.beats.entries()) {
        if (b.kind !== 'option') { continue; }
        const words = SceneNames.ident(SceneActNames.words(b, page.beats.slice(i + 1)));
        if (words && (on.get(words) ?? page) !== page) { this.shared.add(words); }
        on.set(words, page);
      }
    }
  }
  // The words an option is named by: its label, or the first told in a beat, to the next option.
  static words(option: Option, after: readonly Beat[]): string {
    if (!/^when\s/.test(option.label)) { return option.label.replace(/·/g, ' '); }
    const next = after.findIndex(b => b.kind === 'option'), told = next < 0 ? after : after.slice(0, next);
    return told.flatMap(b => b.kind === 'speech' ? [b.words, ...b.directions]
      : b.kind === 'narration' || b.kind === 'plain' ? [b.text] : []).filter(Boolean).join(' ')
      .replace(/['‘’]/g, '').split(/\s+/).slice(0, 6).join(' ');
  }
  // Its name, one the module has not used. words: as the option says them; row: what sets this row of it apart (`, two
  // left`), where a counter it spends makes it one for each left.
  name(words: string, at: { file: string; line: number; page: string; used: Readonly<Record<string, unknown>> },
    row = ''): string {
    const said = SceneNames.ident(words), base = SceneNames.ident(`${words}${row}`) || at.page;
    const own = this.shared.has(said) ? `${base}_${at.page}` : base;
    let id = own;
    for (let n = 2; at.used[id]; n++) { id = `${own}_${n}`; }
    this.made.set(id, { file: at.file, line: at.line, words });
    return id;
  }
  // Refuses an act read by a name its words alone gave it.
  read(texts: readonly string[]): void {
    for (const [, id] of texts.flatMap(t => [...t.matchAll(/\bdone\((\w+)\)/g)])) {
      const act = this.made.get(id!);
      if (act) {
        throw new Error(`${act.file}:${act.line}: ${act.words}: done(${id}) reads this choice, whose name is made of its `
          + `words and would change with them: name it, [id ${id}]`);
      }
    }
  }
}
