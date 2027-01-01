import { wells } from '../effects/well-shader';
import { grain, lights, seeing } from './solid-shader';

// Deep water under a quay, by the solids seen turned over in it, at half the canvas's size (glass): it leans by low
// ripples, longer than they are deep, which push what is seen in it aside and draw the lamp out in it, long and broken.
// rows: as the solids have it, and last the row that the water begins at.
export const waterCorners = `#version 300 es
precision highp float; layout(location=0) in vec3 place; out vec3 at; ${seeing}
void main() { at = place; gl_Position = put(place); }`;
export const water = `#version 300 es
precision highp float; precision highp int; in vec3 at; out vec4 colour;
uniform sampler2D glass; uniform vec4 page, eye, rows;
${grain}${lights}
float high(vec2 p) {
  float t = when.x;
  return noise(vec3(p.x * .55 + t * .1, p.y * 1.5, t * .22)) * .9
    + noise(vec3(p.x * 1.5 - t * .16, p.y * 3.9, t * .4 + 7.)) * .42 + noise(vec3(p.x * 4., p.y * 9., t * .7)) * .13;
}
void main() {
  float h = high(at.xy); vec2 lean = vec2(high(at.xy + vec2(.05, 0)) - h, high(at.xy + vec2(0, .05)) - h) * 20.;
  vec3 N = normalize(vec3(-lean * vec2(.05, .075), 1.)), r = vec3(0); float sum = 0.;
  for (int i = -3; i <= 3; i++) {
    float s = float(i), w = exp(-s * s * .16);
    vec2 to = (gl_FragCoord.xy + vec2(-N.x * 2.2, -N.y * 5. + s * .09) * eye.z) / page.zw;
    r += min(texture(glass, to).rgb, 3.) * w; sum += w;
  }
  float off = at.y - rows.w, air = texture(open, (at + vec3(0, 0, .2) - lo.xyz) / span.xyz).a;
  vec3 deep = mix(vec3(.006, .0105, .012), vec3(.0035, .006, .0095), smoothstep(0., 5., off)) * (.8 + .4 * h);
  vec3 L = lamp.xyz - at; float far = length(L); vec3 H = normalize(L / far + V);
  vec2 tilt = H.xy / H.z - N.xy / N.z; float glint = exp(-tilt.x * tilt.x * 220. - tilt.y * tilt.y * 13.);
  vec3 c = deep * (.5 + air) + r / sum * (.3 + 1.6 * clamp(-N.y * 2. + .12, 0., .5))
    + skyInk * .035 * air * smoothstep(-.2, .5, h - .6 + 3. * N.y) + lampInk * glint * lamp.w / (4. + far * far) * 1.3;
  c *= mix(.35, 1., smoothstep(-.1, 1.1, off + .5 * (h - .7)));
  float lap = exp(-pow((off + .05 - .22 * h) / .05, 2.))
    * smoothstep(.45, .75, noise(vec3(at.x * 1.3, when.x * .3, 2.)));
  c += lap * .05 * skyInk;
  colour = vec4(mix(none, c, faded(at) * smoothstep(18.5, 13., at.y)), .9);
}`;
// All of it laid on the canvas: with the lamp's glow in the air about it, and made from light into ink. halo: where
// the lamp is on the canvas, from its foot up, how far its glow goes, and how strong that is.
export const whole = `#version 300 es
out vec2 on; void main() {
  on = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(on * 2. - 1., 0, 1);
}`;
export const laid = `#version 300 es
precision highp float; in vec2 on; out vec4 colour; uniform sampler2D shown; uniform vec4 halo, well, crisp; ${wells}
void main() {
  vec4 all = texture(shown, on); float low = left(well, vec3(.5, 9., 0.), gl_FragCoord.xy), high = left(well, vec3(9., 9., 0.), gl_FragCoord.xy);
  // What is half open was asked point by point, and is made one again here.
  if (low > .01 && high < .99) {
    vec2 one = 1. / vec2(textureSize(shown, 0)); vec3 sum = vec3(0.);
    for (int i = 0; i < 9; i++) { sum += textureLod(shown, on + one * (vec2(i % 3, i / 3) - 1.), 0.).rgb; }
    all.rgb = mix(all.rgb, sum / 9., smoothstep(0., .1, min(low, 1. - high)));
  }
  float d = length(gl_FragCoord.xy - halo.xy) / halo.z;
  vec3 c = all.rgb + vec3(1., .5, .18) * halo.w * (.5 * exp(-d * d * 9.) + .06 * exp(-d * 2.6));
  c = pow(1. - exp(-c * 2.3), vec3(1. / 2.2));
  // By day, each point a little further from those about it than it was: an edge is seen as one.
  if (crisp.x > 0.) {
    vec2 one = 1. / vec2(textureSize(shown, 0)); vec3 near = vec3(0.);
    for (int i = 0; i < 4; i++) { near += min(textureLod(shown, on + one * (i < 2 ? vec2(float(i * 2 - 1), 0.) : vec2(0., float(i * 2 - 5))), 0.).rgb, 4.); }
    near = pow(1. - exp(-near * .25 * 2.3), vec3(1. / 2.2)); c += clamp((c - near) * crisp.x, -.12, .12);
  }
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
  colour = vec4(c, 1); gl_FragDepth = (all.a > .86 ? .95 : all.a) * .5 + .5;
}`;
