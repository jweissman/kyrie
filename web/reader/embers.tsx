import { useEffect, useRef } from 'react';
import type { Backdrop as Kind, Sparks } from '../../src/creation/opening-pages';
import { EmberLoop } from './ember-loop';

// Sparks going up through the dark, as off a fire out of sight below the page (IG-14, the owner: the title was much
// better with them; quiet never meant still): a field of particles, each carried by its heat, cooling as it rises,
// near and far, blown in the wind (OR-1803) and stirred by the air (EmberField, OR-2224: the owner, 28 November,
// evening, "a much more convincing particle sim of the embers already there"). One field for the page's life, carried
// on wherever it is drawn (TO-03), drawn on a canvas (EmberLoop), stopped while the page is not seen; gone for one who
// asks for less motion.
// How they move is the engine's too (PageHints.sparks, DR-512): the fire's, or the stars the fire lets go into. A
// page of the engine's says one or the other; where the embers are drawn with neither said (while a country is
// drawn), the field goes on as it was.
export class Embers {
  static View({ sparks }: { sparks?: Sparks | 'fire' }) {
    const canvas = useRef<HTMLCanvasElement>(null);
    useEffect(() => (canvas.current ? EmberLoop.attach(canvas.current) : undefined), []);
    useEffect(() => { if (sparks) { EmberLoop.move(sparks === 'fire' ? undefined : sparks); } }, [sparks]);
    return <div className="motes" aria-hidden="true" data-sparks={sparks}><canvas ref={canvas} /></div>;
  }
}

// What stands behind an engine page, as its hints say (PageHints.backdrop), drawn by the frame and never chosen by the
// page: the embers going up in the dark (the title's); the black curtain with the embers before it (creation's, the
// owner, 27 November: "I'd prefer black curtain and embers"; no painting, and nothing panned or zoomed); the dark
// alone; or nothing of the frame's (a country's painting is the shell's, behind the frame).
export class Backdrop {
  static View({ kind, sparks }: { kind?: Kind; sparks?: Sparks }) {
    const embers = <Embers.View sparks={sparks ?? 'fire'} />;
    if (kind === 'embers') { return embers; }
    if (kind === 'curtain') { return <div className="curtain" data-backdrop="curtain" aria-hidden="true">{embers}</div>; }
    return null;
  }
}
