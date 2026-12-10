import { SceneHeads } from './scene-heads';
import { SceneValues } from './scene-values';
import { SceneNames } from './scene-names';
import type { Beat, SceneFile } from './scene-types';

// The script's sets in words (OR-8097, slice 4): its places, the ways between them and its things, each a section.
//   ## Places      THE PIT: The oubliette               (a room of the module's, called pit)
//   ## Ways        the stone steps up into the yard: a stair from the cellar to the yard
//                  the ford road down into {town}: a road from the yard to the road, 20 minutes, open when <words>
//                      shut: Morrow stands between you and the ford gate.
//   ## Things      THE ALARM-BELL ROPE: the alarm-bell rope (in the cellar)
//                      taut: The ford-keepers' bell-rope, … (each state, the first how it begins)
//                      * Cut the bell-rope [taut to cut; when <words>; refused: …]   (a change, by whoever is there)
// Each lowers to the Place, Passage and Thing the engine holds, a way named by its words.
export class SceneSets {
  static lower(file: SceneFile, names: SceneNames): string[] {
    return [...this.places(this.section(file, 'PLACES')), ...this.ways(this.section(file, 'WAYS'), file),
      ...this.things(this.section(file, 'THINGS'), file, names)];
  }
  private static section(file: SceneFile, kind: string): Beat[] {
    return file.pages.find(p => p.kind === kind)?.beats ?? [];
  }
  // A place: its name in capitals, the module's own by those words (THE PIT is pit).
  private static places(beats: readonly Beat[]): string[] {
    return beats.flatMap(b => {
      if (b.kind !== 'speech') { return []; }
      return [SceneValues.place(SceneNames.ident(b.speaker), b.words.trim())];
    });
  }
  // `<its words>: a <stair> from <place> to <place>[, 20 minutes][, open when <words>]`.
  private static readonly way = new RegExp(String.raw`^(.+?):\s*an?\s+(\w+)\s+from\s+(.+?)\s+to\s+(.+?)`
    + String.raw`(?:,\s*(\d+)\s+(minutes?|hours?))?(?:,\s*open\s+when\s+(.+))?$`);
  private static readonly kinds = new Set(['stair', 'road', 'path', 'door', 'gate', 'passage', 'way', 'track']);
  private static ways(beats: readonly Beat[], file: SceneFile): string[] {
    const out: { kyr: string[]; line: number }[] = [];
    for (const b of beats) {
      const text = b.kind === 'plain' ? b.text : '';
      const shut = /^shut:\s*(.+)$/.exec(text);
      if (shut && out.length) { out.at(-1)!.kyr.push(JSON.stringify(shut[1]!.trim())); continue; }
      const m = SceneSets.way.exec(text);
      if (!m) {
        if ('line' in b && text) { throw new Error(`${file.file}:${b.line}: a way is <its words>: a <stair> from <place> to <place>`); }
        continue;
      }
      if (!this.kinds.has(m[2]!)) { throw new Error(`${file.file}:${b.line}: ${m[2]}: no kind of way (${[...this.kinds].join(', ')})`); }
      const id = SceneNames.ident(m[1]!.replace(/\{\w+\}/g, '')), from = SceneNames.ident(m[3]!), to = SceneNames.ident(m[4]!);
      const opening = m[7] ? ` opening when ${SceneHeads.said(m[7], file.file, b.line).replace(/\byou\b/g, 'party')}` : '';
      out.push({ line: b.line, kyr: [`Passage ${id} ${JSON.stringify(m[1]!.trim())} is ${m[2]} between ${from} and ${to}`
        + `${m[5] ? ` taking ${m[5]} ${m[6]}` : ''}${opening}`] });
    }
    return out.map(w => `${w.kyr.join(' ')}.`);
  }
  private static things(beats: readonly Beat[], file: SceneFile, names: SceneNames): string[] {
    type Part = { field: string; value: unknown };
    const out: { id: string; name: string; at: string; lines: string[]; parts: Part[] }[] = [];
    for (const b of beats) {
      if (b.kind === 'speech') {
        const id = names.thing(b.speaker);
        if (!id) { throw new Error(`${file.file}:${b.line}: ${b.speaker}: no thing the front matter's things name`); }
        const at = b.acts.map(a => a.text).find(t => /^(in|on|at)\s/.test(t));
        if (!at) { throw new Error(`${file.file}:${b.line}: ${b.speaker}: where it is ((in the cellar))`); }
        out.push({ id, name: b.words.trim(), at: SceneNames.ident(at.replace(/^(in|on|at)\s+/, '')), lines: [],
          parts: [] });
      } else if (b.kind === 'plain' && out.length) {
        const state = /^(\w+):\s*(.+)$/.exec(b.text);
        if (!state) { throw new Error(`${file.file}:${b.line}: a state is <its name>: <what it looks like>`); }
        out.at(-1)!.lines.push(`State ${state[1]!} ${JSON.stringify(state[2]!.trim())}.`);
        out.at(-1)!.parts.push({ field: 'state', value: { id: state[1]!, flags: [], text: state[2]!.trim() } });
      } else if (b.kind === 'option' && out.length) {
        const change = this.change(b, file);
        out.at(-1)!.lines.push(change.kyr); out.at(-1)!.parts.push(change.part);
      }
    }
    return out.map(t => SceneValues.thing({ id: t.id, name: t.name, head: `at ${t.at}`, lines: t.lines,
      values: { site: { anchor: 'at', id: t.at }, parts: t.parts } }));
  }
  // `* Cut the bell-rope [taut to cut; when <words>; refused: …]`: a change from one state to another, made while the
  // condition holds, and what is said where it does not.
  private static change(b: Extract<Beat, { kind: 'option' }>, file: SceneFile):
    { kyr: string; part: { field: string; value: unknown } } {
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
