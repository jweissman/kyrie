import { noise } from '../effect-shader';
import { figures } from './figures';

// One program to a substance, which draws it in every shape: the shapes are the same lines in all of them, and only the
// figure is its own (figures.ts). at: the point, in squares from where the shape begins, its way being across, or as
// the floor is where it has none. form: the shape's number, how long it is or how far out, half the width of its
// stroke, and how high. turned: the way it goes, how much of it has come, and how much is worn. self: two numbers of
// its own, the time, and how strong it is. stood: where on the floor it begins, and how much is added to its heart.
// holes: who stands about, and how much room each is given.
const shape = `
vec2 f, g, seed, drift; float d, e, fine, along, across, lane, t, thick, lead, rim, come;
float lobes(vec2 p) {
  float a = atan(p.y, p.x); return 0.5 * sin(a * 3.0 + seed.x) + 0.3 * sin(a * 5.0 + seed.y) + 0.2 * sin(a * 8.0 - seed.x);
}
// A circle, a lesser one, and a star of seven points between them, drawn as if by a hand that goes round.
float circle(vec2 p, float L, float W) {
  float r = length(p), a = atan(p.y, p.x) + t * 0.12, star = 9.0, drawn = step(fract(a / 6.2831853), come * 1.01);
  for (int i = 0; i < 7; i++) { star = min(star, abs(r * cos(a - float(i) * 0.8975979) - L * 0.499)); }
  star += step(L * 0.8, r) * 9.0;
  return mix(-1.0, W - min(min(abs(r - L), abs(r - L * 0.8)), star), drawn);
}
// Of a thing that fills squares of the floor: how far inside them a point is. Each square of it comes as the whole does,
// out from its own middle; and it goes round whoever stands in it.
float grown(vec2 c, vec2 o, float R) {
  float from = length(c - o); return from < R ? clamp((come * (R + 0.7) - from) * 2.0, 0.0, 1.0) : 0.0;
}
float squares(vec2 p, float R) {
  vec2 o = fract(stood.xy) * vec2(1.0, -1.0), q = p + o, c = floor(q) + 0.5; float in_ = min(1.0, 0.35 + R - length(p)), out_ = 9.0;
  float own_ = grown(c, o, R);
  for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) {
    vec2 to = c + vec2(x, y), far = abs(q - to); float much = grown(to, o, R);
    if (much < 1.0) { in_ = min(in_, length(max(far - 0.5, 0.0))); }
    if (much > 0.0) { far -= 0.5 * much; out_ = min(out_, length(max(far, 0.0)) + min(max(far.x, far.y), 0.0)); }
  } }
  // Its edge is its own, and is not ruled.
  float d_ = (own_ < 1.0 ? -out_ : in_) + 0.2 * (noise(p * 2.1 + seed) - 0.62);
  for (int i = 0; i < 4; i++) {
    if (holes[i].z > 0.0) { d_ = min(d_, (length(stood.xy + vec2(p.x, -p.y) - holes[i].xy) - holes[i].z) * 3.0); }
  }
  return d_;
}
// How far inside the shape a point is, in squares.
float deep(vec2 p) {
  float k = form.x, L = form.y, W = form.z, r = length(p);
  if (k < 0.5) { float u = clamp(-p.x / L, 0.0, 1.0); return W * mix(1.0, 0.1, u) - length(p + vec2(u * L, 0.0)); }
  if (k < 2.5) {
    float u = clamp(p.x, 0.0, max(0.01, L * come));
    return W * (k < 1.5 ? 0.75 + 0.25 * u / L : 1.0) - length(p - vec2(u, 0.0));
  }
  // A quarter of a circle.
  if (k < 3.5) { return min((p.x - abs(p.y)) * 0.707 + 0.06, L * come - r); }
  // It has a height: half a ball of it, which from where it is seen goes up past what it covers; and its middle clears.
  if (k < 4.5) {
    r = length(p / vec2(1.0, p.y > 0.0 ? 1.41 : 1.0));
    return min(L * come * (1.0 + 0.05 * lobes(p)) - r, r - L * 1.05 * turned.w);
  }
  if (k < 5.5) { return squares(p, L); }
  if (k < 6.5) {
    float top = form.w * (0.86 + 0.16 * noise(vec2(p.x * 0.9, t * 0.3) + seed)) * min(1.0, come * 1.5) - p.y;
    return min(min(p.x + 0.12, L * come + 0.12 - p.x), min(p.y + 0.1, top));
  }
  if (k < 7.5) { return W - abs(r - L * (0.4 + 0.6 * come)); }
  if (k < 8.5) { return W - abs(length(p / vec2(1.0, 1.75)) - L * mix(1.9, 1.0, come)) * (1.0 + 0.3 * abs(p.y)); }
  if (k < 9.5) { return circle(p, L, W); }
  return min(L - abs(p.x), p.y + 0.3);
}`;
const helps = `
// What goes on and on the way the shape goes: two goes of it, each seen as the other begins again.
float flowing(float by, float far) {
  float u = fract(t * (0.35 + 0.4 * abs(flow.x))), v = fract(u + 0.5); vec2 q = f * by + seed;
  return mix(cloud(q - g * u * far * by), cloud(q - g * v * far * by + 17.0), abs(2.0 * u - 1.0)) * 0.8;
}
// The nearest cell of a grid of them: the way to its middle, and which it is; and how far its edge is (rim).
vec4 cells(vec2 q) {
  vec2 i = floor(q), u = fract(q), to = vec2(0.0), who = i; float one = 9.0, two = 9.0;
  for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y), v = o + 0.12 + 0.76 * pick(i + o) - u; float m = dot(v, v);
    if (m < one) { two = one; one = m; to = v; who = i + o; } else { two = min(two, m); }
  } }
  rim = sqrt(two) - sqrt(one); return vec4(to, mod(who, 64.0));
}
// A thread of it down the shape's way, crooked and never still: how far aside it goes, how often, which, how wide.
float thread(float aside, float often, float which, float wide) {
  float go = aside * min(1.0, along / (thick + 0.1)) * thick, by = often / sqrt(fine);
  float n = noise(vec2(along * by - t * 0.5, lane * 9.0 + which + seed.x + t * 0.35))
    + 0.45 * noise(vec2(along * by * 3.1, lane * 5.0 + which * 3.0 + seed.y + t * 0.6));
  float far = abs(across - go * n), w = wide * (0.5 + 0.5 * sqrt(fine));
  return smoothstep(w * 2.0, w * 0.6, far) + 0.35 * exp(-far / (w * 3.5));
}
// Soft to nothing so far outside the shape, as a part of its stroke.
float within(float far) { return smoothstep(-far * thick, 0.0, d); }
// The same all down the shape's way, and another aside of it.
vec2 ray() { return lane < -0.5 ? normalize(f + 1e-4) * 1.6 : vec2(across * 1.1 / sqrt(fine), 0.0); }
vec3 tone(float h) {
  vec3 c = mix(colours[0].rgb, colours[1].rgb, smoothstep(0.0, 0.3, h));
  return mix(mix(c, colours[2].rgb, smoothstep(0.25, 0.62, h)), colours[3].rgb, smoothstep(0.6, 1.0, h));
}
// So many strands about a middle: which this is in, and how far it is from the middle of it.
void strands(float many, float r) {
  float a = (atan(f.y, f.x) / 6.2831853 + 0.5) * many + 0.5, which = floor(a);
  across = (fract(a) - 0.5) * 6.2831853 / many * r; lane = -1.0 - (which > many - 0.5 ? 0.0 : which);
}
// The way that the shape goes at the point, and where that is down it.
void gone() {
  float k = form.x, L = form.y, r = length(f); vec2 from = f / max(r, 0.001);
  bool wide = k > 2.5 && k < 5.5, wall = k > 5.5 && k < 6.5 || k > 12.5, round_ = k > 6.5 && !wall;
  thick = wide ? min(1.1, L * 0.55) : wall ? min(0.55, L * 0.6) : form.z; fine = clamp(thick * 1.7, 0.3, 1.0);
  lane = 0.0; along = f.x; across = f.y; g = vec2(1.0, 0.0);
  if (k < 0.5) { along = -f.x; g = -g; }
  if (wide) { g = from; along = r; strands(k < 3.5 ? 26.0 : 9.0, r); }
  if (wall) { g = vec2(0.0, 1.0); along = f.y; float a = f.x / 0.9; lane = floor(a); across = (fract(a) - 0.5) * 0.9; }
  if (round_) { g = vec2(-from.y, from.x); along = atan(f.y, f.x) * L + 9.0; across = r - L; }
  if (k > 7.5 && k < 8.5) { g = -from; across = length(f / vec2(1.0, 1.75)) - L; }
}`;
export class SpellShader {
  // flow: how fast it goes, and how much of that is up; and how much it hides.
  static of(figure: string): string {
    return `${noise}
uniform vec4 colours[4], flow, holes[4];
${shape}${helps}
void main() {
  float much = 0.0, heat = 0.0, worn = turned.w, k = form.x; t = self.z; seed = self.xy; f = at; come = turned.z;
  gone(); d = deep(f);
  vec2 up = k < 3.5 ? vec2(turned.y, turned.x) : vec2(0.0, 1.0);
  g = normalize(g * max(flow.x, 0.05) + up * flow.y * (k > 3.5 && k < 5.5 ? 0.3 : 0.8) + 1e-4);
  drift = t * (k > 2.5 && k < 5.5 || k > 6.5 && k < 12.5 ? vec2(0.3, -0.24) : g);
  // Where it has just come to is the brighter; and what is worn is eaten from its edge and in spots.
  lead = come < 0.999 && k > 0.5 ? exp(-max(d, 0.0) * 5.0) : 0.0;
  d -= worn * thick * (0.9 + 1.5 * noise(f * 1.9 + seed + 3.0)); e = clamp(d / thick, 0.0, 1.0);
  // Of half a ball, the side that is toward the light is the lighter; and of a block, what is uppermost.
  vec2 n_ = f / (form.y * max(come, 0.1)); float high = k > 3.5 && k < 4.5 ? 0.3 * dot(n_, vec2(-0.5, 0.75)) : 0.0;
  ${figures[figure]!}
  much = clamp(much, 0.0, 1.0) * (1.0 - 0.35 * smoothstep(0.0, 0.9, worn)) * self.w;
  gl_FragColor = vec4(tone(heat + stood.z + high) * much, much * flow.z);
}`;
  }
}
