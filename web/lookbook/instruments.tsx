import { useState, type ReactNode } from 'react';
import type { CreationCard, CreationStep } from '../../src/creation/creation-flow';
import type { Catalog } from '../../src/creation/protocol';
import type { PageHints } from '../../src/creation/opening-pages';
import type { Instrument } from '../../src/presentation/instruments';
import { Attention } from '../../src/presentation/attention';
import { Presses } from '../../src/presentation/press';
import { Attending } from '../reader/attending';
import { CallingWheel } from '../reader/creation/calling-wheel';
import { ComposedCreation } from '../reader/creation/composed-creation';
import { Observatory } from '../reader/creation/observatory';
import { Backdrop } from '../reader/embers';
import { ReadTwice } from '../reader/creation/read-twice';
import { SkyOpen } from '../reader/stage/sky-open';
import { SkySense } from '../reader/stage/sky-sense';
import type { LookbookRowSet } from './lookbook-app';
import type { Specimen, Variant } from './specimen';

type Sign = Catalog['signs'][number];
// A set an instrument is tried with: the cards of a step of the making, as the engine asks it.
interface WheelSet extends Variant { cards: (rows: LookbookRowSet) => CreationCard[] }
interface SkySet extends Variant { whole: boolean; inset?: true; signs: (all: Sign[]) => Sign[]; placed: boolean }
interface NightSet extends Variant { phase?: number; reads: boolean }

// The instruments (the owner, 28 December: "If we could see the sky instrument in isolation, or the circular carousel
// wheels and test them with different objects/entities/glyph sets"; DR-530): each of the page's instruments alone and
// answering the hand, by the game's own component and its own wiring (the attention's one machine, a press read and
// a second press taken, the wheel's facing), with nothing of the page about it. An element is drawn once, in a state;
// an instrument is live: what it holds (attended, facing, drawn up, taken) is kept here in place of the page, and said
// in a line under it, so that a change to its timing or its geometry is tried by hand, at any size its window is
// given, with any set. Nothing is sent to an engine: a thing taken stays taken until another set is asked for.
// Each set is a step's own cards from the lookbook's rows, never a list of the lookbook's.
export class Instruments {
  // The classes of the lookbook's own about an instrument (its stage, its line of state), and the containers the
  // instruments' stylesheets read; held by test/lookbook, as the elements' are.
  static readonly context = ['composed', 'lookbook-instrument', 'lookbook-stage', 'lookbook-readout', 'sky-window',
    'scene-surface', 'sky-up', 'lookbook-head'];
  static step(rows: LookbookRowSet, id: string): CreationStep | undefined {
    return rows.making.steps.calling.steps.find(s => s.id === id);
  }
  static cards(id: string, change: (cards: CreationCard[]) => CreationCard[] = c => c) {
    return (rows: LookbookRowSet) => change(Instruments.step(rows, id)?.cards ?? []);
  }
  // A card without its painting, or without its painting and its figure: the wheel's next picture of it.
  static without(...parts: ('art' | 'figure')[]) {
    return (cards: CreationCard[]) => cards.map(c => {
      const { art, figure, ...rest } = c;
      return { ...rest, ...art && !parts.includes('art') ? { art } : {},
        ...figure && !parts.includes('figure') ? { figure } : {} };
    });
  }
  static readonly wheels: WheelSet[] = [
    { id: 'callings', title: 'The callings, painted (six)', cards: Instruments.cards('calling') },
    { id: 'figures', title: 'The callings, by their figures',
      cards: Instruments.cards('calling', Instruments.without('art')) },
    { id: 'glyphs', title: 'The callings, by their line glyphs',
      cards: Instruments.cards('calling', Instruments.without('art', 'figure')) },
    { id: 'signs', title: 'The signs (twelve glyphs)', cards: Instruments.cards('sign') },
    { id: 'perks', title: 'The perks (an odd number)', cards: Instruments.cards('perk') },
    { id: 'three', title: 'Three', cards: Instruments.cards('calling', c => c.slice(0, 3)) },
    { id: 'two', title: 'Two', cards: Instruments.cards('calling', c => c.slice(0, 2)) }];
  static readonly skies: SkySet[] = [
    { id: 'twelve', title: 'The twelve, whole', whole: true, signs: all => all, placed: true },
    { id: 'window', title: 'A window on the ring (a phone\'s)', whole: true, inset: true, signs: all => all,
      placed: true },
    { id: 'six', title: 'Six, evenly round', whole: true, signs: all => all.filter((_, i) => i % 2 === 0),
      placed: false },
    { id: 'three', title: 'Three', whole: true, signs: all => all.slice(0, 3), placed: false },
    { id: 'one', title: 'A sign at a time, overhead', whole: false, signs: all => all, placed: true }];
  static readonly nights: NightSet[] = [
    { id: 'crescent', title: 'A young moon', phase: .09, reads: false },
    { id: 'quarter', title: 'The first quarter, a sign read', phase: .25, reads: true },
    { id: 'full', title: 'Full', phase: .5, reads: true },
    { id: 'waning', title: 'Waning', phase: .8, reads: false },
    { id: 'dark', title: 'No moon', reads: false }];
  static readonly apart = 'The Spectrum draws none of the page\'s instruments: it reads the same cards as rows '
    + '(OR-2412).';
  static readonly all: Specimen[] = [
    { id: 'wheel', kind: 'instrument', title: 'The wheel', variants: Instruments.wheels, height: 520,
      about: 'A turntable seen a little from above (CallingWheel): its cards round a ring, the one faced whole at the '
        + 'front, the rest smaller and fainter the further round. The hand resting on one attends to it (140 ms); a '
        + 'press reads it and turns the wheel to it, the shorter way (900 ms); a second press or a hold takes it. It '
        + 'never turns under the hand. A card is drawn by its painting, else its figure, else its glyph. Every length '
        + 'is a share of the room the wheel is given.',
      draw: { mono: (rows, at) => <Instruments.Wheel key={at.variant} rows={rows} set={at.variant} /> },
      apart: { spec: Instruments.apart } },
    { id: 'sky', kind: 'instrument', title: 'The sky of the making', variants: Instruments.skies, height: 560,
      about: 'The observatory (Observatory, SkyCanvas, SkyTurn, SkyLens): the signs round one great ring over the '
        + 'drifting field. Whole, the hand turns it (a drag, the wheel) and the sign that comes overhead is read; a '
        + 'press draws a sign up, a second press or a hold takes it, and a touch on the open sky, or Escape, lets it '
        + 'go. It decides nothing: the signs and what one settles are the engine\'s.',
      draw: { mono: (rows, at) => <Instruments.Sky key={at.variant} rows={rows} set={at.variant} /> },
      apart: { spec: Instruments.apart } },
    { id: 'night', kind: 'instrument', title: 'The sky in play, opened', variants: Instruments.nights, height: 420,
      about: 'The sky the act just done opened (SkyOpen, lying back to watch it): Imbar\'s one night sky as the '
        + 'scene\'s surface for that frame, the moon by the age the engine reads, its reading in words beside it '
        + '(SkySense), the sign\'s glyph only for one who reads the stars. Still: no drift, no twinkle, no glow.',
      draw: { mono: (rows, at) => <Instruments.Night rows={rows} set={at.variant} /> },
      apart: { spec: 'The Spectrum draws no opened sky: its reading is a line of the telling.' } }];
  // What an instrument holds, in a line under it: each a name and its value, none where it has none.
  static Readout({ said }: { said: [string, string | number | undefined][] }) {
    return <p className="lookbook-readout" data-region="readout">{said.map(([name, value]) =>
      <span key={name} data-state={name}>{name} <b>{value ?? 'none'}</b></span>)}</p>;
  }
  static Wheel({ rows, set }: { rows: LookbookRowSet; set?: string }) {
    const tried = Instruments.wheels.find(w => w.id === set) ?? Instruments.wheels[0]!;
    const cards = tried.cards(rows), press = Instruments.step(rows, 'calling')?.press, first = cards[0]?.id ?? '';
    const [lit, look] = useState(first), [taken, take] = useState<string>();
    const [facing, face] = CallingWheel.useFacing(tried.id, first);
    const read = (id: string) => { look(id); face(id); };
    const reads = ReadTwice.use(tried.id, Presses.held(press), read, take);
    return <div className="lookbook-instrument" data-instrument="wheel" data-set={tried.id}>
      <div className="composed lookbook-stage" data-instrument="emblems">
        <CallingWheel.View cards={cards} lit={lit} facing={facing} taken={taken} look={look} read={reads}
          choose={take} press={press} label={tried.title} /></div>
      <Instruments.Readout said={[['cards', cards.length], ['facing', facing], ['attended', lit], ['taken', taken]]} />
    </div>;
  }
  static Sky({ rows, set }: { rows: LookbookRowSet; set?: string }) {
    const tried = Instruments.skies.find(s => s.id === set) ?? Instruments.skies[0]!;
    const signs = tried.signs(rows.making.catalog.signs), ids = signs.map(s => s.id), first = ids[0] ?? '';
    const step = Instruments.step(rows, 'sign'), at: PageHints['sky'] = tried.placed ? step?.hints?.sky : undefined;
    const drawing = tried.whole && !tried.inset, [chosen, choose] = useState<string>();
    const [att, send] = Attending.use(`lookbook:${tried.id}`, ids, first, { instrument: drawing });
    const lit = att.attended ?? first, zoom = drawing ? Attention.shown(att) : undefined;
    const [, out, draw] = ComposedCreation.useZoom(drawing, send, zoom);
    const consider = (id: string) => send({ kind: 'attend', id });
    const reads = ReadTwice.use(tried.id, Presses.held(step?.press), drawing ? draw : consider, choose);
    const sky = <Observatory.View signs={signs} focus={zoom ?? lit} attention={att.phase} at={at} chosen={chosen}
      onArrived={id => ComposedCreation.arrived(send, id)} onFocus={consider} onRead={reads} onTurn={consider}
      onChoose={choose} press={step?.press} whole={tried.whole} inset={!!tried.inset} zoom={zoom} onOut={out} />;
    return <div className="lookbook-instrument" data-instrument="sky" data-set={tried.id}>
      <div className="composed lookbook-stage">{tried.inset ? <div className="sky-window" data-region="sky">{sky}</div>
        : <><Backdrop.View kind="sky" />{sky}</>}</div>
      <Instruments.Readout said={[['signs', signs.length], ['attended', lit], ['drawn up', zoom], ['taken', chosen],
        ['attention', att.phase]]} />
    </div>;
  }
  // The instrument's row is made here, in the engine's shape of it (Instrument): the lookbook's fragment has no night
  // yet, so its reading is a stand-in of the lookbook's, the sign the catalogue's first.
  static Night({ rows, set }: { rows: LookbookRowSet; set?: string }): ReactNode {
    const tried = Instruments.nights.find(n => n.id === set) ?? Instruments.nights[0]!;
    const moon = tried.phase === undefined ? 'No moon' : tried.title.replace(/,.*/, '');
    const sign = tried.reads ? rows.making.catalog.signs[0] : undefined;
    const open: Instrument = { id: 'sky', label: 'Sky', gloss: '', relevant: true, open: true,
      said: sign ? `${moon}, and ${sign.name.replace(/^The /, 'the ')} rising.` : `${moon}.`,
      ...tried.phase === undefined ? {} : { phase: tried.phase },
      ...sign ? { emblem: sign.id, name: sign.name.replace(/^the /i, '') } : {} };
    return <div className="lookbook-instrument" data-instrument="night" data-set={tried.id}>
      <div className="scene-surface sky-up lookbook-stage"><SkyOpen.View instruments={[open]} /></div>
      <div className="lookbook-head"><SkySense.View instruments={[open]} open /></div>
      <Instruments.Readout said={[['moon\'s age', tried.phase], ['sign read', sign?.id]]} />
    </div>;
  }
}
