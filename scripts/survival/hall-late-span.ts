/// <reference lib="dom" />
type Timer = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number };

// How long the card is at a whole frame, as one span, with none of its parts timed: a card that is asked of each part
// by itself finishes each before the next, and the parts come to more than the whole.
export class HallLateSpan {
  private readonly timer: Timer | null;
  private waiting: WebGLQuery[] = [];
  private took: number[] = [];
  private on = false;
  constructor(private readonly gl: WebGL2RenderingContext) {
    this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2') as Timer | null;
  }
  // What it has been since it was last asked, in milliseconds; on: whether it goes on.
  says(on: boolean): number[] { const { took } = this; [this.took, this.on] = [[], on]; return took; }
  paints<T>(does: () => T): T {
    const { gl, timer, on } = this;
    if (!on || !timer) { return does(); }
    const query = gl.createQuery();
    gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
    try { return does(); } finally {
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      this.waiting.push(query);
      this.hears();
    }
  }
  private hears(): void {
    const { gl, timer, waiting } = this;
    while (waiting[0] && gl.getQueryParameter(waiting[0], gl.QUERY_RESULT_AVAILABLE)) {
      const query = waiting.shift()!, lost = !!gl.getParameter(timer!.GPU_DISJOINT_EXT);
      if (!lost) { this.took.push(Number(gl.getQueryParameter(query, gl.QUERY_RESULT)) / 1e6); }
      gl.deleteQuery(query);
    }
  }
}
