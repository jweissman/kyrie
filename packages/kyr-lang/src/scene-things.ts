import { SceneHeads } from './scene-heads';
import { SceneValues } from './scene-values';
import { SceneNames } from './scene-names';
import { ModuleSource } from './module-source';
import type { Beat, SceneFile } from './scene-types';

// The script's things in words (OR-8097, slice 4; ## Things), an entry each, its head the thing's name in capitals,
// what it is called, and where it lies:
//   THE ALARM-BELL ROPE: the alarm-bell rope (in the cellar)          (a thing of the script's, with states)
//       taut: The ford-keepers' bell-rope, …     (each state, the first how it begins)
//       * Cut the bell-rope [taut to cut; when <words>; refused: …]   (a change, by whoever is there)
//   THE OLD BAR: an old miner's pinch-bar, a crowbar (nowhere)        (an item: a kind of the catalog's, after a comma)
//       seen as a sign when <words>: The old pinch-bar lies …          (told near it while that holds, OR-9162)
//       a wonder, natural and rare, for aesthetic and scientific: …   (a wonder, OR-440: whence, how rare, what for)
// Each lowers to the Thing (or the Item, of its kind) the engine holds, and its sightings to observations of it.
type Part = { field: string; value: unknown };
interface Entry { id: string; name: string; kind?: string; at?: string; line: number; lines: string[]; parts: Part[];
  seen: string[] }
export class SceneThings {
  static lower(beats: readonly Beat[], file: SceneFile, names: SceneNames): string[] {
    const out: Entry[] = [];
    for (const b of beats) {
      if (b.kind === 'speech') { out.push(this.entry(b, file, names)); }
      else if (b.kind === 'plain' && out.length) { this.part(b.text, out.at(-1)!, { file, line: b.line }); }
      else if (b.kind === 'option' && out.length) {
        const change = this.change(b, file);
        out.at(-1)!.lines.push(change.kyr); out.at(-1)!.parts.push(change.part);
      } else {
        // A head not read as one had left the thing out of the world without a word (`THE POUND_LOCK: …`).
        throw new Error(`${file.file}:${b.line}: a thing begins with its name in capitals (THE OLD BAR: an old bar (nowhere))`);
      }
    }
    return out.flatMap(t => [t.kind ? this.item(t, file) : SceneValues.thing({ id: t.id, name: t.name,
      head: t.at ? `at ${t.at}` : 'nowhere', lines: t.lines,
      values: { site: t.at ? { anchor: 'at', id: t.at } : undefined, parts: t.parts } }), ...t.seen]);
  }
  // `THE OLD BAR: an old miner's pinch-bar, a crowbar (nowhere)`: its id the front matter's, its name, its kind after
  // a comma (an item of the catalog's), and where it lies (in, on or at a place, or nowhere until something puts it).
  private static entry(b: Extract<Beat, { kind: 'speech' }>, file: SceneFile, names: SceneNames): Entry {
    const id = names.thing(b.speaker);
    if (!id) { throw new Error(`${file.file}:${b.line}: ${b.speaker}: no thing the front matter's things name`); }
    const at = b.acts.map(a => a.text).find(t => /^(in|on|at)\s|^nowhere$/.test(t));
    if (!at) { throw new Error(`${file.file}:${b.line}: ${b.speaker}: where it is ((in the cellar), or (nowhere))`); }
    const [name, kind] = b.words.split(/,\s*/);
    return { id, name: name!.trim(), ...kind ? { kind: SceneNames.ident(kind.replace(/^(an?|some)\s+/, '')) } : {},
      ...at === 'nowhere' ? {} : { at: SceneNames.ident(at.replace(/^(in|on|at)\s+/, '')) }, line: b.line, lines: [],
      parts: [], seen: [] };
  }
  private static readonly seen = /^seen(?:\s+as\s+an?\s+(\w+))?(?:\s+when\s+(.+?))?:\s*(.+)$/;
  private static readonly wonder = /^a wonder,\s*(\w+)\s+and\s+(\w+),\s*for\s+(.+?):\s*(.+)$/;
  private static part(text: string, t: Entry, at: { file: SceneFile; line: number }): void {
    const seen = this.seen.exec(text), wonder = this.wonder.exec(text), state = /^(\w+):\s*(.+)$/.exec(text);
    if (seen) {
      // Told near it while its condition holds (OR-8436, as the cast's sightings are), as a sign where it says so.
      const when = seen[2] ? SceneHeads.said(seen[2], at.file.file, at.line).replace(/\byou\b/g, 'party') : 'true';
      t.seen.push(SceneValues.observe({ id: `${t.id}_seen`, place: t.id, near: true, when, text: seen[3]!.trim(),
        ...seen[1] ? { aspect: seen[1] } : {} }));
    } else if (wonder) {
      const why = wonder[3]!.split(/\s*(?:,|\band\b)\s*/).filter(Boolean), told = wonder[4]!.trim();
      t.lines.push(`Wonder ${wonder[1]} ${wonder[2]} for ${why.join(', ')} ${JSON.stringify(told)}.`);
      t.parts.push({ field: 'wonder', value: { from: wonder[1], rarity: wonder[2], for: why, text: told } });
    } else if (state && !t.kind) {
      t.lines.push(`State ${state[1]!} ${JSON.stringify(state[2]!.trim())}.`);
      t.parts.push({ field: 'state', value: { id: state[1]!, flags: [], text: state[2]!.trim() } });
    } else {
      throw new Error(`${at.file.file}:${at.line}: ${t.kind ? 'an item\'s line is seen when <words>: …'
        : 'a state is <its name>: <what it looks like>'} (or seen when <words>: …, a wonder, <whence> and <how rare>, `
        + 'for <what>: …)');
    }
  }
  // `Item old_bar "an old miner's pinch-bar" is crowbar nowhere.`: the parser's own field for its line
  // (ModuleGrammar.ItemDecl), its kind the catalog's, refused as the module is made where the catalog has no such kind.
  private static item(t: Entry, file: SceneFile): string {
    if (t.parts.length) { throw new Error(`${file.file}:${t.line}: ${t.name}: an item's states are not read yet`); }
    const value = { id: t.id, kind: t.kind!, ...t.at ? { place: t.at } : {}, name: t.name };
    return ModuleSource.field({ field: 'item', value }, `Item ${t.id} ${JSON.stringify(t.name)} is ${t.kind} `
      + `${t.at ? `at ${t.at}` : 'nowhere'}.`, { generator: 'scene', construct: 'Item' });
  }
  // `* Cut the bell-rope [taut to cut; when <words>; refused: …]`: a change from one state to another, made while the
  // condition holds, and what is said where it does not.
  private static change(b: Extract<Beat, { kind: 'option' }>, file: SceneFile): { kyr: string; part: Part } {
    const items = b.guards.flatMap(g => g.split(';')).map(g => g.trim());
    const move = items.map(i => /^(\w+)\s+to\s+(\w+)$/.exec(i)).find(Boolean);
    if (!move) { throw new Error(`${file.file}:${b.line}: ${b.label}: which state to which ([taut to cut])`); }
    const when = items.find(i => i.startsWith('when '))?.slice(5);
    const refused = items.find(i => i.startsWith('refused:'))?.slice(8).trim();
    const said = when ? SceneHeads.said(when, file.file, b.line).replace(/\byou\b/g, 'party') : undefined;
    // As the parser makes a ChangePart: made only while its condition holds, and why not while it does not (OR-8410).
    const part = { field: 'change', value: { id: move[2]!, label: b.label, from: move[1]!, to: move[2]!,
      ...said ? { when: SceneValues.condition(said), ...refused ? { why: refused } : {} } : {} } };
    return { kyr: `Change ${move[2]} ${JSON.stringify(b.label)} from ${move[1]} to ${move[2]}`
      + `${said ? ` when ${said}` : ''}${refused ? ` ${JSON.stringify(refused)}` : ''}.`, part };
  }
}
