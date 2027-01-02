import { KeptLoop } from './kept-loop';
import { noise } from '../effect-shader';

// What the many spells of the hall are drawn with besides fire and bits (DR-737): what goes straight, what hangs in
// the air, and what lies on the floor. Each is of several substances, by a number, so that there are few programs.
export const kinds = { ray: { fire: 0, cold: 1, lightning: 2, air: 3, acid: 4, smear: 5 },
  pool: { grease: 0, frost: 1, cracks: 2, acid: 3 } } as const;

// What goes straight, along a ribbon; at.x goes across it, from -1 to 1. form: where this length of it begins and ends,
// in squares; how strongly it is seen; and how far it has run. turned: its substance; how long the whole of it is; and
// a number of its own.
export const ray = `${noise}
uniform vec4 day;
vec4 fires(float s, float x, float own) {
  float n = noise(vec2(s * 2.6 - form.w * 9.0, x * 1.4 + own)), fine = noise(vec2(s * 7.0 - form.w * 15.0, x * 3.0 + own));
  float h = 0.92 - abs(x) * (1.2 + 0.7 * n) + 0.36 * fine; h -= 0.9 * (1.0 - min(1.0, form.z * 1.6));
  vec3 c = mix(vec3(0.8, 0.13, 0.02), vec3(1.0, 0.52, 0.1), smoothstep(0.08, 0.45, h));
  return vec4(mix(c, vec3(1.25, 1.15, 0.92), smoothstep(0.55, 0.95, h)), smoothstep(0.02, 0.2, h) * 0.95);
}
vec4 colds(float s, float x, float own) {
  float a = 0.62 * sin(s * 5.0 - form.w * 16.0 + own), b = -a, far = 0.17 + 0.05 * noise(vec2(s * 9.0, own));
  float twine = max(smoothstep(far, 0.03, abs(x - a)), smoothstep(far, 0.03, abs(x - b))) * 0.7;
  float core = smoothstep(0.24, 0.06, abs(x)), glints = smoothstep(0.62, 0.9, noise(vec2(s * 11.0 - form.w * 9.0, x * 4.0 + own)));
  float a1 = max(max(core, twine), glints * smoothstep(1.0, 0.3, abs(x))), haze = 0.22 * exp(-x * x * 3.5);
  return vec4(mix(vec3(0.34, 0.6, 0.92), vec3(0.96, 1.0, 1.05), max(core, glints)) * (a1 + haze) / max(0.01, a1 + haze * 0.5), a1 + haze * 0.5);
}
vec4 bolts(float s, float x, float own) {
  float thick = 0.13 + 0.07 * noise(vec2(s * 1.7, own)) , core = smoothstep(thick + 0.1, thick * 0.5, abs(x)), glow = exp(-x * x * 5.0) * mix(0.5, 1.0, day.x) * smoothstep(1.0, 0.6, abs(x));
  // By day it has a deep blue edge, or it would be a white thread on a bright floor.
  float hides = mix(0.55, 0.8, day.x) * (1.0 - core * day.x); vec3 blue = mix(vec3(0.34, 0.42, 1.0), vec3(0.16, 0.14, 0.62), day.x);
  return vec4((vec3(1.05, 1.1, 1.2) * core + blue * glow * mix(1.0, hides, day.x)) / max(0.01, core + glow * hides), min(1.0, core + glow * hides));
}
vec4 airs(float s, float x, float own) {
  float n = noise(vec2(s * 1.6 - form.w * 5.0, x * 2.2 + own)), a = (1.0 - x * x) * smoothstep(-0.5, 0.5, n) * 0.62;
  return vec4(mix(vec3(0.5, 0.53, 0.56), vec3(0.8, 0.82, 0.82), n * 0.5 + 0.5), a);
}
vec4 acids(float s, float x, float own) {
  float n = noise(vec2(s * 4.0 - form.w * 5.0, x * 1.3 + own)), d = 0.72 - abs(x) + 0.75 * n - 0.55 * (1.0 - s / turned.y);
  vec3 c = mix(vec3(0.1, 0.26, 0.02), vec3(0.62, 0.95, 0.16), smoothstep(0.05, 0.6, d));
  return vec4(mix(c, vec3(0.95, 1.1, 0.7), smoothstep(0.65, 1.0, d + 0.3 * x)), smoothstep(0.0, 0.18, d) * 0.9);
}
// What one leaves who slides in something wet: a ridge to either side, and what they have wiped thin between.
vec4 smears(float s, float x, float own) {
  float n = noise(vec2(s * 2.4, own)), ridge = smoothstep(0.26, 0.08, abs(abs(x) - 0.66 + 0.16 * n));
  float wiped = smoothstep(0.1, 0.9, noise(vec2(s * 1.1, x * 4.0 + own))) * (1.0 - x * x);
  return vec4(0.6, 0.58, 0.5, 0.2 * ridge + 0.16 * wiped);
}
void main() {
  float s = mix(form.x, form.y, at.y), x = at.x, k = turned.x, own = turned.z;
  vec4 c = k < 0.5 ? fires(s, x, own) : k < 1.5 ? colds(s, x, own) : k < 2.5 ? bolts(s, x, own) : k < 3.5 ? airs(s, x, own) : k < 4.5 ? acids(s, x, own)
    : smears(s, x, own);
  c.a *= min(1.0, form.z) * smoothstep(0.0, 0.16, s) * smoothstep(0.0, 0.16, turned.y - s);
  gl_FragColor = vec4(c.rgb * c.a, c.a);
}`;

// A breath of something that hangs in the air, as one of many: cold, dust or fumes. at: from its middle, in squares.
// form: how large it is; how thick; how old, from 0 to 1, as it thins and is torn; and how much longer than high it is.
// turned: its colour, and how much it hides. self: two numbers of its own.
export const mist = `${noise}
void main() {
  vec2 p = at / form.x / vec2(form.w, 1.0); float n = cloud(p * vec2(form.w, 1.0) * 1.15 + self.xy + vec2(0.0, -form.z * 0.9));
  float d = 0.86 - length(p) + 0.42 * n - 0.55 * form.z, a = smoothstep(0.0, 0.75, d) * form.y * smoothstep(1.0, 0.7, length(p));
  float lit = 0.62 + 0.38 * smoothstep(-0.7, 0.7, p.y + 0.5 * n);
  gl_FragColor = vec4(turned.rgb * lit * a, a * turned.a);
}`;

// What lies on the floor. at: from its middle, in squares. form: how far out it goes; how much of that it has come;
// its substance; and how strongly it is seen. turned: of grease, where the light is that shines on it, from its middle,
// and how strong that is. self: two numbers of its own; and how long it has lain there.
export const pool = `${noise}
// Rime: each cell of it a star of six feathers, with barbs along every one.
float rime(vec2 p) {
  vec2 i = floor(p), f = fract(p), near = vec2(9.0); float own = 0.0;
  ${KeptLoop.of('y', -1, 2)} ${KeptLoop.of('x', -1, 2)}
    vec2 o = vec2(x, y), c = pick(i + o), v = f - o - c; if (dot(v, v) < dot(near, near)) { near = v; own = c.x; }
  } }
  float r = length(near), off = abs(fract(atan(near.y, near.x) * 0.9549 + own) - 0.5) * r * 1.047;
  float barbs = smoothstep(0.3, 0.1, abs(fract((r - off * 1.3) * 6.0) - 0.5)) * smoothstep(0.3, 0.04, off);
  return max(smoothstep(0.05, 0.01, off), barbs * 0.75) * smoothstep(0.95, 0.25, r);
}
// One way a floor is cracked, as a line with corners in it.
float jag(float n, float j) { return fract(sin(n * 12.9 + j * 78.2 + self.x) * 437.7) - 0.5; }
vec4 cracks(vec2 at, float r) {
  float a = atan(at.y, at.x) * 1.5915 + 5.0, n = floor(a), j = r * 4.5, on = mix(jag(n, floor(j)), jag(n, floor(j) + 1.0), fract(j));
  float off = abs(fract(a) - 0.5 - on * 0.75) * r, ends = 0.72 + 0.56 * jag(n, 40.0), wide = 0.045 * (1.0 - r / ends) + 0.006;
  float seen = smoothstep(ends, ends - 0.04, r), cut = smoothstep(wide, wide * 0.5, off) * seen, lip = smoothstep(wide * 2.4, wide, off) * seen - cut;
  float dust = smoothstep(0.55, 0.0, r) * 0.3;
  return vec4(mix(vec3(0.5, 0.56, 0.66), vec3(0.01, 0.01, 0.02), max(cut, dust)), max(max(cut * 0.92, lip * 0.4), dust));
}
// A thin slick: the stones are seen through it, a little darker, as they are when they are wet; what shines on it is a
// light that stands at a place from its middle (turned), and so the sheen goes about with that; its rim is a thin line,
// brightest toward the light and away from it; and past that lie drops of it, fewer and smaller the further out.
uniform vec4 day;
float swell(vec2 p) { return noise(p * 0.8 + vec2(self.z * 0.05, 0.0)) + 0.35 * noise(p * 2.1 - vec2(0.0, self.z * 0.07)); }
vec3 wet(vec2 at, vec2 way, float near) {
  vec2 e = vec2(0.07, 0.0); float h = swell(at), on = dot(vec2(swell(at + e.xy) - h, swell(at + e.yx) - h) / e.x, way);
  float broad = smoothstep(-0.5, 1.5, on), sharp = smoothstep(1.0, 1.7, on);
  return (vec3(0.2, 0.19, 0.16) * broad * broad + vec3(0.5, 0.5, 0.48) * sharp * sharp) * near;
}
vec4 slick(vec2 at, float edge, vec2 own) {
  vec2 to = turned.xy - at, way = to / max(0.01, length(to)), out_ = normalize(at + 0.001);
  float near = 0.3 + 0.9 * day.x + turned.z * exp(-dot(to, to) * 0.045), body = smoothstep(1.0, 0.985, edge), rim, drop;
  rim = smoothstep(0.962, 0.982, edge) * body; vec2 g = at * 2.7 + own, i = floor(g), r = pick(i), off = fract(g) - 0.3 - 0.4 * pick(i + 9.0);
  float wide = 0.26 * r.x * r.x * smoothstep(1.55, 1.0, edge) * step(1.02, edge), d = length(off * vec2(1.0, 1.1));
  drop = smoothstep(wide, wide - 0.03, d) * step(0.05, wide); rim = max(rim, drop * smoothstep(wide - 0.07, wide - 0.03, d));
  vec2 n = drop > 0.0 ? off / max(0.01, d) : out_; float side = dot(n, way), lit = (0.1 + 0.6 * smoothstep(0.1, 1.0, side) + 0.25 * smoothstep(0.3, 1.0, -side)) * smoothstep(-0.7, 0.5, noise(at * 1.9 + own));
  float a = max(body, drop); vec3 shine = wet(at + own, way, near) * body + vec3(0.72, 0.68, 0.52) * rim * lit * near;
  // By day it is as thick oil is, brown and gold, for a wet place would be only a shade on the grass.
  float hides = mix(0.24, 0.62, day.x);
  return vec4(mix(vec3(0.07, 0.06, 0.03), vec3(0.15, 0.1, 0.03), day.x) + shine * mix(1.0, 1.15, day.x) / hides, a * hides);
}
void main() {
  float R = form.x * max(0.02, form.y), k = form.z, r = length(at) / R; vec2 own = self.xy, q = at + own; vec4 c;
  float edge = r + 0.16 * noise(at * 1.1 + own) + 0.07 * noise(at * 3.1 + own);
  if (k < 0.5) {
    c = slick(at, edge + 0.08 * noise(at * 0.7 - own), own);
  } else if (k < 1.5) {
    q += 0.2 * vec2(noise(q * 1.3), noise(q * 1.3 + 31.0)); float thick = noise(q * 0.9 + 3.0), feathers = 0.0, much = smoothstep(1.05, 0.5, edge + 0.18 * noise(q * 2.3));
    ${KeptLoop.of('i', 0, 2)}
      float one = rime(i < 1 ? q * 1.05 : q * 2.3 + 5.0); feathers = max(feathers, one * (i < 1 ? smoothstep(-0.9, 0.5, thick) : 0.7)); }
    c = vec4(mix(vec3(0.44, 0.58, 0.76), vec3(0.86, 0.94, 1.02), feathers), much * (0.2 + 0.1 * noise(q * 1.7) + 0.5 * feathers));
  } else if (k < 2.5) { c = cracks(at, r); } else {
    edge = r + 0.3 * noise(at / form.x * 1.6 + own) + 0.1 * noise(at / form.x * 5.0 + own);
    float body = smoothstep(1.0, 0.86, edge), deep = smoothstep(1.0, 0.4, edge), bubbles = smoothstep(0.35, 0.7, noise(q * 6.0 + vec2(self.z * 1.1, 0.0)));
    c = vec4(mix(mix(vec3(0.3, 0.44, 0.06), vec3(0.03, 0.06, 0.01), deep), vec3(0.72, 0.95, 0.24), bubbles * 0.85), body * 0.85);
  }
  c.a *= form.w; gl_FragColor = vec4(c.rgb * c.a, c.a);
}`;
