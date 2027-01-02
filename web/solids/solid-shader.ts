import { Breeze } from './breeze';
import { Dapple } from './dapple';
import { gardenPool } from './garden-pool';
import { wells } from '../effects/well-shader';
import { DaysShader } from './days-shader';
import { Kinds } from './solid-kinds';

// Solids as the card draws them, by the eye that all storeys are seen with (ArenaEye), each place by how near it is.
// eye: where their first square is on the canvas, its points to a square, and how far off the eye is, in points. page:
// the middle of the view, and the canvas's size. flip: how high the water lies, whether all is seen turned over in it,
// and how high whoever plays stands, by which the eye is.
// head, looks: of whoever sees the place from their own eyes (OwnEyes).
export const owned = `
#ifndef OWNED
#define OWNED
uniform vec4 head, looks;
vec3 toward() { return vec3(cos(looks.x) * cos(looks.y), sin(looks.x) * cos(looks.y), sin(looks.y)); }
vec3 rightward() { return vec3(-sin(looks.x), cos(looks.x), 0.); }
vec3 upward() { return vec3(-cos(looks.x) * sin(looks.y), -sin(looks.x) * sin(looks.y), cos(looks.y)); }
#endif
`;
export const seeing = `${owned}uniform vec4 eye, page, flip;
vec4 put(vec3 p) {
  if (flip.y > .5) { p.z = 2. * flip.x - p.z; }
  if (looks.w > .5) {
    vec3 d = p - head.xyz; float z = dot(d, toward());
    return vec4(dot(d, rightward()) * looks.z * page.w / page.z, dot(d, upward()) * looks.z, (z * 260.1 - 52.) / 259.9, z);
  }
  float z = p.z - flip.z, k = eye.w / (eye.w - z * eye.z);
  vec2 to = (page.xy + (eye.xy + vec2(p.x, p.y - 1.15 * z) * eye.z - page.xy) * k) / page.zw * 2. - 1.;
  return vec4(to.x, -to.y, -(1.15 * p.y + p.z - 52.) / 84., 1.);
}`;
export const solidCorners = `#version 300 es
precision highp float;
layout(location=0) in vec3 place; layout(location=1) in vec3 way; layout(location=2) in vec3 on;
layout(location=3) in vec4 info;
invariant gl_Position;
out vec3 at, n, q; flat out int kind; flat out float own, shade, keeps, aloft; out float edge;
${seeing}
uniform vec4 moved;
void main() {
  // Of what is loose: where its middle is, and how far it is turned (SolidLoose).
  float c = cos(moved.w), s = sin(moved.w); mat3 turned = mat3(c, s, 0., -s, c, 0., 0., 0., 1.);
  at = turned * place + moved.xyz; n = turned * way; q = on; kind = int(info.x + .5);
  own = fract(info.y); keeps = mod(floor(info.y), 2.); aloft = floor(info.y / 2.); edge = info.z; shade = info.w;
  gl_Position = aloft > 1.5 && looks.w < .5 ? vec4(2., 2., 2., 1.) : put(at);
}`;
// The opening about whoever plays (ArenaWell). rows: where the arena's rows begin, how many there are, and the row of
// whoever plays, all from the solids' own first.
export const opened = `${owned}uniform vec4 well, rows, home, lid; ${wells}
// home: the house that they are in, by its two corners; lid: how high it is cut off for them, and how much of it is gone.
float lidded() { return 1. - lid.y * step(lid.x, at.z) * step(home.x, at.x) * step(home.y, at.y) * step(at.x, home.z) * step(at.y, home.w); }
float stays() { return looks.w > .5 ? 1. : lidded() * max(keeps * step(.02, flip.z),
  left(well, vec3(at.z - flip.z - .6, at.y - rows.z, 0.), gl_FragCoord.xy)); }
// How much there is of a net at a place on it: its cords, which are as thin as they are seen.
float corded(vec2 q) {
  vec2 p = q * vec2(11., 9.); p = vec2(p.x + p.y, p.x - p.y); vec2 d = abs(fract(p) - .5), f = fwidth(p);
  vec2 on = smoothstep(.5 - .045 - f, .5 - .045 + f * .3, d); return max(on.x, on.y);
}`;
// And of water that falls, which is in strings, each coming down by itself. q: about it, how high, and how far out; on
// a sheet of it, across and down.
const falls = `float falling(vec3 q) {
  float a = q.x * 41., run = q.z > 0. ? q.y : -q.y, s = sin(a * 1.7) * 1.3 + sin(a * 2.9 + 1.) + sin(a * .61 + 2.);
  return clamp(.52 + .2 * s + .3 * sin(run * 9. + when.x * 11. + 3. * sin(a * 2.3)), 0., 1.);
}`;
// Only how near they are, before anything is coloured, so that each point of the canvas is coloured once.
export const solidNear = `#version 300 es
precision highp float; precision highp int; in vec3 at, q; flat in int kind; flat in float keeps, aloft;
uniform vec4 flip, when; out vec4 colour; ${opened}${falls}
void main() {
  float s = stays() * (${Kinds.is('net')} ? corded(q.xy) : ${Kinds.is('fall')} ? falling(q) : 1.);
  if (aloft > .5 && looks.w < .5) { s *= smoothstep(4.4, 2.5, q.y); }
  // Each point of the page is asked a little otherwise, or what is half open would be seen in rings.
  float by = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
  colour = vec4(s + by * .25 * step(.004, s) * step(s, .996));
}`;

// The picture of noise, in three ways, that every stuff has its unevenness from.
export const grain = `uniform highp sampler3D grain;
float noise(vec3 p) { return texture(grain, p / 32.).r; }
float seen(float px, float size) { return 1. - smoothstep(size * .25, size * .7, px); }`;
// The light of a place. open: how open each box of air is to the sky, and from which side; back: what of the lamp's
// light comes back to it. dark: what the lamp sees first, every way. lo, span: the box of the place. lamp: where, and
// how bright; by day, which way the sun is. fallen: how much of it comes to a place, and from where (L).
const spread = `float turn = 6.283 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));`;
const lampLit = `void dayed() {} uniform highp samplerCubeShadow dark; uniform vec4 falls; float thrown(vec3 p, vec3 n) { return 0.; } float netted(vec2 p, vec2 go, float soft) { return 0.; } const vec4 crown = vec4(0.); float blown(vec2 p) { return 0.; } float gust(vec2 p) { return 0.; } float dappled(vec3 p) { return 1.; }
const vec3 lampInk = vec3(1., .5, .19), skyInk = vec3(.25, .33, .5), unlit = vec3(.0016, .0022, .004);
float shaded(vec3 p, vec3 n) {
  vec3 d = p + n * .035 - lamp.xyz; float far = length(d);
  vec3 w = d / far, a = normalize(cross(w, vec3(.31, .2, .93))), b = cross(w, a);
  float s = 0.; ${spread}
  for (int i = 0; i < 6; i++) {
    float t = turn + float(i) * 2.4, r = sqrt((float(i) + .5) / 6.) * (.012 + .016 * far);
    s += texture(dark, vec4(d + (a * cos(t) + b * sin(t)) * r, (far - .05) / 30.));
  }
  return s / 6.;
}
float fallen(vec3 p, vec3 n, out vec3 L) {
  L = lamp.xyz - p; float off = length(L); L /= off;
  return lamp.w / (.25 + off * off) * smoothstep(11., 2., off) * shaded(p, n);
}`;
// A low sun, and the whole sky; and the net of light that water throws (DR-705, scripts/light-net.ts), the darker of
// two readings of it, which go two ways and both with the stream. pools: the middle of each, how high it lies, and
// half its width: what stands by one, or over it, has a little of that.
const sunWords = `${Breeze.words}${Dapple.words}
const vec3 unlit = vec3(.0016, .0022, .004);
uniform vec4 falls, pools[3]; uniform sampler2D tile;
float netted(vec2 p, vec2 go, float soft) {
  float t = when.x; float a = texture(tile, p * .27 + t * (vec2(.0092, .0051) - go * .27), soft).r, b = texture(tile, p.yx * .185 + .37 + t * (vec2(-.0047, .0073) - go.yx * .17), soft).r;
  return min(a, b) * 1.25 + .2 * texture(tile, p * .11 + .61 - t * .0019, 1.6).r;
}
float thrown(vec3 p, vec3 n) {
  float much = 0.;
  for (int i = 0; i < 3; i++) {
    vec2 d = p.xy - pools[i].xy; float up = p.z - pools[i].z, out_ = length(d * vec2(1., 1.4)) - pools[i].w;
    much += step(0., up) * smoothstep(2.3, .1, up) * smoothstep(3.3, .2, out_) * (.35 + .65 * max(0., max(-n.z, -dot(n.xy, normalize(d)))));
  }
  return much < .01 ? 0. : much * netted(vec2(p.x + p.y * .3, p.z * 1.2 - p.y * .8), vec2(0.), 0.) * dappled(vec3(p.xy, p.z));
}
float fallen(vec3 p, vec3 n, out vec3 L) {
  L = lamp.xyz; if (dot(n, L) < -.1) { return 0.; }
  float through = dappled(p); return through > .02 ? lamp.w * through * shaded(p, n) : 0.;
}`;
export const sunLit = `uniform highp sampler2DShadow dark; uniform mat4 sun; uniform vec4 crown; void dayed() {}
const vec3 lampInk = vec3(1., .74, .46), skyInk = vec3(.52, .66, .95);
float shaded(vec3 p, vec3 n) {
  vec3 at = (sun * vec4(p + n * .07, 1.)).xyz * .5 + .5; float s = 0.; ${spread}
  for (int i = 0; i < 5; i++) {
    float t = turn + float(i) * 2.4, r = sqrt((float(i) + .5) / 5.) * .0011;
    s += texture(dark, vec3(at.xy + vec2(cos(t), sin(t)) * r, at.z - .0012));
  }
  return s / 5.;
}
${sunWords}`;
// The same where the day goes on along a place (SolidDays): each point has the sun and the sky of where it is.
export const daysLit = `${DaysShader.light}${sunWords}`;
// The sky, by which way one looks, as light: about a low sun (lamp) by day, and dark with no sun.
const heavens = `vec3 heaven(vec3 way) {
  float high = max(0., way.z), to = max(0., dot(way, normalize(lamp.xyz))), day = lamp.w < 6. ? 1. : 0.;
  vec3 c = mix(haze.w > 0. ? haze.rgb : vec3(.62, .55, .46), vec3(.13, .24, .46), pow(high, .42));
  c += vec3(1., .62, .3) * (.35 * pow(to, 6.) + 2.5 * pow(to, 700.));
  return mix(vec3(.004, .006, .012) * (1. + 2. * (1. - high)), c * .55, day);
}`;
export const heavenInks = `#version 300 es
precision highp float; in vec2 on; out vec4 colour; ${owned}uniform vec4 lamp, page, haze; ${heavens}
void main() {
  vec2 q = (on * 2. - 1.) * vec2(page.z / page.w, 1.) / looks.z;
  colour = vec4(heaven(normalize(toward() + rightward() * q.x + upward() * q.y)), .9);
}`;
export const inPlace = `${owned}uniform highp sampler3D open, back; uniform vec4 lo, span, lamp, when, haze, chosen[2];
#define V (looks.w > .5 ? normalize(head.xyz - at) : vec3(0., .7546, .6562))
#define none (looks.w > .5 ? heaven(normalize(at - head.xyz)) : unlit)
${heavens}
// What is far off is lost in the air, for whoever sees it from their own eyes.
vec3 hazed(vec3 c) {
  if (haze.w <= 0. || looks.w < .5) { return c; }
  return mix(c, heaven(normalize(vec3(at.xy - head.xy, 12.))), 1. - exp(-max(0., distance(at, head.xyz) - 9.) / haze.w));
}
float faded(vec3 p) { return smoothstep(1.1, 4.2, p.x - lo.x) * smoothstep(-.8, -4., p.x - lo.x - span.x); }`;
export const lights = inPlace + lampLit;

// How far from flat each stuff is, at a place in its piece.
const roughness = `float rough(vec3 p) {
  if (${Kinds.is('wood')}) {
    return .5 * noise(p * vec3(1.1, 15., 15.)) + .3 * noise(p * vec3(2.6, 42., 42.)) * seen(px, .024)
      + .3 * noise(p * 2.2);
  }
  if (${Kinds.is('clay')}) { return .5 * noise(vec3(1., 1., 26.) * p) * seen(px, .04) + .6 * noise(p * 4.); }
  if (${Kinds.is('iron', 'flame', 'gold', 'cloth', 'net', 'pool', 'fall', 'pane')}) { return 0.; }
  if (${Kinds.is('bark')}) { return noise(vec3(q.x * 30., q.y * 2.6, own * 9.)) * .9 + noise(vec3(q.x * 74., q.y * 9., 2.)) * .3 + noise(at * 46.) * .1 * seen(px, .045); }
  if (${Kinds.is('grass', 'land')}) { return noise(at * vec3(6.5, 4.2, 1.)) * 1.2 + noise(at * vec3(44., 15., 9.)) * .5 * seen(px, .05); }
  if (${Kinds.is('rock')}) { return noise(at * vec3(1.6, 1.6, 4.)) * 1.3 + noise(at * 5.3) * .7 + noise(at * 15.) * .35 * seen(px, .07) + noise(at * 41.) * .16 * seen(px, .045); }
  return noise(p * 2.7) * 1.2 + noise(p * 7.1 + 3.) * .55 * seen(px, .14) + noise(p * 19. + 7.) * .3 * seen(px, .05)
    + noise(p * 47.) * .15 * seen(px, .045) - .35 * smoothstep(.72, .95, noise(p * 6.3 + 31.)) * seen(px, .12);
}`;
// What colour a stuff is, how wet, and how it shines: of stone, wood, clay and the rest.
const stone = `// The finest that is seen, which is one or two points wide at the nearest; and a dark line that wanders.
float finest(float much) { return 1. + much * ((noise(at * 43.) - .5) * 1.5 * seen(px, .05) + (noise(at * 87.) - .5) * seen(px, .026)); }
float crack(vec3 p, float wide) { float d = abs(noise(p) - .5); return smoothstep(wide + px * 1.5, wide * .3, d); }
void paved() {
  ink = mix(vec3(.175, .165, .15), vec3(.115, .122, .13), smoothstep(.15, .85, own * .75 + broad * .4));
  ink *= .72 + .42 * broad + .26 * (h - .6);
  ink = mix(ink, ink * 1.55, worn * .6 * step(.2, N.z));
  float film = smoothstep(.45, .72, noise(at * 1.1 + 11.) * .7 + .3 * mid) * step(.5, N.z);
  ink = mix(ink, vec3(.15, .122, .088), film * .5 * step(-.5, at.z));
  float by = smoothstep(1.1, .05, at.y - span.w + .9 * (damp - .5)) * step(span.w - .02, at.y) * step(-.3, at.z);
  ink = mix(ink, vec3(.045, .05, .03), by * .72); ink *= mix(1., .62, smoothstep(span.w + .1, span.w - 1.8, at.y));
  if (${Kinds.is('wet')}) {
    float low = at.z + .35 * (damp - .5);
    ink = mix(ink, vec3(.15, .15, .148), .35); wet = smoothstep(-.5, -1.7, low) * .9;
    ink = mix(ink, vec3(.05, .066, .034), smoothstep(-1.75, -2.2, low) * (.55 + .5 * mid));
    ink = mix(ink, vec3(.02, .026, .018), smoothstep(-2.3, -2.5, low));
    ink = mix(ink, vec3(.06, .075, .04), .5 * smoothstep(.1, .6, edge) * smoothstep(.45, .7, damp) * step(at.z, -.3));
  }
  float pool = smoothstep(.53, .62, damp + .05 * (own - .5) - .03 * (h - .7)) * smoothstep(.3, 0., edge);
  ink *= finest(.55) * (1. - .34 * crack(at * vec3(1.1, 1.1, .7) + own * 40., .005) * smoothstep(.55, .6, own) * smoothstep(.45, .6, mid));
  if (!${Kinds.is('wet')}) { wet = max(wet, pool * smoothstep(.8, .97, N.z) * .9); }
}
void walled() {
  ink = mix(vec3(.36, .31, .24), vec3(.25, .225, .195), smoothstep(.1, .9, fract(own * 5.)));
  ink = mix(ink, vec3(.3, .235, .17), step(.86, own));
  ink *= .7 + .42 * broad + .3 * (h - .6); ink = mix(ink, ink * 1.25, worn);
  float foot = smoothstep(1.05, .05, at.z - .9 * (damp - .35)) * step(-.1, at.z) * step(at.z, 3.5);
  ink = mix(ink, ink * vec3(.3, .33, .25), foot * .9); wet = foot * .35;
  float run = smoothstep(.55, .8, noise(vec3(at.x * 2.6, 3., at.z * .35))) * smoothstep(.4, .7, broad);
  ink *= (1. - .35 * run) * finest(.5);
}`;
const others = `void landed();
void wooden(vec3 p) {
  float along = noise(p * vec3(.9, 13., 13.));
  float line = smoothstep(.56, .74, noise(p * vec3(.5, 21., 21.) + 5.)) * seen(px, .05);
  ink = mix(vec3(.225, .17, .118), vec3(.18, .158, .132), own) * (.7 + .44 * along) * (1. - .4 * line);
  ink *= .8 + .36 * broad; ink = mix(ink, vec3(.32, .26, .19), worn * .45);
  ink *= (1. - .35 * smoothstep(.5, 0., at.z) * step(0., at.z)) * (1. + .5 * (noise(p * vec3(2., 60., 60.)) - .5) * seen(px, .04)); gloss = .16;
}
void fired() {
  float pot = fract(own * 7.);
  ink = pot < .4 ? vec3(.29, .14, .082) : pot < .75 ? vec3(.31, .215, .14) : vec3(.19, .112, .08);
  ink *= .6 + .5 * noise(at * 2.3 + own * 9.) + .2 * h;
  ink = mix(ink, vec3(.36, .32, .26), .4 * smoothstep(.55, .8, noise(at * vec3(3., 3., .8) + own * 70.)));
  ink *= .55 + .45 * smoothstep(0., .3, q.y); gloss = .22;
  // What is seen of it from behind is its inside.
  ink *= mix(.06, 1., step(-.05, dot(N, V)));
}
// A banner: red, with a border and a sun of old gold, by where on it a place is.
void clothed() {
  vec2 p = q.xy; float rim = min(min(p.x, 1. - p.x) * 1., (1. - p.y) * 2.6), line = fwidth(rim) + .004;
  vec2 d = vec2(p.x - .5, (p.y - .42) * 2.6); float r = length(d), turn = atan(d.y, d.x);
  float sun = smoothstep(.19 + .008, .19, r)
    + smoothstep(.01, -.01, r - .25 - .09 * abs(sin(turn * 6.))) * smoothstep(.215, .225, r);
  float gold = max(clamp(sun, 0., 1.), smoothstep(.07 - line, .07, rim) * smoothstep(.115 + line, .115, rim));
  ink = mix(vec3(.2, .016, .018), vec3(.4, .255, .07), gold) * (.78 + .4 * noise(at * 7.)); gloss = .2;
}
// Grass under trees: thick and thin, and lighter where the wind lays it over.
void grassed() {
  float tuft = noise(at * vec3(6.5, 4.2, 1.)), blade = noise(at * vec3(21., 9., 1.)) * seen(px, .05), k = gust(at.xy);
  float bare = smoothstep(.55, .72, noise(at * .33 + 5.) * .7 + .3 * mid);
  ink = mix(vec3(.022, .05, .014), vec3(.07, .105, .026), tuft * .7 + blade * .5 + .25 * (broad - .5));
  ink = mix(ink, vec3(.075, .055, .032) * (.6 + .8 * tuft), bare * .6);
  float trod = smoothstep(.3, .62, edge + .5 * (tuft - .5) + .25 * (mid - .5)); ink = mix(ink, vec3(.088, .066, .04) * (.65 + .6 * tuft), trod * .85); bare = max(bare, trod);
  // Blade by blade, and a daisy here and there where nobody walks.
  float thin = (noise(at * vec3(58., 19., 9.)) - .5) * seen(px, .04) + (noise(at * vec3(31., 10., 9.) + 7.) - .5) * seen(px, .07);
  ink *= 1. + thin * mix(1.5, .8, trod);
  vec2 g = at.xy * 3.1, cell = floor(g); float odd = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5), other = fract(odd * 91.7);
  float daisy = length(g - cell - .25 - .5 * vec2(other, fract(other * 53.))) * step(.9, odd + .3 * (mid - .5)) + step(odd + .3 * (mid - .5), .9);
  ink = mix(ink, mix(vec3(.5, .5, .46), vec3(.5, .33, .03), smoothstep(.055, .03, daisy)), smoothstep(.13, .09, daisy) * (1. - trod) * seen(px, .08) * step(.5, N.z));
  float bank = smoothstep(-.03, -.13, at.z); bank = max(bank, smoothstep(-.1, -.4, edge)); ink = mix(ink, vec3(.05, .042, .03) * (.5 + tuft), bank); wet = bank * .25;
  ink *= 1. + (1. - bare) * max(0., k - .2) * (.35 + .5 * sin(blown(at.xy) * 5. + tuft * 5.)) * .8; gloss = .05;
}
// Living rock: in beds, dark where it is wet, and with moss on whatever looks up.
void rocky() {
  float bed = noise(at * vec3(.35, .35, 2.6)), run = noise(vec3(at.x * 3.2, at.y * .6, at.z * .3));
  ink = mix(vec3(.17, .16, .145), vec3(.07, .078, .088), bed * .8 + .35 * (broad - .3)) * (.55 + .8 * mid);
  ink *= .55 + .45 * smoothstep(.2, .42, noise(at * vec3(1.1, 1.1, 2.4) + 9.)) ; ink *= .75 + .5 * noise(at * 16.);
  float by = smoothstep(4.2, 1., abs(at.x - falls.x)) * step(.01, falls.y), moss = smoothstep(.25, .8, N.z + .5 * (mid - .5) + .25 * by);
  ink = mix(ink, vec3(.05, .085, .018) * (.5 + 1.1 * noise(at * 11.)), moss * smoothstep(.28, .55, damp + .25 * by) * .92);
  ink *= finest(.8) * (1. - .42 * crack(at * vec3(.8, .8, 1.7) + 5., .007) * smoothstep(.35, .6, mid)) * (1. - .3 * crack(at * vec3(3.4, 3.4, 1.3), .008) * smoothstep(.5, .7, noise(at * .8 + 3.)));
  ink = mix(ink, ink * .42, max(by * .8, smoothstep(.6, .8, run) * .6)); wet = by * .5 * (1. - moss); gloss = .2;
}
void barked() {
  float ridge = noise(vec3(q.x * 30., q.y * 2.6, own * 9.)), fine = noise(vec3(q.x * 74., q.y * 9., 2.)) * seen(px, .06);
  ink = mix(vec3(.05, .038, .028), vec3(.2, .155, .11), smoothstep(.3, .75, ridge * .8 + fine * .35)) * (.7 + .6 * mid);
  float moss = smoothstep(.5, .75, noise(at * 1.3) + .3 * N.z + .28 * (haze.w > 0. ? .1 : smoothstep(3., 0., at.z)));
  ink = mix(ink, vec3(.055, .09, .02) * (.5 + noise(at * 13.)), moss * .85) * finest(.7); gloss = .05;
}
void coloured(vec3 p) {
  if (${Kinds.is('paving', 'wet')}) { paved(); } else if (${Kinds.is('wall')}) { walled(); } else if (${Kinds.is('wood')}) { wooden(p); }
  else if (${Kinds.is('clay')}) { fired(); } else if (${Kinds.is('iron')}) { ink = vec3(.035) * (.7 + .6 * mid); gloss = .5; }
  else if (${Kinds.is('pool')}) { ink = vec3(.012, .03, .032); wet = 1.; }
  else if (${Kinds.is('grass')}) { grassed(); }
  else if (${Kinds.is('land')}) { landed(); }
  else if (${Kinds.is('rock')}) { rocky(); }
  else if (${Kinds.is('bark')}) { barked(); }
  else if (${Kinds.is('cloth')}) { clothed(); }
  else if (${Kinds.is('fall')}) { ink = vec3(.62, .72, .78); gloss = .9; }
  else if (${Kinds.is('pane')}) { ink = vec3(.03, .035, .045) * (.7 + .6 * mid); gloss = .9; }
  else if (${Kinds.is('slate')}) { ink = mix(vec3(.075, .09, .12), vec3(.12, .125, .14), own) * (.7 + .6 * mid); gloss = .3; }
  else if (${Kinds.is('gold')}) { ink = vec3(.5, .31, .08) * (.7 + .5 * mid); gloss = .8; }
  else if (${Kinds.is('scale')}) { ink = mix(vec3(.3, .34, .38), vec3(.1, .14, .17), smoothstep(.2, .9, N.z)); gloss = .7; }
  else if (${Kinds.is('sack')}) { ink = vec3(.34, .29, .2) * (.65 + .5 * mid + .2 * noise(at * 30.)); }
  else if (${Kinds.is('net')}) { ink = vec3(.2, .165, .11) * (.6 + .6 * mid); }
  else if (${Kinds.is('salt')}) { ink = vec3(.62, .62, .6) * (.72 + .3 * mid + .25 * (noise(at * 34.) - .5)); }
  else if (${Kinds.is('leaf')}) { ink = vec3(.05, .085, .035) * (.35 + 1.1 * noise(at * 9.) * (.5 + mid)); }
  else { ink = vec3(.085, .075, .062) * (.6 + .8 * broad); }
  ink *= shade * mix(1., .5, wet);
}`;
// bent: the way a face is seen to go, for its roughness. In the picture that is made, what a point has last is how far
// off it is for whoever stands there (HallPainter.deep): by its row, and for what is stood on, past them.
class Inked {
  static by(light: string, land = 'void landed() { grassed(); }'): string { return `#version 300 es
precision highp float; precision highp int;
in vec3 at, n, q; flat in int kind; flat in float own, shade; in float edge; out vec4 colour;
uniform vec4 flip, eye;
${grain}${inPlace}${light}
uniform vec4 rows;
float px, h, broad, mid, worn, wet = 0., gloss = .12, damp; vec3 N, ink;
${roughness}${stone}${others}${land}${gardenPool}
vec3 turned(vec3 p) {
  vec3 on = ${Kinds.is('clay', 'land')} ? at : q, dx = dFdx(on), dy = dFdy(on), X = dFdx(at), Y = dFdy(at);
  float amp = ${Kinds.is('wood')} ? .012 : ${Kinds.is('rock')} ? .09 : ${Kinds.is('bark')} ? .11 : ${Kinds.is('clay')} ? .014 : ${Kinds.is('wall')} ? .034 : .024;
  vec2 g = vec2(rough(p + dx), rough(p + dy)) - h; vec3 R1 = cross(Y, N), R2 = cross(N, X); float det = dot(X, R1);
  return abs(det) > 1e-9 ? normalize(N - clamp(amp * (g.x * R1 + g.y * R2) / det, -.7, .7)) : N;
}
// The top of small water, which rings go out over from where more falls into it.
vec3 rippled() {
  vec2 p = at.xy; float t = when.x;
  vec2 lean = vec2(noise(vec3(p * 2.6, t * .5)) - noise(vec3(p * 2.6 + .4, t * .5)),
    noise(vec3(p * 3.1 + 9., t * .5)) - noise(vec3(p * 3.1 + 9.4, t * .5))) * .5;
  lean += vec2(cos(q.x * 2.), sin(q.x * 2.)) * .035 * sin(q.z * 30. - t * 4.) * smoothstep(.68, .2, q.z) * seen(px, .2);
  return normalize(vec3(lean, 1.));
}
float far() {
  if (looks.w > .5) { return dot(at - head.xyz, toward()) / 40. - 1.; }
  float level = at.z - flip.z, y = at.y - .35 * step(.7, N.z);
  return N.z > .7 && abs(level) < .16 ? .9 : .8 - 1.6 * clamp((y - rows.x) / rows.y, 0., 1.);
}
void main() {
  if (flip.y > .5 && (at.z < flip.x || ${Kinds.is('net')})) { discard; }
  px = looks.w > .5 ? length(at - head.xyz) / head.w : 1. / eye.z; N = normalize(n); vec3 p = (${Kinds.is('clay', 'land')} ? at : q) + (${Kinds.is('land')} ? 0. : own * 61.); h = rough(p); dayed(); vec3 bent = turned(p);
  if (${Kinds.is('pool')}) { N = rippled(); bent = N; }
  broad = noise(p * .9); mid = noise(p * 3.1 + 9.); worn = clamp(edge * (.5 + mid), 0., 1.);
  damp = noise(at * .55 + 4.) * .6 + noise(at * 1.7) * .4;
  coloured(p);
  vec3 w = (at + N * .2 - lo.xyz) / span.xyz, L;
  vec4 o = texture(open, w); float k = texture(back, w).r;
  float air = max(0., o.a * .75 + 3. * dot(o.rgb - .502, bent)); air = mix(air, air * air, .25);
  float fall = fallen(at, N, L);
  air = max(air * (1. - .62 * crown.w), .2 * crown.w);
  float flung = ${Kinds.is('rock', 'bark')} ? thrown(at, N) : 0.;
  vec3 c = ink * (lampInk * flung * lamp.w * 1.5 + skyInk * air * .9 + lampInk * (fall * max(0., dot(bent, L) * .92 + .08) + k * k * lamp.w * 1.5));
  float sharp = mix(gloss * 60. + 6., 130., wet);
  float spec = pow(max(0., dot(mix(bent, N, min(1., wet * 1.1)), normalize(L + V))), sharp) * (sharp + 8.) / 25.;
  c += lampInk * spec * mix(gloss * .1, .28, wet) * fall + skyInk * air * wet * .07 * (1. - .5 * N.z);
  if (${Kinds.is('pool')} && falls.y > 0.) { c = pooled(L, air, fall); }
  if (${Kinds.is('flame')}) { float core = clamp(dot(N, V), 0., 1.);
    c = mix(vec3(2.6, .95, .2), vec3(7., 4.4, 1.9), core * core); }
  // What is pointed at, within its own box: a little lighter, and most along its edges.
  vec3 within = step(chosen[0].xyz, at) * step(at, chosen[1].xyz); float told = within.x * within.y * within.z;
  c += told * (c * .45 + vec3(.05, .042, .028) * (.5 + 2.2 * pow(1. - clamp(dot(N, V), 0., 1.), 3.) + 1.4 * step(.5, edge)));
  c = hazed(c);
  colour = vec4(mix(none, c, faded(at) * smoothstep(-.6, -2.6, at.z - lo.z - span.z)
    * smoothstep(-.1, -2.4, at.y - lo.y - span.y)), far());
}`; }
}
export const solid = Inked.by(lampLit), sunned = Inked.by(sunLit), dayed = Inked.by(daysLit, DaysShader.land);
// What the lamp sees, and how far off it is; and what the sun does.
export const lampCorners = `#version 300 es
precision highp float; layout(location=0) in vec3 place; uniform mat4 to; uniform vec4 moved; out vec3 at;
void main() { float c = cos(moved.w), s = sin(moved.w); at = mat3(c, s, 0., -s, c, 0., 0., 0., 1.) * place + moved.xyz; gl_Position = to * vec4(at, 1); }`;
export const lampSees = `#version 300 es
precision highp float; in vec3 at; uniform vec4 lamp; out vec4 colour;
void main() { gl_FragDepth = length(at - lamp.xyz) / 30.; colour = vec4(1); }`;
export const sunSees = `#version 300 es
precision highp float; out vec4 colour; void main() { colour = vec4(1); }`;
