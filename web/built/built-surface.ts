import { BuiltStuffs } from './built-stuffs';

// What buildings look like, for the graphics card, near and far: their stuffs and their windows by the numbers that are
// told of each corner (BuiltMesh). Of use to whoever draws them, from close by or from far over them.
export const chance = `
uint mixed(uvec2 q) { uint n = q.x * 1597334677u ^ q.y * 3812015801u; n ^= n >> 15; n *= 2246822519u; n ^= n >> 13;
  n *= 3266489917u; return n ^ n >> 16; }
float hash(vec2 p) { return float(mixed(uvec2(ivec2(p) + 1048576))) * 2.3283064e-10; }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}`;
// What each stuff looks like, near and far: what is too small to be seen from so far up goes over into its own middle
// colour, and nothing of it shimmers as the city is come nearer to. px: how many squares a point of the canvas is.
export const stuffs = `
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
  if (of == ${BuiltStuffs.of('ashlar')} || of == ${BuiltStuffs.of('marble')}) {
    vec3 c = coursed(p, vec2(.95, .46), .012, px), far = coursed(p, vec2(3.8, 1.84), .03, px);
    m.ink = of == ${BuiltStuffs.of('marble')} ? tint(206., 202., 192.) : mix(tint(158., 148., 130.), tint(134., 128., 120.), broad);
    m.ink *= .8 + .28 * c.y + .1 * (mid - .5) + .1 * (fine - .5); m.ink *= 1. - .5 * c.x;
    m.ink *= mix(1., .9 + .2 * far.y, .6);
  } else if (of == ${BuiltStuffs.of('rubble')}) {
    vec3 c = coursed(p + .12 * vec2(mid, broad), vec2(.5, .33), .03, px);
    m.ink = tint(132., 122., 108.) * (.66 + .56 * c.y) * (1. - .45 * c.x) * (.86 + .28 * broad);
  } else if (of == ${BuiltStuffs.of('brick')}) {
    vec3 c = coursed(p, vec2(.3, .1), .009, px);
    m.ink = mix(tint(126., 86., 70.), tint(104., 72., 62.), own) * (.72 + .44 * c.y) * (1. + .5 * c.x) * (.8 + .4 * broad);
  } else if (of == ${BuiltStuffs.of('timber')} || of == ${BuiltStuffs.of('plaster')}) {
    vec3 a = mix(tint(206., 188., 152.), tint(178., 148., 108.), fract(own * 7.)), b = mix(tint(184., 128., 96.), tint(158., 160., 148.), fract(own * 13.));
    m.ink = mix(a, b, step(.6, fract(own * 29.))) * (.84 + .2 * broad + .12 * (fine - .5)) * (1. - .22 * smoothstep(1.6, 0., p.y) * mid);
    if (of == ${BuiltStuffs.of('timber')}) {
      float post = abs(fract(p.x / 1.15) - .5) * 1.15, rail = abs(fract(p.y / 2. + .02) - .5) * 2., bay = floor(p.x / 1.15 + .5);
      float lean = hash(vec2(bay, floor(p.y / 2.) + own * 255.)), slant = abs(fract(p.x / 1.15 + .5) - (lean > .5 ? fract(p.y / 2.) : 1. - fract(p.y / 2.))) * 1.15;
      float beam = max(line(.575 - post, .08, px), line(1. - rail, .1, px)); beam = max(beam, lean < .3 || lean > .7 ? line(slant, .06, px) * seen(px, .5) : 0.);
      m.ink = mix(m.ink, tint(66., 48., 36.) * (.8 + .4 * fine), beam * .92);
    }
  } else if (of == ${BuiltStuffs.of('slate')}) {
    vec3 c = coursed(p, vec2(.3, .24), .008, px);
    vec3 a = mix(tint(82., 88., 99.), tint(97., 92., 90.), fract(own * 11.));
    m.ink = a * (.68 + .5 * c.y) * (.76 + .46 * broad) * (1. - .45 * c.x); m.ink *= mix(1., .62 + .5 * smoothstep(0., .5, c.z), seen(px, .24));
    m.ink = mix(m.ink, tint(92., 104., 66.), .3 * smoothstep(.62, .85, mid * .6 + broad * .4) * smoothstep(.1, -.6, w.y)); m.shine = .35 * c.y;
  } else if (of == ${BuiltStuffs.of('tile')}) {
    vec3 c = coursed(p, vec2(.24, .32), .006, px); float roll = fract(p.x / .24) - .5;
    m.ink = mix(tint(146., 94., 70.), tint(112., 76., 64.), fract(own * 5.)) * (.66 + .52 * c.y) * (.72 + .5 * broad);
    m.ink *= mix(1., .58 + .56 * smoothstep(0., .45, c.z), seen(px, .32)); m.way = normalize(w + along * roll * 1.3 * seen(px, .24));
  } else if (of == ${BuiltStuffs.of('thatch')}) {
    float straw = mix(.5, noise(p * vec2(16., 2.2)), seen(px, .1)), row = fract(p.y / .9);
    m.ink = mix(tint(146., 128., 96.), tint(116., 106., 88.), broad) * (.66 + .5 * straw) * mix(1., .74 + .3 * smoothstep(0., .2, row), seen(px, .5));
  } else if (of == ${BuiltStuffs.of('lead')} || of == ${BuiltStuffs.of('copper')}) {
    float roll = abs(fract(p.x / .7) - .5) * .7, seam = line(.35 - roll, .03, px);
    m.ink = (of == ${BuiltStuffs.of('lead')} ? tint(92., 99., 108.) : mix(tint(86., 148., 128.), tint(112., 142., 116.), broad)) * (.76 + .4 * mid) * (1. - .35 * seam); m.shine = .8;
  } else if (of == ${BuiltStuffs.of('cobble')}) {
    vec2 q = p / .27, i = floor(q + .5 * vec2(mod(floor(q.y), 2.), 0)), f = fract(q + .5 * vec2(mod(floor(q.y), 2.), 0)) - .5; float there = seen(px, .27);
    m.ink = mix(tint(116., 108., 98.), tint(98., 96., 96.), broad) * mix(.86, (.62 + .5 * hash(i)) * (1.15 - 1.5 * dot(f, f)), there) * (.82 + .3 * mid);
    m.way = normalize(w + vec3(f * .9 * there, 0)); m.shine = .2;
  } else if (of == ${BuiltStuffs.of('earth')} || of == ${BuiltStuffs.of('gravel')}) {
    m.ink = (of == ${BuiltStuffs.of('earth')} ? tint(106., 94., 78.) : tint(150., 138., 116.)) * (.66 + .36 * broad + .24 * mid + .2 * fine);
  } else if (of == ${BuiltStuffs.of('field')}) {
    // Each field is at its own work, and is ploughed its own way.
    float turn = own * 40., row = sin(dot(p, vec2(cos(turn), sin(turn))) * 2.6) * seen(px, 2.4), at_ = dot(p, vec2(cos(turn), sin(turn))) * .11;
    vec3 a = own < .3 ? tint(96., 104., 58.) : own < .55 ? tint(152., 132., 82.) : own < .75 ? tint(112., 94., 72.) : tint(122., 120., 70.);
    m.ink = a * (.74 + .22 * broad + .1 * mid + .1 * row + .16 * noise(vec2(at_ * 6., own * 9.)));
  } else if (of == ${BuiltStuffs.of('grass')}) {
    m.ink = mix(tint(78., 88., 54.), tint(112., 108., 70.), broad * .7 + .3 * noise(p * .07)) * (.72 + .3 * mid + .24 * fine);
  } else if (of == ${BuiltStuffs.of('boards')}) {
    float board = floor(p.x / .26);
    m.ink = tint(122., 90., 62.) * (.62 + .5 * mix(.5, hash(vec2(board, own * 99.)), seen(px, .26))) * (1. - .5 * line(fract(p.x / .26) * .26 - .13 + .13 * sign(fract(p.x / .26) - .5) * -1., .012, px)) * (.84 + .3 * fine);
  } else if (of == ${BuiltStuffs.of('leaf')}) {
    float leaves = mix(.5, noise(p * 5. + own * 50.) * .6 + noise(p * 13.) * .4, seen(px, .3));
    m.ink = mix(tint(58., 76., 42.), mix(tint(88., 88., 44.), tint(128., 84., 42.), step(.78, fract(own * 3.))), fract(own * 7.) * .8) * (.3 + 1.3 * leaves);
    m.way = normalize(w + (vec3(hash(floor(p * 6.)), hash(floor(p * 6.) + 9.), .5) - .5) * 1.3 * seen(px, .25));
  } else if (of == ${BuiltStuffs.of('bark')}) { m.ink = tint(84., 66., 50.) * (.7 + .5 * fine);
  } else if (of == ${BuiltStuffs.of('lamp')}) { m.ink = vec3(1., .6, .24); m.gives = 1.;
  } else if (of == ${BuiltStuffs.of('cloth')}) {
    vec3 dye = fract(own * 5.) < .4 ? tint(150., 46., 40.) : fract(own * 5.) < .7 ? tint(52., 78., 122.) : tint(170., 128., 48.);
    m.ink = mix(dye, tint(214., 204., 180.), smoothstep(-.1, .1, sin(p.x * 8.)) * seen(px, .6) + .5 * (1. - seen(px, .6)));
  } else if (of == ${BuiltStuffs.of('canvas')}) {
    float seam = line(fract(p.x / .9) * .9 - .45, .02, px);
    m.ink = mix(tint(212., 198., 164.), tint(186., 168., 132.), broad) * (.8 + .22 * mid) * (1. - .3 * seam);
  } else if (of == ${BuiltStuffs.of('clay')}) {
    m.ink = mix(tint(176., 112., 74.), tint(198., 156., 112.), fract(own * 7.)) * (.78 + .3 * mid);
  } else if (of == ${BuiltStuffs.of('rope')}) { m.ink = tint(168., 142., 98.) * (.8 + .3 * fine);
  } else if (of == ${BuiltStuffs.of('tar')}) {
    float plank = line(fract(p.x / .34) * .34 - .17, .014, px);
    m.ink = mix(tint(82., 60., 44.), tint(104., 76., 54.), hash(vec2(floor(p.x / .34), own * 99.))) * (.8 + .3 * broad) * (1. - .55 * plank); m.shine = .2;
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
