import { useEffect, type RefObject } from 'react';

// A card's slight turn toward the hand (OR-8188; the owner, 10 December: "slight 3-d motion design"): while a pointer
// is over a card its face leans a few degrees toward it, and eases back when the pointer leaves; on a device that
// says how it is held (a phone's tilt), the face leans with it as the device turns from where it was first held. Only
// the face's own layer turns (its transform: --card-rx and --card-ry, foundations.css): the card's box keeps its place,
// so no row and no word moves, and nothing changes colour. None of it where the reader asks for less motion.
export class CardTilt {
  // The most a card leans, in degrees, either way; and how far a device turns for the whole of it.
  static readonly most = 7;
  static readonly turn = 22.5;
  private first: [number, number] | undefined;
  constructor(private readonly el: HTMLElement) {}
  static still(): boolean {
    return typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  static clamp(v: number): number { return Math.max(-1, Math.min(1, v)); }
  set(x: number, y: number): void {
    this.el.style.setProperty('--card-ry', `${(CardTilt.clamp(x) * CardTilt.most).toFixed(2)}deg`);
    this.el.style.setProperty('--card-rx', `${(-CardTilt.clamp(y) * CardTilt.most).toFixed(2)}deg`);
  }
  // Back to rest, eased by the stylesheet's transition.
  readonly rest = (): void => {
    this.el.style.removeProperty('--card-rx');
    this.el.style.removeProperty('--card-ry');
  };
  // The pointer's place over the card, from -1 to 1 each way about its middle (a finger's is no hover: none).
  readonly toward = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') { return; }
    const r = this.el.getBoundingClientRect();
    if (!r.width || !r.height) { return; }
    this.set(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2);
  };
  // The device's tilt from where it was first held.
  readonly held = (e: DeviceOrientationEvent): void => {
    if (e.beta === null || e.gamma === null) { return; }
    this.first ??= [e.beta, e.gamma];
    this.set((e.gamma - this.first[1]) / CardTilt.turn, (e.beta - this.first[0]) / CardTilt.turn);
  };
  on(): () => void {
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    this.el.addEventListener('pointermove', this.toward);
    this.el.addEventListener('pointerleave', this.rest);
    if (coarse) { window.addEventListener('deviceorientation', this.held); }
    return this.off;
  }
  readonly off = (): void => {
    this.el.removeEventListener('pointermove', this.toward);
    this.el.removeEventListener('pointerleave', this.rest);
    window.removeEventListener('deviceorientation', this.held);
  };
  static use(ref: RefObject<HTMLElement | null>): void {
    useEffect(() => {
      const el = ref.current;
      return el && !CardTilt.still() ? new CardTilt(el).on() : undefined;
    }, [ref]);
  }
}
