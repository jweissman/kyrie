import { KeptLoop } from './kept-loop';
import { noise } from '../effect-shader';

// The pictures of a bolt (DR-758, OR-14434): one body for every bolt there is, whose shape is its parts and no name.

// A bolt, flying to the right, in parts of how large it is: a ball of light with a hot heart and a soft edge. form:
// how much it goes through, which draws it out into a lens, sharp before and behind; how fast it is, which draws it out
// behind; how far its beads stand from its middle where it will part, two of them, or four where that is less than 0;
// and how hard it bursts, which is its heart. turned: its colour; and how much of it there is. self: that of its heart;
// and how far its beads have turned about one another. stood: how far its box goes behind it, before it and to either
// side.
export const bolt = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
// One ball there, of that size: how much of it there is, of its heart, of its glow, and how far within it.
vec4 ball(vec2 p, float size) {
  p /= size; float lens = min(form.x, 1.0), fast = form.y, y = abs(p.y);
  float fore = 1.0 + 0.55 * form.x, back = fore * (1.0 + 0.75 * fast), wide = 1.0 / (1.0 + 0.22 * form.x);
  float x = p.x / (p.x > 0.0 ? fore : back), over = max(0.0, 1.0 - x * x);
  // Round where it is a ball, and pointed where it is a lens, or is drawn out behind.
  float sharp = p.x > 0.0 ? lens : max(lens, min(fast, 1.0));
  float edge = wide * pow(over, 0.5 + 0.6 * sharp + 0.1 * fast * sharp), far = length(vec2(x, y / wide));
  float d = mix(wide * (1.0 - far), edge - y, sharp), body = smoothstep(0.0, 0.3, d), hot = 0.38 + 0.13 * form.w;
  return vec4(body, smoothstep(hot + 0.16, hot - 0.16, far) * body, exp(-far * far * 1.5), d);
}
void main() {
  vec2 p = vec2(mix(-stood.x, stood.y, at.x * 0.5 + 0.5), at.y * stood.z); float off = abs(form.z);
  vec4 b;
  if (off == 0.0) { b = ball(p, 1.0); } else {
    vec2 a = vec2(cos(self.w), sin(self.w)) * off; float size = form.z > 0.0 ? 0.7 : 0.52;
    b = max(ball(p - a, size), ball(p + a, size));
    if (form.z < 0.0) { a = vec2(-a.y, a.x); b = max(b, max(ball(p - a, size), ball(p + a, size))); }
  }
  float glow = b.z * (0.5 + 0.12 * form.w) * smoothstep(1.0, 0.72, max(abs(at.x), abs(at.y)));
  vec3 rim = mix(turned.rgb * 0.8, mix(turned.rgb, self.rgb, 0.35), smoothstep(0.05, 0.55, b.w));
  vec3 c = mix(rim, mix(self.rgb, vec3(1.0, 0.98, 0.9), 0.4 * min(form.w, 1.0)), b.y);
  gl_FragColor = vec4(c * b.x + turned.rgb * glow * (1.0 - b.x), b.x * 0.96 + glow * 0.25 * (1.0 - b.x)) * turned.w;
}`;

// Where it has lately been, as a ribbon along its own way: at.x across it, at.y from 0 at its end to 1 at the bolt.
// form: how much of it there is. turned, self: its colour, and its heart's.
export const boltTail = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
void main() {
  float s = at.y, d = at.x / (0.25 + 0.75 * s), line = exp(-d * d * 5.0), much = s * s * smoothstep(1.0, 0.65, s) * form.x;
  gl_FragColor = vec4(mix(turned.rgb, self.rgb, 0.55 * s * line) * line, 0.35 * line) * much;
}`;

// Where it bursts upon somebody, or upon nothing, its way being to the right: a small white heart, and thin slivers of
// light that leave it along that way and are gone from their roots outward. form: how far through it is, from 0 to 1;
// how wide they are strewn, in parts of a half turn; how far to either side of its way they go, where it parts; and how
// hard it bursts, which is a thin shell of light as far out as it reaches. turned, self: as of the bolt. stood: two
// numbers of its own.
export const boltBurst = `${noise}
uniform vec4 day;
float any(float n) { return fract(sin(n * 12.9898 + stood.x * 3.17 + stood.y) * 43758.5453); }
void main() {
  float u = form.x, r = length(at); if (r > 1.0) { gl_FragColor = vec4(0.0); return; }
  float grown = 1.0 - pow(1.0 - u, 3.0), all = 0.0, hot = 0.0;
  ${KeptLoop.of('i', 0, 10)}
    float n = float(i), part = n / 9.0 * 2.0 - 1.0, turn = (part + (any(n) - 0.5) * 0.2) * form.y * 3.14159;
    if (form.z > 0.0) { turn = turn * 0.4 + (mod(n, 2.0) < 0.5 ? form.z : -form.z); }
    vec2 w = vec2(cos(turn), sin(turn)); float l = dot(at, w), q = abs(at.y * w.x - at.x * w.y);
    float far = 0.45 + 0.5 * any(n + 9.0), tip = far * (0.3 + 0.7 * grown), root = far * 0.95 * smoothstep(0.1, 1.0, u);
    float s = (l - root) / max(0.02, tip - root), wide = (0.035 + 0.035 * any(n + 21.0)) * (1.0 + 0.6 * day.x) * smoothstep(0.0, 0.4, s) * (1.0 - s);
    float d = s > 0.0 && s < 1.0 ? smoothstep(wide, wide * 0.3, q) : 0.0;
    all = max(all, d); hot = max(hot, d * smoothstep(wide * 0.7, 0.0, q));
  }
  float less = (1.0 - u) * (1.0 - u), heart = exp(-r * r * (22.0 - 9.0 * min(form.w, 1.0) + 60.0 * u)) * (1.0 - u);
  float lump = form.w > 0.0 ? noise(at * 2.6 + stood.xy) : 0.0, out_ = (0.35 + 0.56 * grown) * (1.0 + 0.07 * lump), in_ = smoothstep(out_, out_ - 0.14, r);
  float thin = in_ * (0.1 + 0.9 * pow(min(1.0, r / out_), 3.0)) * (0.75 + 0.4 * lump) * min(form.w, 1.0) * less;
  float glow = exp(-r * r * 7.0) * less * 0.5, much = max(all * (1.0 - u * u), heart);
  vec3 c = mix(mix(turned.rgb, self.rgb, 0.3), self.rgb, clamp(hot + heart * 1.4 - 0.3 * u, 0.0, 1.0));
  // By day it is of its own deep colour, and hides what is under it.
  c = mix(c, turned.rgb * 0.8, day.x * (1.0 - clamp(hot + heart * 1.4, 0.0, 1.0))); glow *= 1.0 + 0.8 * day.x;
  gl_FragColor = vec4(c * much + turned.rgb * (glow + 0.7 * thin) * (1.0 - much), 0.9 * much + (mix(0.2, 0.7, day.x) * glow + 0.3 * thin) * (1.0 - much));
}`;

// What a heavy one drives out along the floor as it bursts: dust and a little light, low and thick, and gone at once.
// form: how far through that is; and how heavy it was. turned, self, stood: as of what stays.
export const boltHeavy = `${noise}
void main() {
  vec2 f = vec2(at.x, at.y / 0.62) / stood.z; float u = form.x, r = length(f), grown = 1.0 - pow(1.0 - u, 2.5);
  float lump = noise(f * 3.0 + stood.xy), rim = 0.25 + 0.58 * grown + 0.05 * lump, d = (r - rim) / (0.17 * (1.0 - 0.5 * u));
  float band = exp(-d * d) * (0.65 + 0.35 * lump) * (1.0 - u) * form.y * smoothstep(1.0, 0.9, r);
  gl_FragColor = vec4(mix(turned.rgb, vec3(0.3, 0.27, 0.25), 0.35) * band * 0.75, band * 0.6);
}`;

// What stays where one has ended: a little of its light on the floor, which seethes there and sinks. form: how much of
// it there is; and for how long it has been there. turned, self: as of the bolt. stood: as of its burst.
export const boltLeft = `${noise}
void main() {
  vec2 f = vec2(at.x, at.y / 0.62) / stood.z; float r = length(f), t = form.y;
  float slow = noise(f * 2.2 + stood.xy + vec2(0.0, 0.25 * t)), n = slow + 0.5 * noise(f * 4.6 - stood.xy - vec2(0.3 * t, 0.0));
  float much = 0.72 * form.x, edge = 0.82 + 0.16 * slow, body = smoothstep(edge, edge - 0.3, r);
  float vein = smoothstep(0.16, 0.0, abs(n)) * body, heart = exp(-r * r * 4.0);
  vec3 c = turned.rgb * (0.26 * body + 0.4 * heart) + mix(turned.rgb, self.rgb, 0.3) * vein * 0.45;
  gl_FragColor = vec4(c, 0.34 * body + 0.2 * vein) * much;
}`;
