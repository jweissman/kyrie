import { CityStuffs } from './city-stuffs';

// What is told of every corner (CityMesh), and where it goes on the page: as the hall's floor lies and its figures
// stand (crowd-words), a square of the floor is a square of the page, and a square of height is 1.15 of them up it.
// Depth goes by the row of the floor a thing stands over, as the hall's does. flips: -1 as it is seen turned over in
// water at a level.
const corner = `#version 300 es
precision highp float;
layout(location=0) in vec3 place; layout(location=1) in vec2 on; layout(location=2) in vec2 size;
layout(location=3) in vec4 way; layout(location=4) in vec4 kind; layout(location=5) in uint thing;
uniform vec4 lens; uniform vec2 canvas, rows, flips;
vec4 put(vec3 p, float lies) {
  float z = flips.y + (p.z - flips.y) * flips.x;
  vec2 page = (vec2(p.x, p.y - 1.15 * z) - lens.xy) * lens.z / canvas * 2. - 1.;
  return vec4(page.x, -page.y, .8 - 1.6 * (p.y + .06 * z + lies - rows.x) / rows.y, 1);
}`;
export const surfaced = `${corner}
out vec3 at, faces; out vec2 uv; flat out vec2 whole; flat out ivec4 made; flat out uint which;
void main() {
  at = place; uv = on; whole = size; faces = way.xyz; made = ivec4(kind * 255. + .5); which = thing;
  gl_Position = put(place, way.w * 1.27);
}`;
// The same with nothing but where it is: seen from the sun, or from right above for how high the city stands.
export const cast = `#version 300 es
precision highp float;
layout(location=0) in vec3 place;
uniform mat4 to;
out float high;
void main() { high = place.z; gl_Position = to * vec4(place, 1); }`;
export const cast_ = `#version 300 es
precision highp float;
in float high; out vec4 shown;
void main() { shown = vec4(high, 0, 0, 1); }`;

export const chance = `
uint mixed(uvec2 q) { uint n = q.x * 1597334677u ^ q.y * 3812015801u; n ^= n >> 15; n *= 2246822519u; n ^= n >> 13;
  n *= 3266489917u; return n ^ n >> 16; }
float hash(vec2 p) { return float(mixed(uvec2(ivec2(p) + 1048576))) * 2.3283064e-10; }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}`;
// How a place is lit: the sun, unless something stands between; the sky, by how much of it is seen from there; and the
// lamps about it.
export const light = `
uniform highp sampler2DShadow shades; uniform highp sampler2D heights, glows;
uniform mat4 sunward; uniform vec4 about, hazes; uniform vec3 sun, sunlight, skylight, haze; uniform vec4 how;
float sunned(vec3 p, vec3 n) {
  vec3 s = (sunward * vec4(p + n * how.y, 1)).xyz * .5 + .5;
  if (any(lessThan(s.xy, vec2(0))) || any(greaterThan(s.xy, vec2(1)))) { return 1.; }
  float sum = 0., r = how.z;
  for (int i = 0; i < 9; i++) { sum += texture(shades, vec3(s.xy + vec2(i % 3 - 1, i / 3 - 1) * r, s.z)); }
  return sum / 9.;
}
float opened(vec3 p, vec3 n) {
  float shut = 0.;
  for (int k = 0; k < 4; k++) {
    float r = 1.1 * pow(2.5, float(k)), lod = log2(r * about.z), sum = 0.;
    vec2 mid = p.xy + n.xy * r;
    for (int i = 0; i < 4; i++) {
      vec2 q = mid + vec2(i < 2 ? -r : r, i % 2 == 0 ? -r : r) * .7;
      sum += clamp((textureLod(heights, (q - about.xy) * about.w, lod).r - p.z) / (r * 1.5), 0., 1.);
    }
    shut += sum * .25 * (k == 0 ? .3 : k == 3 ? .2 : .27);
  }
  return 1. - .93 * min(1., shut);
}
vec3 lamplit(vec3 p, vec3 n) {
  vec4 g = texture(glows, (p.xy + n.xy * .7 - about.xy) * about.w);
  return g.rgb * how.x * exp(-max(0., p.z - g.a / max(1e-4, g.r + g.g + g.b)) * .5);
}
vec3 hazed(vec3 c, vec3 p) {
  float far = max(0., hazes.x - p.y), low = exp(-max(0., p.z) * hazes.z);
  float past = max(max(-p.x, p.x - hazes.w), -p.y);
  return mix(mix(c, haze, (1. - exp(-far * hazes.y)) * (.25 + .75 * low)), haze, smoothstep(-160., 240., past));
}`;

const n = (name: Parameters<typeof CityStuffs.of>[0]): string => `${CityStuffs.of(name)}`;
// What each stuff looks like, near and far: what is too small to be seen from so far up goes over into its own middle
// colour, and nothing of it shimmers as the city is come nearer to. px: how many squares a point of the canvas is.
const stuffs = `
vec3 tint(float r, float g, float b) { return pow(vec3(r, g, b) / 255., vec3(2.2)); }
float seen(float px, float size) { return 1. - smoothstep(size * .3, size * .8, px); }
float line(float d, float half_, float px) { return clamp((half_ - abs(d)) / px + .5, 0., 1.) * min(1., 2. * half_ / px); }
// Stones in courses, each so large: how much of a joint there is, a number of the stone's own, and where up it this is.
vec3 coursed(vec2 p, vec2 each, float joint, float px) {
  float row = floor(p.y / each.y); vec2 q = vec2(p.x / each.x + .5 * mod(row, 2.) + .3 * hash(vec2(row, 3)), p.y / each.y), f = fract(q);
  vec2 d = min(f, 1. - f) * each; float there = seen(px, each.y);
  return vec3(max(line(d.x, joint, px), line(d.y, joint, px)) * there, mix(.5, hash(vec2(floor(q.x), row)), there), f.y);
}
struct Made { vec3 ink; vec3 way; float shine, gives; };
Made stuff(int of, vec2 p, vec3 w, float own, float px) {
  Made m = Made(vec3(.3), w, 0., 0.);
  float broad = noise(p * .31 + own * 91.), mid = noise(p * 1.3 + own * 17.), fine = mix(.5, noise(p * 7.), seen(px, .16));
  vec3 along = abs(w.z) > .98 ? vec3(1, 0, 0) : normalize(vec3(-w.y, w.x, 0));
  if (of == ${n('ashlar')} || of == ${n('marble')}) {
    vec3 c = coursed(p, vec2(.95, .46), .012, px), far = coursed(p, vec2(3.8, 1.84), .03, px);
    m.ink = of == ${n('marble')} ? tint(206., 202., 192.) : mix(tint(158., 148., 130.), tint(134., 128., 120.), broad);
    m.ink *= .8 + .28 * c.y + .1 * (mid - .5) + .1 * (fine - .5); m.ink *= 1. - .5 * c.x;
    m.ink *= mix(1., .9 + .2 * far.y, .6);
  } else if (of == ${n('rubble')}) {
    vec3 c = coursed(p + .12 * vec2(mid, broad), vec2(.5, .33), .03, px);
    m.ink = tint(132., 122., 108.) * (.66 + .56 * c.y) * (1. - .45 * c.x) * (.86 + .28 * broad);
  } else if (of == ${n('brick')}) {
    vec3 c = coursed(p, vec2(.3, .1), .009, px);
    m.ink = mix(tint(126., 86., 70.), tint(104., 72., 62.), own) * (.72 + .44 * c.y) * (1. + .5 * c.x) * (.8 + .4 * broad);
  } else if (of == ${n('timber')} || of == ${n('plaster')}) {
    vec3 a = mix(tint(206., 188., 152.), tint(178., 148., 108.), fract(own * 7.)), b = mix(tint(184., 128., 96.), tint(158., 160., 148.), fract(own * 13.));
    m.ink = mix(a, b, step(.6, fract(own * 29.))) * (.84 + .2 * broad + .12 * (fine - .5)) * (1. - .22 * smoothstep(1.6, 0., p.y) * mid);
    if (of == ${n('timber')}) {
      float post = abs(fract(p.x / 1.15) - .5) * 1.15, rail = abs(fract(p.y / 2. + .02) - .5) * 2., bay = floor(p.x / 1.15 + .5);
      float lean = hash(vec2(bay, floor(p.y / 2.) + own * 255.)), slant = abs(fract(p.x / 1.15 + .5) - (lean > .5 ? fract(p.y / 2.) : 1. - fract(p.y / 2.))) * 1.15;
      float beam = max(line(.575 - post, .08, px), line(1. - rail, .1, px)); beam = max(beam, lean < .3 || lean > .7 ? line(slant, .06, px) * seen(px, .5) : 0.);
      m.ink = mix(m.ink, tint(66., 48., 36.) * (.8 + .4 * fine), beam * .92);
    }
  } else if (of == ${n('slate')}) {
    vec3 c = coursed(p, vec2(.3, .24), .008, px);
    vec3 a = mix(tint(82., 88., 99.), tint(97., 92., 90.), fract(own * 11.));
    m.ink = a * (.68 + .5 * c.y) * (.76 + .46 * broad) * (1. - .45 * c.x); m.ink *= mix(1., .62 + .5 * smoothstep(0., .5, c.z), seen(px, .24));
    m.ink = mix(m.ink, tint(92., 104., 66.), .3 * smoothstep(.62, .85, mid * .6 + broad * .4) * smoothstep(.1, -.6, w.y)); m.shine = .35 * c.y;
  } else if (of == ${n('tile')}) {
    vec3 c = coursed(p, vec2(.24, .32), .006, px); float roll = fract(p.x / .24) - .5;
    m.ink = mix(tint(146., 94., 70.), tint(112., 76., 64.), fract(own * 5.)) * (.66 + .52 * c.y) * (.72 + .5 * broad);
    m.ink *= mix(1., .58 + .56 * smoothstep(0., .45, c.z), seen(px, .32)); m.way = normalize(w + along * roll * 1.3 * seen(px, .24));
  } else if (of == ${n('thatch')}) {
    float straw = mix(.5, noise(p * vec2(16., 2.2)), seen(px, .1)), row = fract(p.y / .9);
    m.ink = mix(tint(146., 128., 96.), tint(116., 106., 88.), broad) * (.66 + .5 * straw) * mix(1., .74 + .3 * smoothstep(0., .2, row), seen(px, .5));
  } else if (of == ${n('lead')} || of == ${n('copper')}) {
    float roll = abs(fract(p.x / .7) - .5) * .7, seam = line(.35 - roll, .03, px);
    m.ink = (of == ${n('lead')} ? tint(92., 99., 108.) : mix(tint(86., 148., 128.), tint(112., 142., 116.), broad)) * (.76 + .4 * mid) * (1. - .35 * seam); m.shine = .8;
  } else if (of == ${n('cobble')}) {
    vec2 q = p / .27, i = floor(q + .5 * vec2(mod(floor(q.y), 2.), 0)), f = fract(q + .5 * vec2(mod(floor(q.y), 2.), 0)) - .5; float there = seen(px, .27);
    m.ink = mix(tint(116., 108., 98.), tint(98., 96., 96.), broad) * mix(.86, (.62 + .5 * hash(i)) * (1.15 - 1.5 * dot(f, f)), there) * (.82 + .3 * mid);
    m.way = normalize(w + vec3(f * .9 * there, 0)); m.shine = .2;
  } else if (of == ${n('earth')} || of == ${n('gravel')}) {
    m.ink = (of == ${n('earth')} ? tint(106., 94., 78.) : tint(150., 138., 116.)) * (.66 + .36 * broad + .24 * mid + .2 * fine);
  } else if (of == ${n('field')}) {
    // Each field is at its own work, and is ploughed its own way.
    float turn = own * 40., row = sin(dot(p, vec2(cos(turn), sin(turn))) * 2.6) * seen(px, 2.4), at_ = dot(p, vec2(cos(turn), sin(turn))) * .11;
    vec3 a = own < .3 ? tint(96., 104., 58.) : own < .55 ? tint(152., 132., 82.) : own < .75 ? tint(112., 94., 72.) : tint(122., 120., 70.);
    m.ink = a * (.74 + .22 * broad + .1 * mid + .1 * row + .16 * noise(vec2(at_ * 6., own * 9.)));
  } else if (of == ${n('grass')}) {
    m.ink = mix(tint(78., 88., 54.), tint(112., 108., 70.), broad * .7 + .3 * noise(p * .07)) * (.72 + .3 * mid + .24 * fine);
  } else if (of == ${n('boards')}) {
    float board = floor(p.x / .26);
    m.ink = tint(122., 90., 62.) * (.62 + .5 * mix(.5, hash(vec2(board, own * 99.)), seen(px, .26))) * (1. - .5 * line(fract(p.x / .26) * .26 - .13 + .13 * sign(fract(p.x / .26) - .5) * -1., .012, px)) * (.84 + .3 * fine);
  } else if (of == ${n('leaf')}) {
    float leaves = mix(.5, noise(p * 5. + own * 50.) * .6 + noise(p * 13.) * .4, seen(px, .3));
    m.ink = mix(tint(58., 76., 42.), mix(tint(88., 88., 44.), tint(128., 84., 42.), step(.78, fract(own * 3.))), fract(own * 7.) * .8) * (.3 + 1.3 * leaves);
    m.way = normalize(w + (vec3(hash(floor(p * 6.)), hash(floor(p * 6.) + 9.), .5) - .5) * 1.3 * seen(px, .25));
  } else if (of == ${n('bark')}) { m.ink = tint(84., 66., 50.) * (.7 + .5 * fine);
  } else if (of == ${n('lamp')}) { m.ink = vec3(1., .6, .24); m.gives = 1.;
  } else if (of == ${n('cloth')}) {
    vec3 dye = fract(own * 5.) < .4 ? tint(150., 46., 40.) : fract(own * 5.) < .7 ? tint(52., 78., 122.) : tint(170., 128., 48.);
    m.ink = mix(dye, tint(214., 204., 180.), smoothstep(-.1, .1, sin(p.x * 8.)) * seen(px, .6) + .5 * (1. - seen(px, .6)));
  }
  return m;
}
// The windows of a wall, told by their kind: each storey has a row of them, as many as there is room for. Gives how
// much of this point is glass, how much is the stone or wood about it, and which window it is.
vec4 windowed(vec2 p, vec2 whole, ivec2 kind, float px) {
  if (kind.x == 0 || whole.x < .9 || p.y < 0. || p.y > whole.y) { return vec4(0); }
  float storeys = float(max(1, kind.y)), tall = whole.y / storeys, row = floor(p.y / tall); vec2 half_; float apart;
  if (kind.x == 1) { half_ = vec2(.075, .5); apart = 4.2; }
  else if (kind.x == 2) { half_ = vec2(.27, .4); apart = 1.55; }
  else if (kind.x == 3) { half_ = vec2(.4, min(1.5, tall * .32)); apart = 2.1; }
  else { half_ = vec2(.95, tall * .33); apart = 3.4; }
  half_.y = min(half_.y, tall * .36);
  float many = max(1., floor(whole.x / apart)), each = whole.x / many, bay = floor(p.x / each);
  if (bay < 0. || bay >= many) { return vec4(0); }
  vec2 q = vec2((fract(p.x / each) - .5) * each, p.y - (row + .54) * tall);
  // A point at the top of the great ones, and of the tall.
  float top = half_.y, wide = half_.x;
  if (kind.x > 2) { float up = clamp((q.y - top * .35) / (top * .65), 0., 1.); wide *= sqrt(max(0., 1. - up * up * .96)); }
  float in_ = clamp((wide - abs(q.x)) / px + .5, 0., 1.) * clamp((top - abs(q.y)) / px + .5, 0., 1.) * min(1., 2. * wide / px);
  float rim = kind.x == 1 ? .1 : .13;
  float out_ = clamp((wide + rim - abs(q.x)) / px + .5, 0., 1.) * clamp((top + rim - abs(q.y)) / px + .5, 0., 1.) * min(1., 2. * (wide + rim) / px);
  float bars = 0.;
  if (kind.x > 1) {
    float between = kind.x == 4 ? .48 : .28, x = abs(fract(q.x / between + .5) - .5) * between;
    bars = line(x - (kind.x == 2 ? .0 : 0.), kind.x == 4 ? .05 : .022, px);
    bars = max(bars, line(abs(fract(q.y / (between * 1.5)) - .5) * between * 1.5, .022, px)) * seen(px, .2);
  }
  float glass = in_ * (1. - bars * .8);
  return vec4(glass, max(0., out_ - glass), hash(vec2(bay + 37. * row, row * 7. + 1.)), q.y / max(.1, top));
}`;
export const shown = `#version 300 es
precision highp float; precision highp int;
in vec3 at, faces; in vec2 uv; flat in vec2 whole; flat in ivec4 made; flat in uint which;
uniform vec4 lens; uniform vec2 flips; uniform vec4 picked;
layout(location=0) out vec4 colour;
${chance}${light}${stuffs}
void main() {
  if (flips.x < 0. && at.z < flips.y + .02) { discard; }
  float px = max(1. / lens.z, .7 * max(length(dFdx(uv)), length(dFdy(uv)))), own = float(made.w) / 255.; vec3 n = normalize(faces);
  if (made.x == ${n('leaf')} && seen(px, .4) > 0. && noise(uv * 4.) + .5 * noise(uv * 11.) < .95 * (1. - dot(n, vec3(0, .7546, .6562)) * 2.6) * seen(px, .4)) { discard; }
  bool house = whole.y > 0. && abs(n.z) < .5;
  Made m = stuff(made.x, uv, n, own, px);
  vec3 gives = m.ink * m.gives * 7. * how.x;
  float glass = 0.;
  if (made.y == 5) {
    float half_ = whole.x * .5, x = uv.x - half_, up = clamp((uv.y - 1.25) / .75, 0., 1.), w = half_ * sqrt(max(0., 1. - up * up));
    float in_ = clamp((w - .1 - abs(x)) / px + .5, 0., 1.);
    if (abs(x) > w) { discard; }
    m.ink = mix(tint(140., 130., 114.), m.ink * .7, in_);
  } else if (house) {
    vec4 w = windowed(uv, whole, made.yz, px); float there = fract(w.z + own * 3.7);
    // The stone about a window, and under it a shadow that says it is set in.
    vec3 frame = made.x == ${n('timber')} || made.x == ${n('plaster')} ? tint(84., 64., 48.) : tint(176., 166., 146.);
    m.ink = mix(m.ink, frame, w.y * .85); glass = w.x;
    float lit = step(there, how.w) * (.45 + .75 * fract(there * 31.));
    m.ink = mix(m.ink, vec3(.012, .016, .024), glass);
    gives += glass * lit * how.x * mix(vec3(1., .4, .1), vec3(1., .56, .2), fract(there * 57.)) * (made.y > 2 ? .95 : 1.35) * (1. - .35 * w.w);
    m.shine = mix(m.shine, 1.4, glass);
    // What the rain leaves: darker at the foot and under the eaves.
    m.ink *= 1. - .22 * smoothstep(1.4, 0., uv.y) - .2 * smoothstep(1.1, 0., whole.y - uv.y) * step(uv.y, whole.y);
  } else if (made.y == 1 && made.z == 1 && whole.x > 0. && n.z > .5) {
    // A stair: each step a light edge and a dark fall under it.
    float s = fract(uv.x / .42); m.ink *= mix(1., mix(.5, 1.25, smoothstep(.0, .35, s)), seen(px, .42));
  }
  float open = opened(at, n), toward = max(0., dot(m.way, sun)), lit = toward > 0. && dot(n, sun) > -.05 ? toward * sunned(at, n) : 0.;
  if (made.x == ${n('leaf')}) { lit = (toward * .75 + .25) * sunned(at, sun); }
  vec3 eye = vec3(0, .7546, .6562), half_ = normalize(sun + eye);
  vec3 up = mix(skylight * .42, skylight, .5 + .5 * m.way.z) + sunlight * .045 * (1. - .5 * m.way.z);
  vec3 c = m.ink * (sunlight * lit + up * open * open + lamplit(at, n)) + gives;
  c += m.shine * (sunlight * lit * .5 * pow(max(0., dot(m.way, half_)), 40.) + skylight * .1 * open);
  if (picked.x > 0. && uint(picked.x) == which) { c += vec3(.5, .36, .12) * .6; }
  colour = vec4(hazed(c, at), 1);
}`;

// Still, slow water: what stands beyond it turned over in it, broken by its going; its own dark below; and the sun.
export const water = `#version 300 es
precision highp float; precision highp int;
in vec3 at, faces; in vec2 uv; flat in vec2 whole; flat in ivec4 made; flat in uint which;
uniform sampler2D turned; uniform vec2 canvas; uniform vec4 lens; uniform float seconds; uniform vec3 above;
layout(location=0) out vec4 colour;
${chance}${light}
float waves(vec2 p) {
  float t = seconds;
  return noise(p * vec2(.5, 1.1) + t * vec2(.16, .07)) + .6 * noise(p * vec2(1.3, 2.9) + t * vec2(-.21, .17)) + .3 * noise(p * vec2(3.1, 7.3) + t * vec2(.37, -.29));
}
void main() {
  float px = 1. / lens.z, fine = 1. - smoothstep(.1, .8, px); vec2 p = at.xy;
  float e = .08 + px; vec2 by = vec2(waves(p + vec2(e, 0)) - waves(p - vec2(e, 0)), waves(p + vec2(0, e)) - waves(p - vec2(0, e))) / (2. * e);
  vec3 n = normalize(vec3(-by * .1 * (.35 + .65 * fine), 1));
  vec2 s = gl_FragCoord.xy / canvas + vec2(by.x * .1, by.y * .32) * lens.z / canvas;
  float open = opened(at, vec3(0, 0, 1)), lit = sunned(at, vec3(0, 0, 1));
  vec3 mirrored = texture(turned, s).rgb; float there = texture(turned, s).a;
  vec3 sky = mix(above * .6, skylight * .8, .5);
  vec3 deep = vec3(.01, .026, .03) * (skylight * 2.2 * open + sunlight * .5 * lit) + lamplit(at, vec3(0)) * .05;
  float fresnel = .17 + .5 * pow(1. - max(0., dot(n, vec3(0, .7546, .6562))), 2.);
  vec3 c = deep + mix(sky * open, mirrored, there) * fresnel * 1.35;
  vec3 half_ = normalize(sun + vec3(0, .7546, .6562));
  c += sunlight * lit * pow(max(0., dot(normalize(vec3(-by * .42, 1)), half_)), 90.) * 1.1 * fine * smoothstep(.5, 2., sunlight.r);
  colour = vec4(hazed(c, at), 1);
}`;
