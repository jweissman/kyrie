import { useEffect, useRef } from 'react';
import { EffectSheet } from '../effects/effect-sheet';
import { Effects } from '../effects/effects';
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
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, effects = new Effects({ still });
    let frame = 0;
    const draw = (now: number) => {
      EffectsInstrument.drawn(canvas, effects, { seconds: now / 1000, moving: moving && !still });
      frame = still ? 0 : requestAnimationFrame(draw);
    };
    const sized = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); });
    sized.observe(canvas.parentElement!);
    return () => { sized.disconnect(); cancelAnimationFrame(frame); };
  }
  static drawn(canvas: HTMLCanvasElement, effects: Effects, { seconds, moving }: { seconds: number; moving: boolean }): void {
    const { clientWidth, clientHeight } = canvas.parentElement!, points = Math.min(2, window.devicePixelRatio || 1);
    const [wide, tall] = [Math.round(clientWidth * points), Math.round(clientHeight * points)];
    if (canvas.width !== wide || canvas.height !== tall) { [canvas.width, canvas.height] = [wide, tall]; }
    const on = canvas.getContext('2d', { alpha: false })!, [w, h] = EffectSheet.place;
    const [across, down] = [w * EffectSheet.columns.length, h * EffectSheet.rows.length];
    const scale = Math.min(wide / across, tall / down), view = { x: (wide - across * scale) / 2, y: 0, scale, wide, tall };
    on.fillStyle = '#62636f'; on.fillRect(0, 0, wide, tall);
    on.fillStyle = '#565762';
    for (let x = 0; x <= across; x += w) { on.fillRect(view.x + x * scale, 0, points, tall); }
    for (let y = h; y <= down; y += h) { on.fillRect(0, y * scale, wide, points); }
    effects.see(view, seconds, EffectSheet.at(seconds, moving));
    effects.light(on); effects.draw(on);
  }
}
