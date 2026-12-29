import { useEffect, useState } from 'react';
import { EmberLoop } from '../reader/ember-loop';
import { Backdrop } from '../reader/embers';
import { ZxEmbers } from '../reader/spectrum/zx-embers';
import { ZxGrids } from '../reader/spectrum/zx-grid';
import type { WayId } from '../reader/ember-way';
import { Instruments } from './instruments';
import type { LookbookRowSet } from './lookbook-app';
import type { Specimen, Variant } from './specimen';

interface EmberSet extends Variant { trial?: WayId }

// The embers alone and live (the owner, 28 December: "It would be interesting to explore some motion design with the
// particles ... they could scatter and become stars, or fall to become rain/meteors"; DR-532): creation's own backdrop
// (Backdrop's curtain, the game's one field and loop), and nothing of a page over it. Each set is a motion the field
// may be given (EmberWay): the fire's is seen first, for a beat, so that the passage into the motion is seen; a
// press on the dark gives the sparks back to the fire, and another takes them again. The stars are the game's since
// DR-533 (New Game's page and the making's, by the engine's hint); the others are tried here alone.
export class EmbersInstrument {
  // The classes its own markup may carry (test/lookbook): containers of the lookbook's, nothing of a page's.
  static readonly context = ['lookbook-instrument', 'lookbook-stage', 'lookbook-embers', 'zx-app', 'zx'];
  static readonly sets: EmberSet[] = [
    { id: 'fire', title: 'The fire\'s, as the title has them' },
    { id: 'stars', title: 'Scattered, and become stars', trial: 'stars' },
    { id: 'sign', title: 'Settled into a sign', trial: 'sign' },
    { id: 'turning', title: 'The sky turning', trial: 'turning' },
    { id: 'rain', title: 'Fallen, as rain', trial: 'rain' },
    { id: 'meteors', title: 'Stars, and a meteor now and then', trial: 'meteors' }];
  // How long the fire is seen before a set's motion begins, in ms; how often the readout is read again.
  static readonly beat = 2500;
  static readonly read = 500;
  static readonly specimen: Specimen = { id: 'embers', kind: 'instrument', title: 'The embers', height: 560,
    variants: EmbersInstrument.sets,
    about: 'The title\'s and creation\'s one field of sparks (EmberField, EmberLoop) on the flat dark, in the motions '
      + 'it may be tried in. The fire\'s is the title\'s: heat rises and cools, near and far, in the wind. The '
      + 'stars are the game\'s too, from New Game on. The rest are trials of the lookbook\'s (EmberWay), each the '
      + 'same sparks and the same light with another thing moving them: settled into a sign\'s own stars (in the '
      + 'game the sky\'s instrument calls them to the sign it rests on); a sky turning about its '
      + 'pole; the lift gone and the sparks fallen as rain; stars, and a meteor now and then. No spark is put '
      + 'anywhere while it is seen, and no light is there at once. Press the dark to give the sparks back to the '
      + 'fire, and again to take them.',
    draw: { mono: (rows, at) => <EmbersInstrument.View key={at.variant} rows={rows} set={at.variant} />,
      spec: () => <EmbersInstrument.Zx /> } };
  // The Spectrum's own embers (ZxEmbers), in character cells on its own screen: the fire's, and no other motion.
  static Zx() {
    const grid = ZxGrids.use();
    return <div className="lookbook-instrument" data-instrument="embers" data-set="fire">
      <div className="zx-app lookbook-stage" data-render="spectrum"><div className="zx" id="page">
        <ZxEmbers.View grid={grid} /></div></div>
      <Instruments.Readout said={[['motion', 'the fire\'s, in cells'], ['cells', `${grid.cols} by ${grid.rows}`]]} />
    </div>;
  }
  static View({ rows, set }: { rows: LookbookRowSet; set?: string }) {
    const tried = EmbersInstrument.sets.find(s => s.id === set) ?? EmbersInstrument.sets[0]!, field = EmberLoop.field;
    const [taken, take] = useState(false), [, again] = useState(0), figure = rows.making.catalog.signs[0]?.stars ?? [];
    useEffect(() => {
      const beat = window.setTimeout(() => take(true), EmbersInstrument.beat);
      const read = window.setInterval(() => again(n => n + 1), EmbersInstrument.read);
      return () => { window.clearTimeout(beat); window.clearInterval(read); };
    }, []);
    const moving = taken && tried.trial ? tried.trial : undefined;
    useEffect(() => {
      EmberLoop.move(moving, figure);
      return () => EmberLoop.move();
    }, [moving]);
    return <div className="lookbook-instrument" data-instrument="embers" data-set={tried.id} data-motion={moving ?? 'fire'}>
      <button type="button" className="lookbook-stage lookbook-embers" aria-pressed={!!moving} disabled={!tried.trial}
        aria-label={`${tried.title}: press to give the sparks back to the fire, or to take them again`}
        onClick={() => take(!taken)}><Backdrop.View kind="curtain" /></button>
      <Instruments.Readout said={[['motion', moving ?? 'the fire\'s'], ['sparks', field.embers.length || undefined],
        ['streaks', field.embers.filter(e => e.spark).length], ['drawn', EmberLoop.running ? 'yes' : 'no (less motion '
          + 'asked for, or the page put away)'], ['the field\'s clock', `${Math.floor(field.t)} s`]]} />
    </div>;
  }
}
