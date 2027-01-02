import { noise } from '../effect-shader';
import { shines } from './flame-body';

// The nova (DR-750, OR-14414): one sphere that stands on the floor and grows, seen in the round as two shells, the one
// beyond those who are in it and the one before them, and what it leaves on the stones. Its skin is of force; and fire,
// cold or lightning is in the skin itself, two of them each in its own parts of it.
// at: in squares from its middle on the floor, up being more. form: how far out it is; for how long it has gone; which
// shell, 1 before and -1 beyond, and 0 the floor; and how much of it is seen. turned: how much of its skin is fire, is
// cold and is lightning. self, stood, and the last of turned: how far out it is stopped by a wall, in sixteen ways
// about, from the right and on to whoever looks, two of them in each number (Nova.packed).
export const nova = `${noise}${shines}
vec4 near(float a, vec4 k) { vec4 u = abs(a - k); return max(1.0 - min(u, 16.0 - u), 0.0); }
float stops(vec2 way) {
  float a = mod(atan(way.y, way.x) / 0.3926991 + 16.0, 16.0); vec4 k = vec4(0.0, 2.0, 4.0, 6.0), m = vec4(stood.xyz, turned.w);
  vec4 one = floor((self + 0.5) / 128.0), two = floor((m + 0.5) / 128.0);
  return 0.125 * (dot(near(a, k), one) + dot(near(a, k + 1.0), self - 128.0 * one) + dot(near(a, k + 8.0), two)
    + dot(near(a, k + 9.0), m - 128.0 * two));
}
// How much of the skin there is of each: two of them lie in wide bands that wind about it.
vec3 skins(float n) {
  vec3 of = turned.xyz; float m = smoothstep(-0.3, 0.3, n);
  return of.x + of.y + of.z < 1.5 ? of : of * vec3(m, of.x > 0.5 ? 1.0 - m : m, 1.0 - m);
}
vec4 ground(float R, float t) {
  vec2 f = vec2(at.x, -at.y / 0.62); float d = length(f), wall = stops(f);
  if (d > min(R, wall + 0.1)) { return vec4(0.0); }
  float torn = cloud(f * 0.9), edge = smoothstep(R, R * 0.72, d) * smoothstep(0.2, 1.1, d); vec3 k = skins(noise(f * 0.35 + 3.0));
  float plain = 1.0 - max(k.x, max(k.y, k.z)), fresh = form.w;
  float coals = smoothstep(0.25, 1.1, torn + 1.2 * fresh - 0.5) * k.x, rime = smoothstep(0.1, 0.9, 0.5 * shards(f * 1.7) + 0.5 * torn + 0.3) * k.y;
  float vein = smoothstep(0.1, 0.0, abs(noise(f * 1.3 + 0.7 * noise(f * 3.0)))) * k.z, dust = smoothstep(0.0, 1.2, torn) * 0.14 * plain;
  vec4 c = vec4(0.0, 0.0, 0.0, 0.34 * k.x * smoothstep(-0.4, 0.8, torn));
  c += vec4(shines(0.3 + 0.45 * coals * fresh), 0.3) * coals * 0.55 * fresh + vec4(0.6, 0.78, 0.92, 0.75) * rime * 0.4;
  c += vec4(0.5, 0.66, 1.0, 0.2) * vein * 0.38 * fresh + vec4(0.44, 0.3, 0.8, 0.3) * dust;
  return c * edge * min(1.0, fresh * 1.6);
}
void main() {
  float R = form.x, t = form.y, side = form.z;
  if (side == 0.0) { gl_FragColor = ground(R, t); return; }
  vec2 p = at / R; float r = length(p); gl_FragColor = vec4(0.0);
  if (r > 1.0) { return; }
  // The eye looks down on the floor as much as a ring there is flattened. x, z: over the floor; y: up.
  float n = sqrt(1.0 - r * r) * side; vec3 w = vec3(p.x, 0.785 * p.y + 0.62 * n, 0.785 * n - 0.62 * p.y);
  if (w.y < -0.02) { return; }
  float off = length(w.xz), wall = stops(w.xz), out_ = R * off;
  float kept = smoothstep(wall + 0.3, wall - 0.25, out_), pressed = wall < R ? exp(-max(0.0, wall - out_) * 2.2) : 0.0;
  if (kept <= 0.0) { return; }
  // Its skin is as fine on a large one as on a small one, and streams up and out as it goes.
  // It is laid on it as it is seen, so that it is drawn together toward the edge and smeared nowhere.
  float fine = 0.55 + 0.16 * R; vec2 a = p * (asin(min(r, 1.0)) / max(r, 0.02)) * fine * 1.2 + side * 5.0, b = a.yx * vec2(1.0, -1.0) + 13.0;
  float slow = noise(a * 1.1 - vec2(0.0, t * 1.1)), quick = noise(b * 2.6 + vec2(0.9 * slow, -t * 2.3)), foot = exp(-max(0.0, w.y) * R * 1.5);
  float face = 1.0 - abs(n), rim = pow(face, 3.2), line = smoothstep(0.2, 0.0, abs(slow + 0.45 * quick)) * (0.25 + 0.75 * face);
  vec3 k = skins(noise(w.xz * 1.3 + w.y * 0.9 + 0.35 * t) + 0.35 * slow);
  float plain = 1.0 - 0.72 * max(k.x, max(k.y, k.z)), much = (0.07 + 0.78 * rim + 0.34 * line + 0.5 * foot * (0.7 + 0.4 * quick)) * plain;
  vec4 c = vec4(mix(vec3(0.4, 0.2, 1.0), vec3(0.93, 0.86, 1.0), clamp(1.15 * rim + 0.6 * line * face + 0.35 * foot, 0.0, 1.0)), 0.5) * much;
  if (k.x > 0.0) {
    // Flames stand all along its foot and lick up over it, and what is over them is thin and red.
    float up = w.y * R; vec2 f = vec2(a.x * 3.4 + 0.5 * slow, up * 0.85 - t * 4.2); float torn = noise(f) + 0.55 * noise(f * vec2(2.3, 1.9) + 5.0);
    float h = 0.86 - up * 0.34 + 0.95 * torn, lit = smoothstep(0.16, 0.42, h) * (0.5 + 0.5 * face + 0.45 * foot);
    c += vec4(shines(clamp(h * 0.62, 0.0, 0.98)), 0.8) * min(lit, 1.0) * k.x + vec4(0.95, 0.24, 0.03, 0.2) * (rim * 1.1 + 0.07) * (1.0 - min(lit, 1.0)) * k.x;
  }
  if (k.y > 0.0) {
    // Plates of ice with pale seams, which grow thick at its edge and its foot.
    float ice = shards(a * 1.5 + 0.2 * slow), seam = smoothstep(0.3, 0.95, ice), thick = clamp(0.2 + 0.75 * rim + 0.6 * foot, 0.0, 1.0);
    float frost = smoothstep(0.2, 1.0, 0.5 * noise(b * 5.0) + thick);
    c += (vec4(0.5, 0.76, 0.95, 0.6) * (0.16 + 0.5 * frost * thick) + vec4(0.9, 0.97, 1.0, 0.7) * seam * (0.22 + 0.62 * thick)) * k.y;
  }
  if (k.z > 0.0) {
    // It runs over the skin in thin crooked lines, each with a glow, and wanders and never blinks.
    vec2 q = a * 1.5 + vec2(t * 0.9, -t * 0.5); float bent = 0.42 * noise(q * 2.4 + t) + 0.2 * noise(q * 6.0 - t), one = abs(noise(q) + bent), two = abs(noise(q * 1.7 + 11.0) - bent);
    float near = min(one, two * 1.3), arc = smoothstep(0.075, 0.015, near), glow = exp(-near * 7.0);
    c += (vec4(0.94, 0.97, 1.0, 0.85) * arc + vec4(0.25, 0.42, 1.0, 0.12) * glow * 0.75) * (0.2 + 0.85 * face) * k.z;
  }
  c += vec4(0.55, 0.42, 0.95, 0.3) * pressed * 0.5 * plain;
  // Whoever looks sees through the shell before them; the one beyond is fainter, as it is further.
  float seen = side > 0.0 ? 0.55 + 0.45 * max(face, foot) : 0.62;
  c *= kept * seen * form.w * smoothstep(-0.02, 0.01, w.y) * smoothstep(1.0, 0.985, r);
  gl_FragColor = vec4(c.rgb, min(c.a, 0.92));
}`;
