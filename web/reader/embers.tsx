import { useEffect, useRef, useState } from 'react';
import type { Backdrop as Kind } from '../../src/creation/opening-pages';
import { SkyCanvas } from './creation/sky-canvas';
import { EmberLoop } from './ember-loop';

// Sparks going up through the dark, as off a fire out of sight below the page (IG-14, the owner: the title was much
// better with them; quiet never meant still): a field of particles, each carried by its heat, cooling as it rises,
// near and far, blown in the wind (OR-1803) and stirred by the air (EmberField, OR-2224: the owner, 28 November,
// evening, "a much more convincing particle sim of the embers already there"). One field for the page's life, carried
// on wherever it is drawn (TO-03), drawn on a canvas (EmberLoop), stopped while the page is not seen; gone for one who
// asks for less motion.
// way: how they move, by what stands behind the page (Backdrop): the fire's, or the stars the fire lets go into
// (DR-533). Drawn with neither said, the field goes on as it was.
export class Embers {
  static View({ way }: { way?: 'fire' | 'stars' }) {
    const canvas = useRef<HTMLCanvasElement>(null);
    useEffect(() => (canvas.current ? EmberLoop.attach(canvas.current) : undefined), []);
    useEffect(() => { if (way) { EmberLoop.move(way === 'fire' ? undefined : way); } }, [way]);
    return <div className="motes" aria-hidden="true" data-sparks={way}><canvas ref={canvas} /></div>;
  }
}

// What stands behind an engine page, as its hints say (PageHints.backdrop), drawn by the frame and never chosen by the
// page: the embers going up in the dark (the title's); the sky; the dark alone; or nothing of the frame's (a country's
// painting is the shell's, behind the frame).
// The sky is one (DR-533, OR-13303; the owner, 28 December: "Build star passage", and "Maybe the 'cosmic' background
// should be for _every_ page in the painted creation flow"): New Game lets the title's fire go into it, its sparks come
// to rest among the night's own stars as those come up behind them, and it stands so behind every page of the making,
// from the first to setting out, turned by the ring its signs are on, its own stars and the sparks together (SkyStand).
export class Backdrop {
  static View({ kind }: { kind?: Kind }) {
    if (kind !== 'embers' && kind !== 'sky') { return null; }
    // The embers the node they were as the night comes up behind them, their canvas never made again under the sparks.
    return <>
      {kind === 'sky' && <Backdrop.Night key="night" />}
      <Embers.View key="embers" way={kind === 'sky' ? 'stars' : 'fire'} /></>;
  }
  // The night's own stars come up slowly after the title's sparks have been let go among them, the sparks seen to go
  // first (frame.css, for as long as rise says). A page gone on to meanwhile takes them up where they had come to, never
  // whole at once; on any page after, they stand.
  static readonly rise = 4000;
  private static rose?: number;
  static Night() {
    const [since] = useState(() => {
      const now = performance.now();
      if (!EmberLoop.starred || Backdrop.rose === undefined) { Backdrop.rose = now; }
      return Math.round(now - Backdrop.rose);
    }), rising = since < Backdrop.rise;
    return <div className="night" data-backdrop="sky" aria-hidden="true"
      {...rising ? { 'data-rising': true, style: { animationDelay: `-${since}ms` } } : {}}><SkyCanvas.Behind /></div>;
  }
  // What stood behind the page before one that says nothing of its own (while a country is drawn, and setting out): it
  // goes on.
  static standing(): Kind { return EmberLoop.starred ? 'sky' : 'embers'; }
}
