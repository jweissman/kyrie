import { wells } from '../effects/well-shader';
import { grain, inPlace, seeing, sunLit } from './solid-shader';

// What hangs in the air of a garden and what falls through it: mist, on a few wide sheets that lie along the sun's
// way, so that whatever light comes down through the crown is seen on them as shafts; and falling water, on sheets
// that hang. middle, aside, over: where a sheet is and how it goes; look: which it is, how thick, how fast, and a
// number of its own.
export const airCorners = `#version 300 es
precision highp float; layout(location=0) in vec3 middle; layout(location=1) in vec3 aside; layout(location=2) in vec3 over;
layout(location=3) in vec4 look; out vec3 at; out vec2 q; flat out vec4 told; uniform vec4 rows, when, well;
${seeing}${wells}
void main() {
  q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; told = look; at = middle + aside * q.x + over * q.y; gl_Position = put(at);
  // Water that whoever plays is behind is laid over them, when all that stands there has been drawn (when.y).
  bool before = look.x > .5 && look.x < 1.5 && middle.y > rows.z + .2 && middle.z > flip.z && middle.z < flip.z + 3.;
  vec2 page2 = (gl_Position.xy * .5 + .5) * page.zw; bool gone = look.x > 1.5 && left(well, vec3(middle.z - flip.z - .6, middle.y - rows.z, 0.), page2) < .6;
  if (gone || before != when.y > .5) { gl_Position = vec4(2., 2., 2., 1.); }
}`;
export const airInks = `#version 300 es
precision highp float; precision highp int; in vec3 at; in vec2 q; flat in vec4 told; out vec4 colour; uniform vec4 flip;
${grain}${inPlace}${sunLit}
vec4 misted() {
  float far = gone(at.xy), k = gust(at.xy); vec3 p = vec3(at.xy - windy * far * .55, at.z - when.x * .07);
  float thick = noise(p * vec3(.42, .42, .6) + told.w) * .62 + noise(p * vec3(1.1, 1.1, 1.5) - told.w) * .3 + noise(p * 2.7) * .12;
  float a = smoothstep(.4 + .1 * k, .74, thick) * smoothstep(1., .25, length(q)) * told.y * smoothstep(-.1, .5, at.z);
  // In the air the light is softer than on the ground.
  float light = 0.; for (int i = 0; i < 5; i++) { light += dappled(at + vec3(.1, .34, 0.) * float(i - 2)) * .2; }
  vec3 c = skyInk * .34 + lampInk * lamp.w * (.035 + .5 * light * light);
  return vec4(c * a, a * .7);
}
// It starts as one sheet, parted by a stone at the lip; it breaks where the rock under it stands out, goes wide and
// narrow, and is torn the more the faster it goes.
vec4 pouring() {
  float down = .5 - .5 * q.y, seed = told.w, run = pow(down, .72) * 5. - when.x * told.z;
  float aside = (noise(vec3(down * 2.6, seed, 1.)) - .5) * .7 * down, x = q.x * 1.5 - aside + .1 * gust(at.xy) * down * down;
  float broad = .84 + .62 * (noise(vec3(down * 3.4, seed, 5.)) - .5) + .3 * down * down;
  float way = .3 + .9 * (noise(vec3(down * 2.1, seed, 7.)) - .5) * down;
  float gap = .15 * smoothstep(.5, .12, down) + .26 * smoothstep(.5, .68, noise(vec3(down * 3.1, seed, 11.))) * smoothstep(.15, .4, down);
  float wide = noise(vec3(x * 4. + seed, run * .55, told.z)), fine = noise(vec3(x * 16. + seed, run * 1.3, 3.)), lump = noise(vec3(x * 1.7, run * 1.5, seed + 4.));
  float body = smoothstep(broad, broad - .2 - .25 * fine, abs(x)) * smoothstep(gap * .5, gap + .1 * step(.02, gap) + .001, abs(x - way));
  float s = wide * .5 + fine * .42 + lump * .2;
  float a = smoothstep(.32 + .1 * down + .2 * down * down, .72, s) * body;
  float ledge = smoothstep(.07, 0., abs(down - .42 - .06 * sin(x * 4. + seed))) + smoothstep(.06, 0., abs(down - .7 - .05 * sin(x * 5. + seed * 2.)));
  a = max(a, ledge * body * smoothstep(.35, .6, noise(vec3(x * 6., when.x * 2.2, seed))) * .8) * told.y * smoothstep(0., .03, down);
  float light = dappled(at + vec3(0., .3, 0.));
  vec3 c = vec3(.6, .74, .82) * (skyInk * .75 + lampInk * lamp.w * (.16 + .6 * light) * (.5 + .7 * s + .25 * ledge));
  return vec4(c * a, a);
}
// About a stone that stands in a stream: a white edge where the water comes to it, and two lines going away below.
vec4 waked() {
  float t = when.x, up = q.y + .25, d = length(vec2(q.x * 1.5, up * 1.5)), ring = smoothstep(.2, .02, abs(d - .62 - .04 * sin(t * 2.3 + told.w))) * smoothstep(-.3, .5, up);
  float tail = smoothstep(.16, .02, abs(abs(q.x) - .42 - .14 * up)) * smoothstep(.15, -.1, up) * smoothstep(-.75, -.2, up);
  float a = (ring + tail) * smoothstep(.34, .62, noise(vec3(q.x * 5., q.y * 3. + t * 1.9, told.w))) * .7;
  vec3 c = vec3(.6, .74, .82) * (skyInk * .6 + lampInk * lamp.w * (.1 + .5 * dappled(at))); return vec4(c * a, a);
}
void main() {
  vec4 c = told.x > 1.5 ? waked() : told.x > .5 ? pouring() : misted(); float f = faded(at); colour = vec4(c.rgb * f, c.a * f);
  // Made from light into ink, as the rest of it was.
  if (when.y > .5) { colour = vec4(pow(1. - exp(-c.rgb / max(c.a, .01) * 2.3), vec3(1. / 2.2)) * colour.a, colour.a) * .86; }
}`;
