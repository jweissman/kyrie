import { KeptLoop } from './kept-loop';
import { noise } from '../effect-shader';
import { FlameShape } from './flame-shape';

// What shines at so much heat, for every fire there is (DR-749): a red edge, orange, yellow, and a pale heart.
export const shines = `vec3 shines(float h) {
  vec3 c = mix(vec3(0.52, 0.06, 0.008), vec3(0.9, 0.19, 0.02), smoothstep(0.02, 0.28, h));
  c = mix(mix(c, vec3(1.0, 0.46, 0.07), smoothstep(0.22, 0.5, h)), vec3(1.0, 0.8, 0.34), smoothstep(0.46, 0.76, h));
  return mix(c, vec3(1.0, 0.96, 0.78), smoothstep(0.74, 1.05, h));
}`;
// The one fire (OR-14413), flat, and so as cheap on a torch as on forty who burn: a hot heart, and tongues that each
// grow, part from it, go up and go out by a time of their own, in a body that is low and uneven. The air that carries
// them is slow and wide, and quick and fine, and more the higher. About it there is a glow, and some sparks go up.
// at: in squares from the middle of its foot, up being more. form: half of how wide its foot is; how high it goes; how
// strongly it burns, by which its tongues go out one by one and it sinks; and for how long it has. turned: how far its
// top leans over the floor, east and south; how much higher the middle of its foot is than its ends; and how many
// sparks it has, and half more where it is on somebody: it is thin before the middle of them, who stand in it from
// its foot up, and whole along their sides and over them. self: two numbers of its own; how many tongues it is wide;
// and how much of it is seen.
export const flame = `${noise}${shines}
${FlameShape.program}
float one(float a, float b) { float h = max(0.3 - abs(a - b), 0.0) / 0.3; return max(a, b) + h * h * 0.075; }
// Something small that goes up out of it, in a bend, and pales.
vec3 spark(vec2 p, float i, float W, float H) {
  vec2 a = pick(floor(vec2(i * 5.0 + self.x, self.y))); float tau = form.w * (0.5 + 0.25 * a.x) + a.y, u = fract(tau);
  vec2 z = pick(vec2(floor(self.x) + i * 7.0, floor(tau))), side = vec2((z.x - 0.5) * 1.3 * W, (z.y - 0.5) * 0.9 * H);
  float was = max(0.0, u - 0.03), bend = z.x * 6.0;
  vec2 to = vec2(side.x + side.y * u + 0.1 * H * sin(u * 9.0 + bend), H * (0.3 + 1.5 * u * (1.2 - 0.4 * u)));
  vec2 from = vec2(side.x + side.y * was + 0.1 * H * sin(was * 9.0 + bend), H * (0.3 + 1.5 * was * (1.2 - 0.4 * was)));
  vec2 way = to - from; float s = clamp(dot(p - from, way) / (dot(way, way) + 1e-6), 0.0, 1.0);
  float d = length(p - from - way * s) / (0.016 + 0.01 * z.y);
  return exp(-d * d) * (0.3 + 0.7 * s) * (1.0 - u) * smoothstep(0.0, 0.1, u) * mix(vec3(1.0, 0.34, 0.05), vec3(1.0, 0.85, 0.5), clamp(1.0 - u * 1.3, 0.0, 1.0));
}
void main() {
  float W = form.x, H = form.y, strong = form.z, t = form.w, n = self.z, c = 2.0 * W / n; vec2 own = self.xy, p = at, whole = floor(own);
  p.y -= turned.z * max(0.0, 1.0 - p.x * p.x / (W * W));
  float up = max(0.0, p.y / H); p += vec2(-turned.x, turned.y) * carried(up);
  float u = p.y / H; up = max(0.0, u); vec2 w = p / c, q = p;
  p.x -= c * (0.55 * up * noise(vec2(w.x * 0.15 + own.y, w.y * 0.55 - t * 1.5 + own.x)) + 0.34 * min(1.0, up * 2.0) * noise(vec2(w.x * 0.8 + own.y, w.y * 1.25 - t * 2.9 + own.x)));
  float ragged = noise(vec2(w.x * 2.6 + own.x, w.y * 1.5 - t * 4.2 + own.y));
  // Its foot is round, and the low body runs along it that they all stand in.
  float out_ = abs(p.x) / (W * 1.04), e = sqrt(max(0.0, 1.0 - out_ * out_)), y = p.y + 0.07 * H * e;
  float low = H * e * (0.36 + 0.22 * noise(vec2(w.x * 0.9 + own.x + t * 0.3, t * 1.3 + own.y))) * mix(0.6, 1.0, strong);
  float F = y > 0.0 ? 0.85 * max(-1.0, min(1.0 - y / max(low, 0.001), 1.0 - out_)) : -0.85;
  float long_ = smoothstep(4.0, 1.0, W / H);
  // No tongue goes so far aside, nor so high, nor under its foot: most of the box is only the glow.
  bool reached = abs(p.x) < W + 0.6 * c && y > 0.0 && y < ${FlameShape.is.tongues} * H;
  ${KeptLoop.of('i', 0, 6)}
    if (!reached) { break; }
    float k = i < 3 ? 0.0 : 1.0, id = floor(p.x / c + n * 0.5 + k * 0.5) + float(i) - 1.0 - 3.0 * k;
    if (id < 0.0 || id > n - 1.0 + k) { continue; }
    vec2 r = pick(vec2(id + whole.x, k * 9.0 + whole.y));
    float tau = t * (0.95 + 0.25 * k) + (id + k * 0.5) * 0.62 + r.x * 0.2, life = fract(tau), lives = smoothstep(r.y * 0.7, r.y * 0.7 + 0.3, strong);
    vec2 z = pick(vec2(id * 3.0 + k * 17.0 + whole.x, floor(tau) + whole.y));
    float x = clamp((id + 0.5 - k * 0.5 - n * 0.5 + (z.x - 0.5) * 0.5) * c, 0.3 * c - W, W - 0.3 * c), far = x * x / (W * W);
    float most = H * (1.0 - (0.55 * long_ + 0.2) * far), off = smoothstep(0.46, 1.0, life);
    // Its foot lets go, and it goes up and is smaller.
    float foot = most * 0.95 * pow(off, 1.25), top = most * (0.66 + 0.46 * z.y) * (0.5 + 0.5 * smoothstep(0.0, 0.5, life)) * lives + H * 0.28 * off;
    float v = (y - foot) / max(top - foot, 0.02); if (v < 0.0 || v > 1.0) { continue; }
    float wide = c * (0.74 - 0.18 * k) * (1.0 - 0.55 * off) * pow(1.0 - v, 0.85) * mix(0.7, 1.0, smoothstep(0.0, 0.3, life)) * lives
      * mix(0.72 + 0.28 * sqrt(min(1.0, v * 5.0)), sqrt(min(1.0, v * 3.2)), smoothstep(0.0, 0.25, off));
    float g = max(-1.0, 1.0 - abs(p.x - x) / max(wide, 0.001)) * mix(1.0, 0.62, off);
    F = one(F, min(g, mix(1.0, 0.55, v)));
  }
  F += 0.16 * ragged * (0.35 + up) - 0.1;
  float heart = exp(-p.x * p.x / (0.64 * W * W)) * (1.0 - smoothstep(0.05, 0.7, u));
  float h = clamp(1.02 * F + 0.2 * heart - 0.2 * up - 0.1 * (1.0 - smoothstep(0.0, 0.1, u)), 0.0, 1.2);
  float much = smoothstep(0.0, 0.16, F) * smoothstep(0.0, 0.09 * H, y);
  if (fract(turned.w) > 0.0) {
    float in_ = length(vec2(at.x / (0.95 * W), max(0.0, at.y / H - 0.42) / 0.3)) + 0.3 * ragged;
    much *= 1.0 - 0.85 * smoothstep(1.0, 0.45, in_) * (1.0 - 0.5 * smoothstep(0.55, 1.0, F));
  }
  float r = length(vec2(q.x / (W + 0.38 * H), (q.y - 0.34 * H) / (0.85 * H)));
  float glow = exp(-r * r * 3.2) * 0.34 * strong * max(0.0, 1.0 - 0.75 * r);
  // Its edge is light and not ink: it adds to what is behind it more than it hides it.
  vec3 all = shines(max(h, 0.15)) * (0.85 + 0.45 * h) * much + vec3(1.0, 0.36, 0.07) * glow * (1.0 - much);
  ${KeptLoop.of('i', 0, 4)} if (float(i) < floor(turned.w)) { all += spark(q, float(i), W, H); } }
  gl_FragColor = vec4(all, much * much * 0.92) * self.w * within(at, W, H, turned);
}`;
