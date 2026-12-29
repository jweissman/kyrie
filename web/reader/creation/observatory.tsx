import { useEffect, useReducer, useRef, type CSSProperties, type MouseEvent } from 'react';
import type { Catalog } from '../../../src/creation/protocol';
import type { PageHints } from '../../../src/creation/opening-pages';
import type { Press } from '../../../src/presentation/press';
import { HeldPress } from '../held-press';
import { SkyCanvas } from './sky-canvas';
import { SkyTexture } from './sky-texture';
import { SkyTurn } from './sky-turn';
import { SkyDrift } from './sky-drift';
import { SkySparks } from './sky-sparks';
import { SkyStand } from './sky-stand';
import { SkyLens } from './sky-lens';

type Sign = Catalog['signs'][number];
type Sky = PageHints['sky'];

// The sky you were born under, as an observatory sees it (the owner, 14 and 15 November, TO-04: a starfield whose
// constellations answer focus). Imbar's twelve signs stand round one great ring of the sky, a month apart, each drawn
// from its own stars and lines (data/imbar/sky.json); the ring drifts, over a second and a half, to bring the sign the hand
// or the keys are on to the top of the dome, where it is lit and the rest are dim. The rows beside it answer at once;
// the sky follows them, never the other way. It decides nothing: which signs there are and what choosing one settles
// are the engine's (CreationFlow), and a sign chosen in the sky is chosen by the same row's act.
// focus: the sign considered; chosen: the one taken; flare: the one just committed, lit for a moment.
export class Observatory {
  // The ring's centre and radius in the sky's units (1600 by 1000), and the size of a constellation's field.
  static readonly cx = 470;
  static readonly cy = 2050;
  static readonly r = 1640;
  static readonly field = 440;
  // What of the sky is in view: all of it on a wide screen, the constellation at the left beside the rows; on a tall
  // one, a wider field set by the screen's foot, the constellation drawn whole and smaller, low, under the rows and
  // above the foot (M22's review: on a phone the lit sign had been off the left of the screen, a single line of it
  // showing; OR-17: a figure filling its field had then reached up into the rows).
  static view(): { box: string; align: string } {
    const tall = typeof innerWidth === 'number' && innerHeight > innerWidth * 1.2;
    return tall ? { box: `${Observatory.cx - 594} -1204 1188 2200`, align: 'xMidYMax slice' }
      : { box: '0 0 1600 1000', align: 'xMidYMid slice' };
  }
  // A window on the top of the ring, the signs nearest overhead large in it and the rest turned below its edges, as
  // a phone sets the instrument under the question (OR-1976).
  static window(): { box: string; align: string } {
    const { cx, cy, r, field } = Observatory;
    return { box: `${cx - 1250} ${cy - r - field * .7} 2500 1100`, align: 'xMidYMin slice' };
  }
  // The whole ring in view, at the left of the page beside the rows, below the question.
  static wheel(): { box: string; align: string } {
    const { cx, cy, r, field } = Observatory, m = field * .75, size = 2 * (r + m);
    return { box: `${cx - r - m} ${cy - r - m - size * .14} ${size * 2.1} ${size * 1.14}`, align: 'xMinYMid meet' };
  }
  // How far the far field slides as the ring turns a degree (a sign is thirty: over a third of what is in sight).
  static readonly pan = 18;
  // whole: the twelve at once round the ring, each where the engine says it stands (PageHints.sky), the one considered
  // lit (the owner, 17 November, FM-02: all twelve signs at once, the zodiac and its rows in step; a fixed set's
  // instrument). Turned by the hand (a drag round the ring, the wheel), as a sky is looked across before a sign is taken
  // (OR-1976): the sign that comes overhead is read, as a row come to is (SkyTurn).
  // zoom: whole, the sign whose row the hand or the keys are on, drawn up large where the wheel stands (OR-78).
  // onOut: a touch on the open sky while a sign is drawn up lets the wheel go (OR-89).
  // onRead, onChoose and press: a sign pressed is read, and held is taken, as its row is (OR-1975); onTurn: the sign
  // the hand's turn brings overhead (read, not drawn up: the wheel stays in the hand).
  // inset: on a phone, the instrument set in the page under the question, a window on the top of the turning ring, which
  // turns to the sign the rows are on as the hand turns it to another (Observatory.window).
  // onArrived: the sky come to the sign drawn up (SkyLens), told to the page's attention (src/presentation/attention),
  // which alone says what is attended; attention: its phase, marked on the instrument (data-attention) for a reader of
  // the page and its specs.
  static View({ signs, focus, chosen, flare, onFocus, onRead, onTurn, onChoose, press, whole, zoom, onOut, at, inset,
    onArrived, attention }: {
    signs: Sign[]; focus?: string; chosen?: string; flare?: string; onFocus: (id: string) => void;
    onRead?: (id: string) => void; onTurn?: (id: string) => void; inset?: boolean;
    onChoose: (id: string) => void; press?: Press; whole?: boolean; zoom?: string; onOut?: () => void; at?: Sky;
    onArrived?: (id: string) => void; attention?: string }) {
    const turned = useRef(0), i = Math.max(0, signs.findIndex(s => s.id === focus)), svg = useRef<SVGSVGElement>(null);
    const lensed = useRef<SVGGElement>(null);
    Observatory.useResized();
    const place = (s: Sign, k: number) => Observatory.place(at, s, k, signs.length);
    const hand = SkyTurn.use({ whole: !!whole, at, signs, read: onTurn ?? onFocus, ring: [Observatory.cx, Observatory.cy],
      ...inset && focus ? { follow: focus } : {} });
    // The nearest way round to the sign: the ring never spins the long way past eleven months. Whole, it stands where
    // the hand has turned it, each sign placed so (the hand's turn eased by SkyTurn, never by the ring's long glide).
    const want = whole ? 0 : -place(signs[i]!, i), now = turned.current;
    turned.current = whole ? 0 : now + ((((want - now) % 360) + 540) % 360) - 180;
    const { cx, cy } = Observatory;
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const view = inset ? Observatory.window() : whole ? Observatory.wheel() : Observatory.view();
    const asked = whole && zoom ? signs.findIndex(s => s.id === zoom) : -1;
    // What is in view drifts to what is asked (SkyLens, OR-2511, OR-7181); for less motion it goes out and comes back
    // changed (SkyDrift.useShown), unless the hand is turning it.
    const asks = { near: asked, turn: hand.turn, turned: turned.current };
    const [shown, dipping] = SkyDrift.useShown(asks, `${asked}:${Math.round(hand.turn * 10)}:${Math.round(turned.current)}`,
      still && !hand.dragging);
    // On a wide page the sky is the page's own, turned with the ring; a phone's window has one of its own, on its ground.
    const stood = { pan: shown.turned * Observatory.pan, follow: shown.turn * Observatory.pan };
    SkyStand.use(inset || still ? undefined : stood);
    const near = shown.near, drawn = near >= 0 ? signs[near] : undefined;
    const aim = drawn && svg.current ? SkyLens.aim(svg.current, Observatory.centred(drawn, place(drawn, near) + shown.turn),
      Observatory.field, 2 * Observatory.r * .66) : undefined;
    SkyLens.use(lensed, drawn && aim ? { id: drawn.id, camera: aim.camera, at: aim.at } : undefined, still,
      id => onArrived?.(id));
    // The sign the sky rests on, made of the embers' sparks where the page has them (SkySparks, DR-533).
    // Not in the phone's window, whose ground covers them.
    SkySparks.use(svg, inset ? undefined
      : [focus, whole, near, Math.round(hand.turn), Math.round(turned.current), view.box].join(' '));
    return (
      <div className={`observatory${whole ? ' whole' : ''}${inset ? ' inset' : ''}${near >= 0 ? ' zoomed' : ''}${hand.dragging ? ' turning' : ''}${dipping ? ' dipping' : ''}`}
        aria-hidden="true" data-zoom={drawn?.id ?? ''} data-turn={Math.round(shown.turn)}
        {...attention ? { 'data-attention': attention } : {}}
        {...aim ? { 'data-anchor': `${Math.round(aim.anchor.x)} ${Math.round(aim.anchor.y)} ${Math.round(aim.anchor.size)}` } : {}}
        onClick={near >= 0 && onOut ? Observatory.open.bind(null, onOut) : undefined} {...hand.handlers}>
        {inset && <SkyCanvas.View {...stood} still={still} />}
        <svg ref={svg} viewBox={view.box} preserveAspectRatio={view.align} focusable="false">
          <g className="obs-lens" ref={lensed}>
          <g className="obs-turned" style={{ '--turn': `${shown.turned}deg` } as CSSProperties}>
          <g className="obs-ring" style={{ transformOrigin: `${cx}px ${cy}px` }}>
            <circle className="obs-arc" cx={cx} cy={cy} r={Observatory.r} />
            {signs.map((s, k) => <Observatory.Figure key={s.id} sign={s} angle={place(s, k) + (whole ? shown.turn : 0)}
              lit={s.id === focus} chosen={s.id === chosen} flare={s.id === flare} onFocus={onFocus}
              onRead={onRead ?? onFocus} onChoose={onChoose} press={press} upright={whole} />)}
          </g>
          </g>
          </g>
        </svg>
      </div>
    );
  }
  // Drawn again when the window changes size, so that a sign drawn up is measured where it now goes (SkyLens.aim): the
  // drift goes on from where it stands to there, and what is attended is not touched.
  static useResized() {
    const [, again] = useReducer((n: number) => n + 1, 0);
    useEffect(() => {
      window.addEventListener('resize', again);
      return () => window.removeEventListener('resize', again);
    }, []);
  }
  // A sign's middle on the ring at an angle, in the sky's units: its field's, round which its stars are drawn.
  static middle(angle: number): [number, number] {
    const { cx, cy, r } = Observatory, a = angle * Math.PI / 180;
    return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  }
  // Where a sign drawn up is centred (the owner's play, 5 December: "the sky had issues centering the constellations"):
  // the middle of what is drawn of it, its stars and its name beneath them, not its field's middle, which a figure low
  // or to one side in its field had left off the view's middle. Upright, as the whole wheel stands its signs.
  static centred(sign: Sign, angle: number): [number, number] {
    const [mx, my] = Observatory.middle(angle), f = Observatory.field, xs = sign.stars.map(s => s[0] ?? .5);
    const ys = sign.stars.map(s => s[1] ?? .5), top = (Math.min(...ys) - .5) * f;
    const foot = Math.max((Math.max(...ys) - .5) * f, Observatory.foot(sign) * f + Observatory.named);
    return [mx + ((Math.min(...xs) + Math.max(...xs)) / 2 - .5) * f, my + (top + foot) / 2];
  }
  // How far below its lowest star a sign's name reaches when drawn up (its baseline 46 under it, and its descent).
  static readonly named = 54;
  // Where a sign stands round the ring, in degrees from overhead: the engine's (PageHints.sky), else a month apart.
  static place(at: Sky, sign: Sign, k: number, n: number): number {
    return at?.signs.find(s => s.id === sign.id)?.at ?? k * 360 / Math.max(1, n);
  }
  // A touch on the sky that is not on a sign.
  private static open(out: () => void, e: MouseEvent) {
    if (!(e.target instanceof Element && e.target.closest('.obs-sign'))) { out(); }
  }
  // One constellation at its place on the ring, upright at the top of it, as a star atlas draws one (OR-17): the figure
  // it is named for engraved faintly about its stars, the lines that join them, then its stars by magnitude and colour.
  // upright: stood upright where it stands on the ring (the whole wheel), not turned with it. Pressed, it is read;
  // held, taken, a ring filling about it while it is held.
  static Figure({ sign, angle, lit, chosen, flare, onFocus, onRead, onChoose, press, upright }: { sign: Sign;
    angle: number; lit: boolean; chosen: boolean; flare: boolean; onFocus: (id: string) => void;
    onRead: (id: string) => void; onChoose: (id: string) => void; press?: Press; upright?: boolean }) {
    const { cx, cy, r, field } = Observatory, star = (k: number) => sign.stars[k] ?? [0, 0, 1];
    const p = (k: number) => [(star(k)[0]! - .5) * field, (star(k)[1]! - .5) * field] as const;
    const cls = ['obs-sign', lit ? 'lit' : '', chosen ? 'chosen' : '', flare ? 'flare' : ''].filter(Boolean).join(' ');
    const pressed = HeldPress.use(press, { choice: sign.id, read: () => onRead(sign.id),
      take: () => onChoose(sign.id) });
    return (
      <g className={cls} data-sign={sign.id}
        transform={`rotate(${angle} ${cx} ${cy}) translate(${cx} ${cy - r})${upright ? ` rotate(${-angle})` : ''}`}
        onMouseEnter={() => onFocus(sign.id)} {...pressed}>
        <circle className="obs-hit" r={field * .62} />
        <circle className="obs-hold" r={field * .5} pathLength={1} />
        {sign.figure && <path className="obs-figure" d={sign.figure}
          transform={`translate(${-field / 2} ${-field / 2}) scale(${field / 100})`} />}
        {sign.lines.map(([a, b], i) => <Observatory.Link key={i} from={p(a!)} to={p(b!)}
          gap={[Observatory.radius(star(a!)[2]), Observatory.radius(star(b!)[2])]} />)}
        {sign.stars.map((s, i) => <Observatory.Star key={i} at={p(i)} magnitude={s[2]} tint={s[3]} />)}
        <text className="obs-name" y={Observatory.foot(sign) * field + 46} textAnchor="middle">
          {sign.name.replace(/^the /i, '')}</text>
      </g>
    );
  }
  // A star drawn as a star (the owner, 28 December: "they're just orange circles, they could look much more like
  // stars"; DR-534): a white-hot point, and about it, by its magnitude, crisp fine points of its own colour, pale (a
  // star to the eye is nearly white, its colour a cast): none for the faintest, four for the brighter, and the
  // shorter four between them for a sign's brightest. Its size said by its points, never by a larger disc. Still no
  // halo, no gradient, no blur and no twinkle (OR-2510, OR-2516): a crisp mark, as the figure's lines are.
  static Star({ at, magnitude = 1, tint = 3 }: { at: readonly [number, number]; magnitude?: number; tint?: number }) {
    const m = Math.min(4, Math.max(1, magnitude)), r = Observatory.radius(m), t = Math.min(6, Math.max(0, tint));
    const points = Observatory.points[m]!, ink = Observatory.cast(t, Observatory.pale);
    return (
      <g className={`obs-star b${m}`} transform={`translate(${at[0]} ${at[1]})`} style={{ color: `rgb(${ink.join(',')})` }}>
        <g className="obs-core">
          {points > 0 && <path className="obs-glint" d={Observatory.glint(points, r * .46)} />}
          {m === 4 && <path className="obs-glint" d={Observatory.glint(points * .45, r * .4)} transform="rotate(45)" />}
          <circle r={r} />
          <circle className="obs-heart" r={r * .74} fill={`rgb(${Observatory.cast(t, Observatory.hot).join(',')})`} />
        </g>
      </g>
    );
  }
  // A star's point by its magnitude (1 faint to 4, a sign's brightest), and how far its fine points reach: plainly
  // different, so that a figure reads by its bright stars and the faint ones fill it out.
  static radius(magnitude = 1): number { return [0, 1.3, 1.6, 2.1, 2.7][Math.min(4, Math.max(1, magnitude))]!; }
  static readonly points: readonly number[] = [0, 0, 6.5, 10.5, 16];
  // How far a star's colour is taken toward white: its points, and its heart.
  static readonly pale = 0.5;
  static readonly hot = 0.94;
  // One of the sky's colours taken so far toward white.
  static cast(tint: number, by: number): number[] {
    return SkyTexture.stars[tint]!.map(c => Math.round(c + (255 - c) * by));
  }
  // Four fine points about the middle, straight-sided from each tip in to the waist: so far out, so narrow there.
  static glint(out: number, waist: number): string {
    const l = out, w = waist;
    return `M0 ${-l}L${w} ${-w}L${l} 0L${w} ${w}L0 ${l}L${-w} ${w}L${-l} 0L${-w} ${-w}Z`;
  }
  // A line of a figure, from star to star but never into them: it stops a little short of each, as a drawn constellation
  // does, so that the stars stand clear of the figure they make.
  static Link({ from, to, gap }: { from: readonly [number, number]; to: readonly [number, number];
    gap: readonly [number, number] }) {
    const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy) || 1, a = gap[0] + 4, b = gap[1] + 4;
    return <line pathLength="1" x1={from[0] + dx / len * a} y1={from[1] + dy / len * a} x2={to[0] - dx / len * b} y2={to[1] - dy / len * b} />;
  }
  // How far below the field's middle its lowest star stands, as a fraction of the field (its name goes beneath).
  static foot(sign: Sign): number { return Math.max(...sign.stars.map(x => x[1] ?? .5)) - .5; }
}
