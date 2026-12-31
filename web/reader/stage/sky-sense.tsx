import type { Instrument } from '../../../src/presentation/instruments';
import { Glyphs } from '../creation/glyphs';
import { SkyOpen } from './sky-open';

// A sense the company has earned: passive, engine-read and apart from the scene's acts. Where the act just done opened
// the sky (lying back to watch it: SkyOpen, OR-9700), its reading as the engine says it, the moon and the month's
// bright star for anyone, the sign's emblem only for one who reads the stars: with what is told of the place (open), as it is what an act of theirs came to.
// The sign that is rising otherwise stands in the menu, by the day (OR-13798).
export class SkySense {
  static View({ instruments, open: opened }: { instruments?: Instrument[]; open?: boolean }) {
    const open = SkyOpen.of(instruments);
    if (!!open !== !!opened) { return null; }
    if (open) {
      return <aside className="sky-sense open" data-instrument="sky" data-open="" aria-label={`${open.label}: ${open.said}`}>
        {open.emblem && <Glyphs.View id={open.emblem} className="sky-sense-emblem" />}
        <span>{open.said}</span>
      </aside>;
    }
    const sky = instruments?.find(i => i.id === 'sky' && i.relevant && i.emblem && i.name);
    if (!sky?.emblem || !sky.name) { return null; }
    return <aside className="sky-sense" data-instrument="sky" aria-label={`${sky.name} rising`}>
      <Glyphs.View id={sky.emblem} className="sky-sense-emblem" />
      <span>{sky.name}</span>
    </aside>;
  }
}
