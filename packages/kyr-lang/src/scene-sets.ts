import { SceneHeads } from './scene-heads';
import { SceneValues } from './scene-values';
import { SceneNames } from './scene-names';
import { SceneThings } from './scene-things';
import type { Beat, SceneFile } from './scene-types';

// The script's sets in words (OR-8097, slice 4): its places, the ways between them and its things, each a section.
//   ## Places      THE PIT: The oubliette               (a room of the module's, called pit)
//   ## Ways        the stone steps up into the yard: a stair from the cellar to the yard
//                  the ford road down into {town}: a road from the yard to the road, 20 minutes, open when <words>
//                      shut: Morrow stands between you and the ford gate.
//                  the sack-hoist: a shaft from the loft to the bank, 1 minute
//   ## Things      (SceneThings: a thing and its states and changes, or an item of a kind of the catalog's)
// Each lowers to the Place, Passage and Thing the engine holds, a way named by its words.
export class SceneSets {
  static lower(file: SceneFile, names: SceneNames): string[] {
    return [...this.places(this.section(file, 'PLACES')), ...this.ways(this.section(file, 'WAYS'), file),
      ...SceneThings.lower(this.section(file, 'THINGS'), file, names)];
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
  private static readonly kinds = new Set(['stair', 'road', 'path', 'door', 'gate', 'passage', 'way', 'track',
    'shaft']);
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
}
