// What a hand on the page does: one finger, or the mouse, turns; two, or the wheel, bring nearer.
export class BeastHand {
  private readonly down = new Map<number, readonly [number, number]>();
  constructor(canvas: HTMLElement, private readonly to: { turns(by: number): void; nears(by: number): void }) {
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); this.down.set(e.pointerId,
      [e.clientX, e.clientY]); });
    canvas.addEventListener('pointermove', this.moved.bind(this));
    for (const end of ['pointerup', 'pointercancel']) { canvas.addEventListener(end, e => {
      this.down.delete((e as PointerEvent).pointerId); }); }
    canvas.addEventListener('wheel', e => { e.preventDefault(); to.nears(Math.exp(-e.deltaY / 700)); },
      { passive: false });
  }
  private apart(): number {
    const [a, b] = [...this.down.values()];
    return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
  }
  private moved(e: PointerEvent): void {
    const from = this.down.get(e.pointerId);
    if (!from) { return; }
    const was = this.apart();
    this.down.set(e.pointerId, [e.clientX, e.clientY]);
    if (was) { this.to.nears(this.apart() / was); } else { this.to.turns((e.clientX - from[0]) / 90); }
  }
}
