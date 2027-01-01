// What one part of a picture took of the page's thread and of the card in one frame, in milliseconds.
interface Took { thread: number; card: number }
interface Asked { query: WebGLQuery; part: string }
type Timer = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number };

// What each part of a picture takes, for whoever asks (OR-14214): of the page's own thread as the part is told, and of
// the card when the card has come to say so, some frames later. A card times one thing at a time, so that a part is
// over where the next begins. Where nobody asks, it is a name passed and nothing more.
export class HallClock {
  // How many frames it is known for, and whether it is asked at all.
  private static readonly long = 120;
  private on = false;
  private timer: Timer | null = null;
  private readonly spare: WebGLQuery[] = [];
  private waiting: Asked[][] = [];
  private asked: Asked[] = [];
  private now?: string;
  private since = 0;
  private thread = new Map<string, number>();
  private readonly took = new Map<string, { thread: number[]; card: number[] }>();
  constructor(private readonly gl: WebGL2RenderingContext) {}
  // Asked from now on, with nothing known yet; or not asked any more.
  turned(on: boolean): void {
    this.on = on;
    this.took.clear();
    this.timer ??= this.gl.getExtension('EXT_disjoint_timer_query_webgl2') as Timer | null;
  }
  // A part begins, and whatever was before it is over.
  at(part: string): void {
    if (!this.on || this.now === part) { return; }
    this.ends();
    [this.now, this.since] = [part, performance.now()];
    if (!this.timer) { return; }
    const query = this.spare.pop() ?? this.gl.createQuery();
    this.gl.beginQuery(this.timer.TIME_ELAPSED_EXT, query);
    this.asked.push({ query, part });
  }
  private ends(): void {
    if (this.now === undefined) { return; }
    this.thread.set(this.now, (this.thread.get(this.now) ?? 0) + performance.now() - this.since);
    if (this.timer) { this.gl.endQuery(this.timer.TIME_ELAPSED_EXT); }
    this.now = undefined;
  }
  // The frame is told, and what the card has said of those before it is taken in.
  done(): void {
    if (!this.on) { return; }
    this.ends();
    for (const [part, n] of this.thread) { this.keep(part, 'thread', n); }
    this.thread.clear();
    if (this.asked.length) { this.waiting.push(this.asked); this.asked = []; }
    while (this.waiting[0] && this.said(this.waiting[0].at(-1)!)) { this.heard(this.waiting.shift()!); }
  }
  private said({ query }: Asked): boolean {
    return !!this.gl.getQueryParameter(query, this.gl.QUERY_RESULT_AVAILABLE);
  }
  // A frame in which the card was given to something else tells nothing.
  private heard(all: readonly Asked[]): void {
    const { gl, timer } = this, lost = !!gl.getParameter(timer!.GPU_DISJOINT_EXT), card = new Map<string, number>();
    for (const { query, part } of all) {
      card.set(part, (card.get(part) ?? 0) + Number(gl.getQueryParameter(query, gl.QUERY_RESULT)) / 1e6);
      this.spare.push(query);
    }
    if (!lost) { for (const [part, n] of card) { this.keep(part, 'card', n); } }
  }
  private keep(part: string, of: keyof Took, n: number): void {
    const took = this.took.get(part) ?? { thread: [], card: [] };
    this.took.set(part, took);
    took[of].push(n);
    if (took[of].length > HallClock.long) { took[of].shift(); }
  }
  // Each part with the middle and the 95th in a hundred of what it took of each, in the order they are drawn.
  get told(): { part: string; thread: readonly [number, number]; card?: readonly [number, number] }[] {
    return [...this.took].map(([part, { thread, card }]) => ({ part, thread: HallClock.middle(thread),
      ...card.length && { card: HallClock.middle(card) } }));
  }
  static middle(all: readonly number[]): readonly [number, number] {
    const by = [...all].sort((a, b) => a - b);
    return [by[by.length >> 1] ?? 0, by[Math.floor(by.length * 0.95)] ?? 0];
  }
}
