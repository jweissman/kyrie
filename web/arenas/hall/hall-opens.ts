// A hall is not seen till the card is done with its first pictures, over which it may stand for a good part of a second
// (OR-14437): it is drawn in the dark until so many frames have gone by with no halt, or for as long as it may wait.
export class HallOpens {
  private static readonly quick = 50;
  private static readonly quiet = 6;
  private static readonly most = 4000;
  private many = 0;
  private gone = 0;
  private opened = false;
  // Whether it has not been drawn yet.
  get fresh(): boolean { return !this.gone; }
  constructor(private readonly box: HTMLElement) { box.style.opacity = '0'; }
  // One more frame, so long after the last: whether it is open by now. through: whether the card was done with those
  // before it. still: with nothing that moves.
  on(ms: number, through: boolean, still: boolean): boolean {
    if (this.opened) { return true; }
    this.gone += ms;
    this.many = ms >= HallOpens.quick ? 0 : this.many + (through ? 1 : 0);
    if (this.many < HallOpens.quiet && this.gone < HallOpens.most) { return false; }
    this.box.style.opacity = '';
    if (!still) { this.box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease-out' }); }
    return this.opened = true;
  }
}
