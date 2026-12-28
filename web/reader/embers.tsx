import { useEffect, useRef } from 'react';
import type { Backdrop as Kind } from '../../src/creation/opening-pages';
import { SkyCanvas } from './creation/sky-canvas';
import { EmberLoop } from './ember-loop';

// Sparks going up through the dark, as off a fire out of sight below the page (IG-14, the owner: the title was much
// better with them; quiet never meant still): a field of particles, each carried by its heat, cooling as it rises,
// near and far, blown in the wind (OR-1803) and stirred by the air (EmberField, OR-2224: the owner, 28 November,
// evening, "a much more convincing particle sim of the embers already there"). One field for the page's life, carried
// on wherever it is drawn (TO-03), drawn on a canvas (EmberLoop), stopped while the page is not seen; gone for one who
// asks for less motion.
export class Embers {
  static View() {
    const canvas = useRef<HTMLCanvasElement>(null);
    useEffect(() => (canvas.current ? EmberLoop.attach(canvas.current) : undefined), []);
    return <div className="motes" aria-hidden="true"><canvas ref={canvas} /></div>;
  }
}

// What stands behind an engine page, as its hints say (PageHints.backdrop), drawn by the frame and never chosen by the
// page: the embers going up in the dark (the title's); the night sky (every page of creation: the owner, 28 December;
// OR-13303), one from its first step to setting out, never drawn again as the step changes; the dark alone; or nothing
// of the frame's (a country's painting is the shell's, behind the frame).
export class Backdrop {
  static View({ kind }: { kind?: Kind }) {
    if (kind === 'embers') { return <Embers.View />; }
    if (kind === 'sky') { return <div className="night" data-backdrop="sky" aria-hidden="true"><SkyCanvas.Behind /></div>; }
    return null;
  }
}
