import { wells } from '../effects/well-shader';
import { grain, inPlace, seeing } from './solid-shader';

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
  if (looks.w > .5 ? when.y > .5 : gone || before != when.y > .5) { gl_Position = vec4(2., 2., 2., 1.); }
}`;
export const airInks = (light: string): string => `#version 300 es
precision highp float; precision highp int; in vec3 at; in vec2 q; flat in vec4 told; out vec4 colour; uniform vec4 flip;
${grain}${inPlace}${light}
vec4 misted() {
  float far = gone(at.xy), k = gust(at.xy); vec3 p = vec3(at.xy - windy * far * .55, at.z - when.x * .07);
  float thick = noise(p * vec3(.42, .42, .6) + told.w) * .62 + noise(p * vec3(1.1, 1.1, 1.5) - told.w) * .3 + noise(p * 2.7) * .12;
  float a = smoothstep(.46 + .1 * k, .78, thick) * smoothstep(1., .25, length(q)) * told.y * smoothstep(-.1, .5, at.z);
  // In the air the light is softer than on the ground.
  float light = 0.; for (int i = 0; i < 5; i++) { light += dappled(at + vec3(.1, .34, 0.) * float(i - 2)) * .2; }
  vec3 c = skyInk * .34 + lampInk * lamp.w * (.035 + .5 * light * light);
  return vec4(c * a, a * .7);
}
// It goes over the lip as clear as glass, with the rock seen through it; then it comes apart in strings, each with its
// own pace, which part round what stands out of the rock and go white there; and before the foot it is drops.
vec4 pouring() {
  float down = .5 - .5 * q.y, seed = told.w, t = when.x, quick = pow(down, .62);
  float aside = (noise(vec3(down * 2.1, seed, 1.)) - .5) * .6 * down, x = q.x * 1.5 - aside + .16 * gust(at.xy) * down * down;
  // What stands out of the rock: each parts it from there on, less the further down.
  float parted = 1., spray = 0.;
  for (int i = 0; i < 4; i++) {
    float n = float(i), top = .1 + .21 * n + .08 * (noise(vec3(n * 3.7, seed, 2.)) - .5), mid = 1.5 * (noise(vec3(n * 5.3, seed, 9.)) - .5), to = down - top;
    float half_ = .17 * smoothstep(-.02, .05, to) * smoothstep(.55, .1, to) * (.6 + .4 * n * .5), off = abs(x - mid);
    parted *= smoothstep(half_ * .55, half_ + .05, off + step(half_, .001));
    spray = max(spray, smoothstep(.035, .0, abs(to + .012 - .1 * (off - .1))) * smoothstep(.34, .1, off));
  }
  float broad = .62 + .34 * quick + .3 * (noise(vec3(down * 4.1, seed, 5.)) - .5), body = smoothstep(broad, broad - .34, abs(x)) * parted;
  float bend = x + .12 * (noise(vec3(x * 2.2, quick * 3. - t * .5, seed)) - .5);
  float cords = noise(vec3(bend * 8. + seed, quick * 2.1 - t * told.z * .55, told.z)), threads = noise(vec3(bend * 27. + seed, quick * 4.2 - t * told.z * 1.15, 3.));
  float lumps = noise(vec3(bend * 3.1, quick * 7. - t * told.z * 1.7, seed + 4.)), torn = smoothstep(.45, 1., down);
  float s = cords * .5 + threads * .34 + lumps * .26;
  float strings = smoothstep(.46 + .1 * torn, .7, s) * (.5 + .5 * smoothstep(.3, .65, threads));
  float glass = .3 * smoothstep(.34, .02, down) * smoothstep(.0, .02, down);
  // Drops, each in a little room of its own that falls.
  vec2 g = vec2(bend * 17., quick * 15. - t * told.z * 3.4), cell = floor(g); float odd = fract(sin(dot(cell, vec2(12.99, 78.23)) + seed) * 43758.5);
  float drop = smoothstep(.3, .08, length((g - cell - .5) * vec2(1., .45))) * step(.72, odd) * smoothstep(.4, .9, down) * smoothstep(1.25, .8, abs(x));
  float a = max(max(strings * body * mix(.78, .5, torn), glass * body), max(spray * .5 * smoothstep(.35, .6, threads) * smoothstep(broad + .1, broad - .2, abs(x)), drop * .7));
  a *= told.y * smoothstep(1., .9, down + .12 * (cords - .5));
  float light = dappled(at + vec3(0., .3, 0.)), white = smoothstep(.02, .3, down) * (.35 + .8 * s) + .5 * spray + .4 * drop;
  vec3 c = mix(vec3(.16, .25, .27), vec3(.66, .78, .84), clamp(white, 0., 1.)) * (skyInk * .8 + lampInk * lamp.w * (.1 + .32 * light));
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
