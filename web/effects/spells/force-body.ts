// The pictures of magic that is a force and no fire (DR-717), and of whatever small thing flies off a blow.

// A missile of magic, flying to the right (at.x is 1 at its tip): a blade of warm white light in a rim of violet, with
// two barbs swept back. form: how much of it there is.
export const forceDart = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
void main() {
  float x = at.x, y = abs(at.y);
  // The blade: widest a little before its middle, drawn out to a point before and behind.
  float wide = x > 0.2 ? 0.44 * pow(max(0.0, (0.9 - x) / 0.7), 0.75) : 0.44 * pow(max(0.0, (x + 0.95) / 1.15), 1.5);
  float blade = wide - y;
  vec2 b = vec2(x - 0.28, y - 0.1); float s = clamp(-dot(b, vec2(0.83, -0.56)), 0.0, 0.85);
  float barb = 0.1 * (1.0 - s / 0.85) - length((b + vec2(0.83, -0.56) * s) * vec2(0.45, 1.0));
  float d = max(blade, barb), heart = smoothstep(0.05, 0.24, blade), body = smoothstep(-0.03, 0.06, d);
  float glow = exp(-dot(at * vec2(1.3, 1.5), at * vec2(1.3, 1.5)) * 2.4) * 0.42 * smoothstep(1.0, 0.7, max(abs(x), y));
  vec3 rim = mix(vec3(0.34, 0.13, 0.92), vec3(0.68, 0.46, 1.0), smoothstep(0.0, 0.16, d));
  vec3 c = mix(rim, vec3(1.0, 0.95, 0.87), heart);
  float a = body * 0.96;
  gl_FragColor = vec4(c * a + vec3(0.42, 0.2, 1.0) * glow * (1.0 - a), a + glow * 0.22 * (1.0 - a)) * form.x;
}`;

// What it has flown through, as a ribbon along its own way: at.x across it, at.y from 0 at its end to 1 at the head.
// Two threads are twined about a third. form: how much of it there is; how far it has come, which the twining goes by;
// and how long the ribbon is.
export const forceTrail = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
float thread(float d, float w) { return exp(-d * d / (w * w)); }
void main() {
  float s = at.y, turn = (form.y - (1.0 - s) * form.z) * 3.4, wide = 0.55 * (1.0 - 0.35 * s);
  float one = thread(at.x - sin(turn) * wide, 0.13), two = thread(at.x + sin(turn) * wide, 0.13);
  float mid = thread(at.x, 0.1 + 0.16 * s), much = s * s * form.x;
  vec3 c = vec3(0.45, 0.22, 1.0) * (one * (0.6 + 0.4 * cos(turn)) + two * (0.6 - 0.4 * cos(turn)))
    + mix(vec3(0.5, 0.28, 1.0), vec3(1.0, 0.9, 0.86), smoothstep(0.35, 1.0, s)) * mid;
  gl_FragColor = vec4(c, 0.3 * (one + two + mid)) * much;
}`;

// Where it breaks upon somebody: shards of light that stand out of the place, toward where it came from (at.x is
// positive that way), long and short, and are gone from the root outward. It is never a ring. form: how far through it
// is, from 0 to 1. self: two numbers of its own.
export const forceSplash = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
float any(float n) { return fract(sin(n * 12.9898 + self.x * 3.17) * 43758.5453); }
void main() {
  float u = form.x, grown = 1.0 - pow(1.0 - u, 3.0), all = 0.0, hot = 0.0;
  for (int i = 0; i < 7; i++) {
    float n = float(i), turn = (n / 3.0 - 1.0) * 1.2 + (any(n) - 0.5) * 0.42,
      far = (0.4 + 0.55 * any(n + 9.0)) * (1.0 - 0.3 * abs(turn));
    vec2 w = vec2(cos(turn), sin(turn)); float l = dot(at, w), p = abs(at.y * w.x - at.x * w.y);
    float tip = far * (0.25 + 0.75 * grown), root = far * 0.9 * smoothstep(0.25, 1.0, u),
      s = (l - root) / max(0.02, tip - root);
    float wide = (0.03 + 0.05 * any(n + 21.0)) * (1.0 - 0.6 * u) * smoothstep(0.0, 0.25, s) * (1.0 - s);
    float d = s > 0.0 && s < 1.0 ? smoothstep(wide, wide * 0.35, p) : 0.0;
    all = max(all, d); hot = max(hot, d * smoothstep(wide * 0.6, 0.0, p));
  }
  // The heart of it lies flat against whoever it met.
  vec2 q = at * vec2(3.6, 1.9); float heart = exp(-dot(q, q) * (1.6 + 5.0 * u)) * pow(1.0 - u, 1.5);
  float glow = exp(-dot(at, at) * 5.0) * 0.4 * (1.0 - u) * (1.0 - u), much = max(all * (1.0 - u * u), heart);
  vec3 c = mix(vec3(0.5, 0.26, 1.0), vec3(1.0, 0.94, 0.86), clamp(hot + heart * 1.3 - 0.4 * u, 0.0, 1.0));
  gl_FragColor = vec4(c * much + vec3(0.42, 0.2, 1.0) * glow * (1.0 - much),
    much * 0.9 + glow * 0.25) * smoothstep(1.0, 0.85, length(at));
}`;

// Something small that flies or lies: a shard, brightest at its heart where it shines, and plain matter where it does
// not. form: how much of it there is; whether it shines; how many times longer than wide it is. turned, self: its
// colour, and its heart's.
export const bit = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
void main() {
  float x = at.x * form.z, end = form.z - 1.0, p = length(vec2(max(0.0, abs(x) - end),
    at.y / mix(0.35, 1.0, at.x * 0.5 + 0.5)));
  float body = smoothstep(0.95, 0.6, p), heart = smoothstep(0.55, 0.1, p) * form.y,
    tail = mix(1.0, smoothstep(-1.1, 0.6, at.x), form.y);
  vec3 c = mix(turned.rgb, self.rgb, form.y > 0.5 ? heart : smoothstep(0.4, -0.5, at.y));
  float a = body * tail * form.x;
  gl_FragColor = vec4(c * a, a * mix(0.95, 0.6, form.y));
}`;

// The way that a blade has gone, as a ribbon along it: at.x across it, at.y from 0 at its end to 1 at the blade. It is
// sharp along its outer side and thins to nothing within, with fine lines in it, as of the air parted. form: how much
// of it there is; on which side the outer one is; whether it is a great one; and how long since it landed.
export const steelCut = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
void main() {
  // A crescent: it comes to a point at either end, where the blade is now and where it was.
  float o = at.x * form.y * 0.5 + 0.5, s = at.y, ends = smoothstep(1.0, 0.72, s);
  float thin = (1.0 - pow(1.0 - s, 2.2)) * pow(ends, 0.6);
  // The band is the narrower the further behind the blade, and keeps to its outer side.
  float in_ = (1.0 - o) / max(0.05, thin), body = smoothstep(1.0, 0.1, in_) * smoothstep(0.0, 0.04, 1.0 - o + 0.02);
  float edge = smoothstep(0.16, 0.0, in_) * smoothstep(0.0, 0.03, 1.0 - o + 0.015);
  float lines = 0.72 + 0.28 * sin(in_ * 26.0 + sin(in_ * 9.0) * 2.0), much = form.x * pow(s, 1.35) * smoothstep(1.0, 0.94, s);
  float head = smoothstep(0.6, 0.9, s) * body;
  vec3 c = mix(vec3(0.62, 0.72, 0.88), vec3(1.0, 0.97, 0.9), clamp(edge + head * 0.7, 0.0, 1.0));
  c = mix(c, vec3(1.0, 0.86, 0.62), form.z * 0.45 * (1.0 - edge));
  float a = (body * lines * mix(0.05, 0.42, form.z) + edge * mix(0.6, 0.75, form.z) + head * mix(0.08, 0.35, form.z)) * much;
  gl_FragColor = vec4(c * min(a * 1.15, 1.0), min(a, 1.0) * 0.55);
}`;
