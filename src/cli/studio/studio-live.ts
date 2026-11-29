import { SourceIndex } from '../../frame/source-index';
import type { Draft } from './studio-drafts';

// One version's words as a running world may hold them, and the words to hold instead.
export interface Rewrite { pattern: RegExp; holes: string[]; to: string }

// A running world with its drafts in it (Studio, OR-3820: "the entry replaced"): the host's checkpoint, as the page
// saves a game, with every string of its installed module and definition that a draft's words wrote (a literal's
// earlier version, its holes whatever the generator filled them with) written with the draft's words instead, the
// holes filled as they were. What has been told stays as it was told (its events, its log: narration is durable);
// what is told from now on is the draft's. Nothing is read from or written to a file here.
export class StudioLive {
  // The checkpoint with its drafts in it, and how many strings they changed.
  static patched(saved: string, drafts: readonly Draft[]): { saved: string; replaced: number } {
    if (!drafts.length) { return { saved, replaced: 0 }; }
    const game = JSON.parse(saved) as { checkpoint: { save: { module: unknown; definition?: unknown } } };
    const rewrites = drafts.flatMap(d => d.versions.filter(v => v !== d.words).map(v => this.rewrite(v, d.words)));

    const counted = { n: 0 }, save = game.checkpoint.save;
    save.module = this.walk(save.module, rewrites, counted);
    if (save.definition) { save.definition = this.walk(save.definition, rewrites, counted); }
    return { saved: JSON.stringify(game), replaced: counted.n };
  }
  // A version's words as found in a running world, any hole any words; and the draft's words, each hole filled with
  // what it was filled with where they were found.
  static rewrite(from: string, to: string): Rewrite {
    const holes = [...from.matchAll(SourceIndex.hole)].map(m => m[0]);
    // Words of fewer than three (a name) are its words only where a string is them whole, never inside another's.
    // A hole is a name's words: no stop in it; the last, where the words end on it, as long as it runs.
    const parts = from.split(SourceIndex.hole).map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const body = parts.map((p, i) => i === 0 ? p : `${i === parts.length - 1 && !p ? '([^.;:!?"\\n]+)'
      : '([^.;:!?"\\n]+?)'}${p}`).join('');
    const pattern = new RegExp(from.split(/\s+/).length < 3 ? `^${body}$` : body, 'g');
    return { pattern, holes, to };
  }
  static rewritten(text: string, r: Rewrite): string {
    return text.replace(r.pattern, (...m: string[]) => {
      const filled = new Map(r.holes.map((h, i) => [h, m[i + 1] ?? '']));
      return r.to.replace(SourceIndex.hole, h => filled.get(h) ?? h);
    });
  }
  private static walk(value: unknown, rewrites: Rewrite[], counted: { n: number }): unknown {
    if (typeof value === 'string') {
      const out = rewrites.reduce((t, r) => this.rewritten(t, r), value);
      if (out !== value) { counted.n++; }
      return out;
    }
    if (Array.isArray(value)) { return value.map(v => this.walk(v, rewrites, counted)); }
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, this.walk(v, rewrites, counted)]));
    }
    return value;
  }
}
