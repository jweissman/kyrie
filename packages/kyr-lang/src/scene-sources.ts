import { SceneNames } from './scene-names';
import type { SceneFile } from './scene-types';

// Where each told line of a script's sections was written (the architecture review of 21 December, item 7: a told line
// names its source line): the pages' and choices' own are kept as they are lowered (ScenePages, SceneOptions); these
// are the sections' lines the engine tells besides, by the ids it tells them under: a cast entry's sighting (`seen
// when …: …`, <id>_seen or <id>_<name>: SceneCast), a thing's (SceneThings) and a way's shut (`shut: …`,
// <way>__shut: the Passage's own).
export class SceneSources {
  static of(file: SceneFile, names: SceneNames): Record<string, { file: string; line: number }> {
    const out: Record<string, { file: string; line: number }> = {};
    let who: string | undefined, way: string | undefined;
    for (const b of file.pages.find(p => p.kind === 'CAST')?.beats ?? []) {
      if (b.kind === 'speech' && b.words) { who = names.person(b.speaker); continue; }
      const seen = b.kind === 'plain' ? /^seen(?:\s+([a-z]\w*))?(?:\s+when\s+.+?)?:/.exec(b.text) : null;
      if (who && seen) { out[`${who}_${seen[1] ?? 'seen'}`] = { file: file.file, line: b.line }; }
    }
    // A thing's sighting (`seen as a sign when …: …`, <id>_seen: SceneThings).
    let what: string | undefined;
    for (const b of file.pages.find(p => p.kind === 'THINGS')?.beats ?? []) {
      if (b.kind === 'speech') { what = names.thing(b.speaker); continue; }
      if (what && b.kind === 'plain' && /^seen\b[^:]*:/.test(b.text)) {
        out[`${what}_seen`] = { file: file.file, line: b.line };
      }
    }
    for (const b of file.pages.find(p => p.kind === 'WAYS')?.beats ?? []) {
      if (b.kind !== 'plain') { continue; }
      const named = /^(.+?):\s*an?\s+\w+\s+from\s/.exec(b.text)?.[1];
      if (named && !/^shut$/.test(named)) { way = SceneNames.ident(named.replace(/\{\w+\}/g, '')); continue; }
      if (way && /^shut:/.test(b.text)) { out[`${way}__shut`] = { file: file.file, line: b.line }; }
    }
    return out;
  }
}
