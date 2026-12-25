import type { BoardLabels } from './board-labels';
import { BoardPresses } from './board-presses';

// The board's hand, apart from its drawing: what is tapped, touched and pointed at on it, and nothing of what is drawn
// for it. under: the known hex under a pointer; idAt: what stands on a hex; point: what the pointer is over now, a
// place by its name or sign, or a hex.
export interface Handed {
  el: HTMLElement; labels: BoardLabels; signal: AbortSignal;
  under(e: PointerEvent): number | undefined;
  idAt(cell?: number): string | undefined;
  point(cell?: number, id?: string): void;
  choose: (id: string) => void;
}
export class BoardHand {
  private readonly presses = new BoardPresses();
  constructor(private readonly on: Handed) {
    const { el, labels, signal } = on, names = labels.layer, presses = this.presses;
    el.addEventListener('pointerdown', e => presses.down(e), { signal });
    el.addEventListener('pointerup', e => this.tapped(e), { signal });
    el.addEventListener('pointercancel', e => presses.cancel(e), { signal });
    el.addEventListener('pointermove', e => {
      presses.move(e);
      if (e.pointerType === 'mouse' && !e.buttons) { on.point(on.under(e)); }
    }, { signal });
    // The mouse gone off the land: onto a place's name, that place pointed at; anywhere else, nothing.
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { this.over(e.relatedTarget); } },
      { signal });
    names.addEventListener('pointerdown', e => this.handOn(e), { signal });
    names.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') { this.over(e.target); } }, { signal });
    names.addEventListener('pointerout', e => {
      if (e.pointerType === 'mouse' && e.relatedTarget !== el) { this.over(e.relatedTarget); }
    }, { signal });
  }
  private over(target: EventTarget | null): void {
    const l = this.on.labels.of(target);
    this.on.point(l?.cell, l?.id);
  }
  // A tap: on a name or a sign, that place; on the land, the place on the hex (its town before anything else there),
  // or the hex.
  private tapped(e: PointerEvent): void {
    const tap = this.presses.up(e);
    if (!tap) { return; }
    const id = tap.id ?? this.on.idAt(this.on.under(e));
    if (id) { this.on.choose(id); }
  }
  // A touch begun on a name or a sign, handed on to the land, so that it moves the land as a touch anywhere else
  // would; taken up where it was put down, it chooses that place.
  private handOn(e: PointerEvent): void {
    const l = this.on.labels.of(e.target), el = this.on.el;
    if (e.pointerType !== 'touch' || !l) { return; }
    this.presses.down(e, l.id); el.dispatchEvent(new PointerEvent('pointerdown', e));
    if (!el.hasPointerCapture(e.pointerId)) { el.setPointerCapture(e.pointerId); }
  }
}
