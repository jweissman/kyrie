import { useEffect, useRef } from 'react';
import { EffectSheet } from '../effects/effect-sheet';
import { EffectStage } from '../effects/effect-stage';
import type { View } from '../effects/effect-types';
import { Instruments } from './instruments';
import type { Specimen, Variant } from './specimen';

// The effects by their three lists (the owner, 31 December: "a simple pattern language for expressing different elements
// and conditions"; OR-14142, DR-688): every substance in every shape, on a floor of the hall's grey, burning or going
// through its moments. A new line of either list is seen here with nothing more written.
export class EffectsInstrument {
  // The classes its own markup may carry (test/lookbook).
  static readonly context = ['lookbook-instrument', 'lookbook-stage', 'lookbook-effects'];
  static readonly sets: Variant[] = [{ id: 'still-there', title: 'Every substance in every shape' },
    { id: 'moments', title: 'Through their moments: gather, go, land, linger, fade' }];
  static readonly specimen: Specimen = { id: 'effects', kind: 'instrument', title: 'The effects', height: 900,
    variants: EffectsInstrument.sets,
    about: 'A substance (its colours, its grain, how it moves, the light it casts and what is seen with it) in a shape '
      + '(a ball, a disc, a lance, a cone, a ring), through its moments. Each is a line of plain values '
      + '(web/effects), drawn from a key and a time alone. Nothing flashes, and where less motion is asked for '
      + 'each is one still picture. The rows are the substances and the columns the shapes.',
    draw: { mono: (_, at) => <EffectsInstrument.View key={at.variant} set={at.variant} /> },
    apart: { spec: 'The Spectrum has no arena, and no fire but its own embers.' } };
  static View({ set }: { set?: string }) {
    const canvas = useRef<HTMLCanvasElement>(null), moving = set === 'moments';
    useEffect(() => EffectsInstrument.run(canvas.current!, moving), [moving]);
    return <div className="lookbook-instrument" data-instrument="effects" data-set={set}>
      <div className="lookbook-stage"><canvas className="lookbook-effects" ref={canvas} /></div>
      <Instruments.Readout said={[['down', EffectSheet.rows.join(', ')], ['across', EffectSheet.columns.join(', ')]]} />
    </div>;
  }
  // Drawn until the page puts it away; once only, where less motion is asked for.
  private static run(canvas: HTMLCanvasElement, moving: boolean): () => void {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, stage = new EffectStage(canvas);
    let frame = 0;
    const draw = (now: number) => {
      const seconds = still ? EffectsInstrument.moment : now / 1000, view = EffectsInstrument.view(canvas);
      stage.draw(view, seconds, { effects: EffectSheet.at(seconds, moving && !still), ink: [0.38, 0.39, 0.44, 1] });
      frame = still ? 0 : requestAnimationFrame(draw);
    };
    const sized = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); });
    sized.observe(canvas.parentElement!);
    return () => { sized.disconnect(); cancelAnimationFrame(frame); };
  }
  private static readonly moment = 7.3;
  // The whole sheet in the stage, as large as it goes.
  private static view(canvas: HTMLCanvasElement): View {
    const { clientWidth, clientHeight } = canvas.parentElement!, points = Math.min(2, window.devicePixelRatio || 1);
    const [wide, tall] = [Math.round(clientWidth * points), Math.round(clientHeight * points)], [w, h] = EffectSheet.place;
    if (canvas.width !== wide || canvas.height !== tall) { [canvas.width, canvas.height] = [wide, tall]; }
    const across = w * EffectSheet.columns.length, scale = Math.min(wide / across, tall / (h * EffectSheet.rows.length));
    return { x: (wide - across * scale) / 2, y: 0, scale, wide, tall };
  }
}
