import type { Frame } from '../creation/protocol';
import { Words } from '../presentation/words';

// Where the company is, and what a place opens, in the words every dress heads its page with (OR-11913: the Spectrum's
// head had named the room alone, "The guard room", and never the town or the site it is in, nor the country or the
// chapter just come into).
export class WhereTold {
  // On a level of a site, the level first, then the site: "The long halls, the old dead under Brightbridge" (the
  // heading had never said which level the company was on: NVR-17); else the country, then what of it they are in.
  static path(frame: Pick<Frame, 'title' | 'screen'>): string[] {
    const path = frame.screen.path, level = path.findLast(p => p.kind === 'level');
    if (level) { return [level.name, path.findLast(p => p.kind === 'site' || p.kind === 'building')?.name ?? frame.title]; }
    const named = path.filter(p => ['settlement', 'site', 'wilderness'].includes(p.kind)).map(p => p.name);
    return [frame.title, ...named.filter(n => n !== frame.title)].slice(0, 3);
  }
  // The same from the nearest to the widest, none said twice (the market-place of a town says the town); extra: said
  // before them.
  static nearest(frame: Pick<Frame, 'title' | 'screen'>, extra?: string): string[] {
    const path = this.path(frame), level = frame.screen.path.some(p => p.kind === 'level');
    const all = [...extra ? [extra] : [], ...level ? path : path.toReversed()];
    return all.filter((w, i) => w && !all.slice(0, i).some(o => o.toLowerCase().includes(w.toLowerCase())));
  }
  // What the place stands in, for a head that has room for one more name: the nearest its own does not say.
  static within(frame: Pick<Frame, 'title' | 'screen'>): string | undefined {
    const name = frame.screen.place.name;
    return this.nearest(frame, name).find(n => n !== name);
  }
  // The country or the chapter a place opens, over it: "Into the Reedlands".
  static heading({ heading: h }: Pick<Frame['leaf'], 'heading'>): string | undefined {
    return h && (h.kind === 'country' ? `Into ${h.title}` : Words.upper(h.title));
  }
}
