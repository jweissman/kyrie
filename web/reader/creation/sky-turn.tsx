import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import type { Catalog } from '../../../src/creation/protocol';
import type { PageHints } from '../../../src/creation/opening-pages';
import { SkyDrift } from './sky-drift';

type Sign = Catalog['signs'][number];
type Sky = PageHints['sky'];

// The whole sky turned by the hand, as an instrument is (the owner, 28 November, OR-1976: "it seems like it will be an
// important way we start thinking about instruments and selection/exploration mechanisms"): a drag round the ring turns
// it under the hand, the wheel (or a trackpad's swipe) turns it a sign at a time, and let go it settles with a sign
// overhead, which is read as a row come to is (its sentence said, its entry opened). It opens with the sign the engine
// says stands overhead (PageHints.sky: the one chosen, else the one the life was drawn under). Nothing is taken by
// turning: a sign is taken as its row is, by a hold (OR-1975). Where the signs stand is the engine's; the turn is the
// hand's, and goes no further than the page.
export class SkyTurn {
  // How far a drag goes, in degrees round the ring, before it is a turn and not a press.
  static readonly slop = 3;
  // ring: the ring's centre in the sky's units (Observatory.cx, cy).
  // follow: the sign the rows are on, which the ring turns to (a phone's window on it), the nearest way round.
  static use({ whole, at, signs, read, ring, follow }: { whole: boolean; at: Sky; signs: Sign[];
    read: (id: string) => void; ring: [number, number]; follow?: string }) {
    const place = (s: Sign, k: number) => at?.signs.find(x => x.id === s.id)?.at ?? k * 360 / Math.max(1, signs.length);
    const over = Math.max(0, signs.findIndex(s => s.id === at?.zenith));
    const [turn, set] = useState(() => (signs[over] ? -place(signs[over], over) : 0));
    const [dragging, drag] = useState(false), held = useRef<{ last: number; went: number; c: [number, number] }>(undefined);
    const now = useRef(turn), frame = useRef(0);
    now.current = turn;
    useEffect(() => () => cancelAnimationFrame(frame.current), []);
    // Drifted to a turn, frame by frame, as the sky drifts between its signs (SkyDrift, OR-2511: a turn had settled in
    // under half a second, eased out); at once for one who asks for less motion, which the observatory cross-fades.
    const ease = (to: number) => {
      cancelAnimationFrame(frame.current);
      const from = now.current, t0 = performance.now();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { set(to); return; }
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / SkyDrift.ms);
        now.current = from + (to - from) * SkyDrift.at(k);
        set(now.current);
        if (k < 1) { frame.current = requestAnimationFrame(step); }
      };
      frame.current = requestAnimationFrame(step);
    };
    // The sign nearest overhead at a turn, and the turn that stands it exactly there.
    const nearest = (t: number) => {
      const norm = (a: number) => ((a % 360) + 540) % 360 - 180;
      const k = signs.map((s, i) => Math.abs(norm(place(s, i) + t))).reduce((b, d, i, all) => (d < all[b]! ? i : b), 0);
      return { sign: signs[k]!, turn: t - norm(place(signs[k]!, k) + t) };
    };
    const rest = (t: number) => { const n = nearest(t); ease(n.turn); read(n.sign.id); };
    useEffect(() => {
      const k = signs.findIndex(s => s.id === follow);
      if (k < 0 || held.current) { return; }
      const d = ((-place(signs[k]!, k) - now.current) % 360 + 540) % 360 - 180;
      if (Math.abs(d) > .5) { ease(now.current + d); }
    }, [follow]);
    if (!whole) { return { turn: 0, dragging: false, handlers: {} }; }
    const handlers = {
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        if (e.button !== 0) { return; }
        const c = SkyTurn.centre(e.currentTarget, ring);
        if (c) { held.current = { last: SkyTurn.angle(e, c), went: 0, c }; }
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const h = held.current;
        if (!h) { return; }
        const a = SkyTurn.angle(e, h.c), d = ((a - h.last + 540) % 360) - 180;
        h.last = a; h.went += Math.abs(d);
        if (h.went < SkyTurn.slop) { return; }
        if (!dragging) { drag(true); e.currentTarget.setPointerCapture?.(e.pointerId); cancelAnimationFrame(frame.current); }
        // Kept at once, not at the next drawing: moves come faster than frames.
        now.current += d;
        set(now.current);
      },
      onPointerUp: () => {
        const went = held.current?.went ?? 0;
        held.current = undefined; drag(false);
        if (went >= SkyTurn.slop) { rest(now.current); }
      },
      onPointerCancel: () => { held.current = undefined; drag(false); },
      // A sign a notch, the way the wheel goes.
      onWheel: (e: WheelEvent<HTMLElement>) => {
        if (Math.abs(e.deltaY) + Math.abs(e.deltaX) < 4) { return; }
        const by = 360 / Math.max(1, signs.length), dir = (e.deltaY || e.deltaX) > 0 ? 1 : -1;
        rest(nearest(now.current).turn - dir * by);
      },
    };
    return { turn, dragging, handlers };
  }
  // The ring's centre on the screen, from the sky's own units, through the drawing's transform.
  static centre(el: HTMLElement, ring: [number, number]): [number, number] | undefined {
    const svg = el.querySelector('svg'), ctm = svg?.getScreenCTM();
    if (!svg || !ctm) { return undefined; }
    const p = new DOMPoint(ring[0], ring[1]).matrixTransform(ctm);
    return [p.x, p.y];
  }
  static angle(e: { clientX: number; clientY: number }, c: [number, number]): number {
    return Math.atan2(e.clientY - c[1], e.clientX - c[0]) * 180 / Math.PI;
  }
}
