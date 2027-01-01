import { noise } from '../effect-shader';

// The strokes by which a meaning is told (DR-714), in the substance's own colours: how each substance strikes, and what
// is at the feet of whoever is helped or held. Told as the spells are (spell-shader). form: which it is, how far out,
// half the width of a stroke, and how high; or which way it strikes (values.ts). turned: how much of it is gone by.
const strike = `
float line_(vec2 p, vec2 a, vec2 b, float w, float ends) {
  vec2 v = b - a; float u = clamp(dot(p - a, v) / max(dot(v, v), 1e-4), 0.0, 1.0); return w * mix(1.0, ends, u) - length(p - a - v * u);
}
// Nine pieces of it, each on its own way. u: how long since, from 0 to 1.
float struck(vec2 p, float how, float L, float W, float u) {
  float far = -1.0, out_ = 1.0 - (1.0 - u) * (1.0 - u), less = 1.0 - u;
  if (how > 3.5 && how < 4.5) {
    for (int i = 0; i < 3; i++) {
      float v = clamp(u * 1.5 - float(i) * 0.22, 0.0, 1.0); far = max(far, W * 1.3 * (1.0 - v) * step(0.01, v) - abs(length(p) - L * v));
    }
    return far;
  }
  for (int i = 0; i < 9; i++) {
    float n = float(i), a = (n + seed.x) * 0.698 + 0.3 * sin(n * 7.0 + seed.y), m = fract(n * 0.618 + seed.y); vec2 to = vec2(cos(a), sin(a));
    float r = L * out_ * (0.45 + 0.55 * m);
    if (how < 0.5) {
      // Splinters, broad in the middle, which turn as they go.
      float turn = a + (m - 0.5) * 3.0 * u; vec2 v = p - to * r, x = vec2(cos(turn), sin(turn)); v = vec2(dot(v, x), dot(v, vec2(-x.y, x.x)));
      float size = L * (0.16 + 0.14 * m) * (0.35 + 0.65 * less); far = max(far, (size - abs(v.x) - abs(v.y) * 2.6) * 0.36);
    } else if (how < 1.5) {
      // Drops thrown up that fall again, each drawn out behind it, over a low crown.
      vec2 at_ = to * r * vec2(1.0, 0.6) + vec2(0.0, (1.0 + m) * L * u * less * 1.6), back = to * vec2(0.14, 0.08) * L + vec2(0.0, (less - u) * 0.2 * L);
      far = max(far, line_(p, at_, at_ - back, W * (1.1 + m) * (0.5 + 0.5 * less), 0.2));
      far = max(far, W * 0.9 * less - abs(length(p * vec2(1.0, 1.6)) - L * 0.55 * out_ * (1.0 + 0.12 * sin(atan(p.y, p.x) * 9.0))));
    } else if (how < 2.5) {
      // Sparks that go out and up, and die as they go.
      vec2 at_ = to * r * vec2(0.7, 0.35) + vec2(0.05 * sin(u * 9.0 + n * 3.0), L * out_ * (0.3 + 0.9 * m));
      far = max(far, line_(p, at_, at_ - vec2(to.x * 0.05, 0.14 * L * less + 0.02), W * (0.6 + 0.8 * m) * less, 0.25));
    } else if (how < 3.5) {
      // Small crooked arcs from place to place about them.
      vec2 b = L * vec2(cos(a + 1.1), sin(a + 1.1)) * (0.35 + 0.5 * fract(m * 3.7)), c = to * L * (0.3 + 0.6 * m), v = b - c; float s = clamp(dot(p - c, v) / dot(v, v), 0.0, 1.0);
      float off = (noise(vec2(s * 5.0 + n * 9.0, t * 2.2 + n)) + 0.5 * noise(vec2(s * 13.0 + n * 5.0, t * 3.1))) * 0.24 * L * sin(s * 3.1416);
      if (mod(n, 2.0) < 0.5) { far = max(far, W * 0.75 * less - abs(dot(p - c, normalize(vec2(-v.y, v.x))) - off) * 0.8 - 9.0 * (abs(dot(p - c, v) / dot(v, v) - s))); }
    } else if (how < 5.5) {
      // Hooks that curl away as they rise.
      if (i < 5) { vec2 c = to * r * vec2(0.75, 0.4) + vec2(0.0, L * 0.7 * u * (0.5 + m)), v = p - c; float R = L * (0.1 + 0.16 * m), b = atan(v.y, v.x) + u * 3.0 + a, s = fract(b / 6.2831853);
        far = max(far, W * 1.2 * less * smoothstep(0.0, 0.3, s) * step(s, 0.72) - abs(length(v) - R * (1.25 - 0.6 * s))); }
    } else if (how < 6.5) {
      // Long strokes that sweep round them.
      if (i < 6) { float R = L * (0.35 + 0.65 * m) * (0.6 + 0.4 * out_), s = fract((atan(p.y * 1.5, p.x) - u * 4.0 - n) / 6.2831853);
        far = max(far, W * 1.1 * less * sin(min(s / 0.3, 1.0) * 3.1416) - abs(length(p * vec2(1.0, 1.5)) - R)); }
    } else if (how < 7.5) {
      // Thorns that stand up out of the floor and go down again.
      float h = L * (0.4 + 0.5 * m) * sin(min(1.0, u * 1.25) * 3.1416); vec2 c = to * L * vec2(0.55, 0.3) * (0.5 + 0.5 * m) - vec2(0.0, 0.35 * L);
      far = max(far, line_(p, c, c + vec2(to.x * 0.16, 1.0) * h, W * 2.0 * min(1.0, h * 4.0), 0.02));
    } else {
      // Rays from their middle.
      far = max(far, line_(p, to * r * 0.55, to * (r + L * 0.42 * less * m), W * 1.3 * less, 0.1));
    }
  }
  return far;
}`;
const feet = `
// What is at somebody's feet: a whole ring, and strokes that rise from it; blades that close.
float feet(vec2 p, float k, float L, float W) {
  float r = length(p), turn = atan(p.y, p.x) / 6.2831853, far;
  if (k < 11.5) {
    far = W - abs(r - L);
    for (int i = 0; i < 6; i++) {
      float n = float(i), u = fract(t * 0.55 + n * 0.381); vec2 o = L * vec2(cos(n * 1.0472 + 0.5), sin(n * 1.0472 + 0.5));
      vec2 v = p - o - vec2(0.0, u * form.w); v.y -= clamp(v.y, 0.0, 0.24); far = max(far, W * 1.1 * sin(u * 3.14159) - length(v));
    }
    return far;
  }
  float u = fract(turn * 5.0 - t * 0.28);
  return u > 0.86 ? -1.0 : W * 1.5 * smoothstep(0.0, 0.5, u) - abs(r - L * (1.28 - 0.5 * u));
}`;
export const strokeShader = `${noise}
uniform vec4 colours[4]; vec2 seed; float t;
${strike}
${feet}
void main() {
  t = self.z; seed = self.xy; float d = form.x < 10.5 ? struck(at, form.w, form.y, form.z, turned.z) : feet(at, form.x, form.y, form.z);
  float much = smoothstep(-0.012, 0.02, d) * self.w, h = 0.5 + 0.5 * clamp(d / form.z, 0.0, 1.0) + stood.z;
  vec3 c = mix(mix(colours[0].rgb, colours[1].rgb, smoothstep(0.0, 0.3, h)), colours[2].rgb, smoothstep(0.25, 0.62, h));
  c = mix(c, colours[3].rgb, smoothstep(0.6, 1.0, h)); gl_FragColor = vec4(c * much, much * 0.6);
}`;
