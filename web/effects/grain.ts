import type { GlCard } from './gl-card';

// Two numbers of its own for each place of a grid, which comes round again after 64.
export const pick = `vec2 pick(vec2 i) {
  i = mod(i, 64.0); vec3 q = fract(vec3(i.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
`;

// The noise by which everything that moves wavers, as a picture of the whole of its grid (OR-14214): a half, and a
// quarter as much more or less as it is there. To work it out at each point of every picture took a card a third of a
// second and more to make ready, for each program that had it, and the page stood for as long.
export class Grain {
  // So many points each way, sixteen to a place of the grid.
  private static readonly wide = 1024;
  private static readonly noise = `precision highp float;
${pick}float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(pick(i) - 0.5, f), b = dot(pick(i + vec2(1, 0)) - 0.5, f - vec2(1, 0));
  float c = dot(pick(i + vec2(0, 1)) - 0.5, f - vec2(0, 1)), d = dot(pick(i + 1.0) - 0.5, f - 1.0);
  return 2.2 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
void main() { gl_FragColor = vec4(0.5 + 0.25 * noise(gl_FragCoord.xy / ${Grain.wide}.0 * 64.0), 0.0, 0.0, 1.0); }`;
  // Made by the card itself, once; finer than eight bits wherever it can be drawn so. Whatever was being drawn goes on.
  static of(card: GlCard): WebGLTexture {
    const { gl } = card, { wide } = Grain, made = gl.createTexture()!, frame = gl.createFramebuffer()!;
    const was = { frame: gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null,
      view: gl.getParameter(gl.VIEWPORT) as Int32Array, on: [gl.BLEND, gl.DEPTH_TEST].filter(k => gl.isEnabled(k)) };
    gl.bindTexture(gl.TEXTURE_2D, made);
    const fine = gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float');
    gl.texStorage2D(gl.TEXTURE_2D, 1, fine ? gl.R16F : gl.R8, wide, wide);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made, 0);
    gl.viewport(0, 0, wide, wide);
    for (const k of was.on) { gl.disable(k); }
    card.use(Grain.noise, {});
    // One face that is larger than all of it.
    card.draw([[-1, -1], [3, -1], [-1, 3]].flatMap(at => [...at, ...Array<number>(18).fill(0)]));
    for (const k of was.on) { gl.enable(k); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, was.frame);
    gl.viewport(...[...was.view] as [number, number, number, number]);
    gl.deleteFramebuffer(frame);
    gl.bindTexture(gl.TEXTURE_2D, made);
    // No smaller ones are made of it: a small flame would have no ragged edge by them.
    card.read(gl.LINEAR, gl.REPEAT, gl.REPEAT);
    return made;
  }
}
