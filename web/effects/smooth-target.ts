import type { GlCard, Target } from './gl-card';

interface Held { frame: WebGLFramebuffer; held: readonly WebGLRenderbuffer[]; wide: number; tall: number }

// What is drawn of faces, and not of pictures, has edges that are seen in steps. So it is drawn here first at four
// points to one, in depth, and then laid smooth on a picture that is drawn from.
export class SmoothTarget {
  private now?: Held;
  constructor(private readonly card: GlCard) {}
  // drawn: draws whatever is to be seen on so much of the picture, from its first row, which is wiped clear before.
  onto({ frame: to }: Target, [wide, tall]: readonly [number, number], drawn: () => void): void {
    const { card, card: { gl } } = this, { frame } = this.room(wide, tall);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, wide, tall);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 0); gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    drawn();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, frame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
    gl.blitFramebuffer(0, 0, wide, tall, 0, 0, wide, tall, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, card.canvas.width, card.canvas.height);
    gl.enable(gl.BLEND);
    card.back();
  }
  // As much as was ever wanted, so that it is seldom made.
  private room(wide: number, tall: number): Held {
    const { card: { gl }, now } = this;
    if (now && now.wide >= wide && now.tall >= tall) { return now; }
    for (const h of now?.held ?? []) { gl.deleteRenderbuffer(h); }
    if (now) { gl.deleteFramebuffer(now.frame); }
    const size = { wide: Math.max(wide, now?.wide ?? 0), tall: Math.max(tall, now?.tall ?? 0) };
    const many = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number), frame = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    const ways = [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]] as const;
    const held = ways.map(([of, at]) => {
      const one = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, one);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, of, size.wide, size.tall);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, one);
      return one;
    });
    return this.now = { frame, held, ...size };
  }
}
