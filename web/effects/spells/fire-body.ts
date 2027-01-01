import { noise } from '../effect-shader';

// Fire as a body in the round (DR-717): the card goes through it from the near side to the far one, and at each step
// asks how much of it there is there and how hot it is. What is hot shines; what has cooled is smoke, which is lit from
// above, shades itself, and hides what is behind it. So it has lobes, cracks that glow, and a side away from the light.
// The eye looks along the floor and down it alike: a thing so high is so much further up the screen.
// at: where on the screen from where it stands, in squares, up being more. form: which body it is (bodies), its size,
// how long it is, how hot. turned: the way it goes on the screen, how much of it is eaten away, how thick it is.
// self: two numbers of its own, how far it has flowed, and how strongly it is seen. stood: how high its middle is, how
// much taller than wide it is, and how far from the eye.
export const bodies = { blast: 0, comet: 1, flame: 2, smoke: 3 } as const;
export const steps = 44;
export const fireBody = `${noise}
const vec3 above = vec3(-0.42, 0.3, 0.86);
float solid(vec3 p) {
  float z = floor(p.z), f = p.z - z; f = f * f * (3.0 - 2.0 * f); vec2 a = vec2(37.0, 17.0);
  return mix(noise(p.xy + z * a), noise(p.xy + (z + 1.0) * a), f);
}
// Lobes, as of a cloud that boils: round outward, and cut in between.
float lobes(vec3 p) { return 1.0 - 1.5 * abs(solid(p)) - 0.75 * abs(solid(p * 2.1 + 5.0)) - 0.4 * abs(solid(p * 4.3 + 11.0)); }
float rags(vec3 p) { return solid(p) + 0.55 * solid(p * 2.2 + 3.0) + 0.3 * solid(p * 4.6 + 9.0); }
// How far inside it a place is, in parts of its size.
float inside(vec3 p) {
  float k = form.x, R = form.y, L = form.z, flow = self.z; vec3 own = vec3(self.xy, self.x + self.y);
  if (k < 0.5) {
    vec3 q = (p - vec3(0.0, 0.0, stood.x)) / vec3(R, R, R * stood.y); float r = length(q);
    // What is seen lies along the floor and up alike, and so is made the finer that way, or its lobes are drawn out.
    vec3 b = q * vec3(2.2, 3.3, 3.0) + own - vec3(0.0, 0.0, flow) - q / (r + 0.3) * flow * 0.55;
    return 1.0 - r + 0.46 * (lobes(b) - 0.3) + 0.07 * solid(b * 7.0) - turned.z;
  }
  if (k < 1.5) {
    vec2 w = turned.xy; vec3 a = vec3(w.x, -w.y * 0.5, w.y * 0.5) / sqrt(w.x * w.x + w.y * w.y * 0.5 + 1e-4);
    float u = -dot(p, a), s = clamp(u / L, 0.0, 1.0); vec3 off = p + a * clamp(u, 0.0, L);
    float wide = R * mix(1.0, 0.42, smoothstep(0.0, 0.5, s));
    return (wide - length(off)) / R + (0.2 + 1.15 * s) * rags(p / R * vec3(0.8, 1.15, 1.15) + own + a * flow) - turned.z - s * s * 0.2;
  }
  float u = p.z / L, sway = solid(vec3(own.x, p.z * 1.3 / R * 0.4 - flow, own.y)) * u;
  vec2 o = (p.xy - vec2(sway, sway * 0.5) * (k < 2.5 ? R * 0.8 : R * 1.6)) / R;
  if (k < 2.5) {
    // Each side of it goes up to a height of its own, and so it has tongues, which part from it as they go.
    float high = 0.5 + 0.95 * solid(vec3(o * 1.55, flow * 0.42) + own) + 0.3 * solid(vec3(o * 3.4, flow * 0.8) + own), v = u / max(0.2, high);
    return (1.0 - 0.3 * v) * sqrt(clamp(1.0 - v, 0.0, 1.0)) - length(o) - 0.08
      + (0.22 + 0.9 * v) * rags(vec3(p.xy / R * vec2(1.0, 1.4), p.z / R * 0.62 - flow) + own) - turned.z - max(0.0, v - 1.0) * 2.0;
  }
  return (0.45 + 0.9 * u) - length(o) + 0.8 * (lobes(vec3(p.xy / R * vec2(0.75, 1.1), p.z / R * 0.8 - flow) + own) - 0.3) - turned.z
    - 1.4 * smoothstep(0.45, 1.0, u) - smoothstep(0.1, 0.0, u);
}
// What shines at so much heat: from a dull red to a pale yellow, and never white.
vec3 shines(float h) {
  vec3 c = mix(vec3(0.16, 0.012, 0.003), vec3(0.82, 0.13, 0.02), smoothstep(0.08, 0.36, h));
  c = mix(c, vec3(1.0, 0.43, 0.07), smoothstep(0.3, 0.6, h));
  return mix(c, vec3(1.0, 0.86, 0.5), smoothstep(0.58, 1.0, h));
}
void main() {
  float k = form.x, R = form.y, heat = form.w, thick = turned.w, far = k < 0.5 ? R * 1.1 : R * 1.5;
  float mid = k < 0.5 ? stood.x - at.y * 0.5 : k < 1.5 ? 0.0 : k < 2.5 ? -at.y * 0.5 + R : 0.0;
  float each = 2.0 * far / ${steps}.0, left = 1.0, from = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
  vec3 c = vec3(0.0);
  for (int i = 0; i < ${steps}; i++) {
    float s = mid + far - (float(i) + from) * each; vec3 p = vec3(at.x, -at.y * 0.5 + s, at.y * 0.5 + s);
    if (k > 0.5 && k < 1.5) { p = vec3(at.x, -at.y * 0.5 + s, at.y * 0.5 + s); }
    else if (p.z < 0.0) { break; }
    float d = inside(p); if (d <= 0.0) { continue; }
    float much = smoothstep(0.0, k < 0.5 ? 0.09 : k < 2.5 ? 0.2 : 0.9, d) * thick, a = 1.0 - exp(-much * each * 6.0 / max(R, 0.18));
    // The deeper the hotter, and so the cracks glow and the crust of it goes dark first.
    float h = k > 2.5 ? 0.0 : clamp(heat * (k < 0.5 ? mix(-0.06, 0.34, clamp(heat, 0.0, 1.0)) + 1.5 * d : 0.3 + 1.1 * d), 0.0, 1.0);
    if (k > 0.5 && k < 1.5) { h *= 1.0 - 0.62 * smoothstep(0.0, 0.9, -dot(p, vec3(turned.x, -turned.y * 0.5, turned.y * 0.5)) / form.z); }
    if (k > 1.5 && k < 2.5) { h *= 1.15 - 0.75 * p.z / form.z; }
    float shade = smoothstep(-0.1, 0.55, d - inside(p + above * R * 0.34)), low = k < 0.5 ? clamp(1.0 - p.z / (R * 1.6), 0.0, 1.0) : 0.2;
    vec3 smoke = vec3(0.045, 0.042, 0.05) + vec3(0.25, 0.235, 0.25) * shade * shade + vec3(0.6, 0.17, 0.035) * heat * low * (1.0 - 0.5 * shade);
    vec3 own = mix(smoke, shines(h) * (0.75 + 0.75 * h), smoothstep(0.1, 0.34, h));
    c += own * a * left; left *= 1.0 - a; if (left < 0.02) { break; }
  }
  gl_FragColor = vec4(c, 1.0 - left) * self.w;
}`;

// What lies on the floor of it. form: 0, a scorch with embers in it, or 1, the air that it drives before it; how far out
// that is; how hot the embers are; how dark it is.
export const fireFloor = `${noise}
vec3 shines(float h) {
  return mix(mix(vec3(0.2, 0.02, 0.0), vec3(0.95, 0.24, 0.03), smoothstep(0.1, 0.55, h)), vec3(1.0, 0.72, 0.3), smoothstep(0.55, 1.0, h));
}
void main() {
  float R = form.y, r = length(at) / R, a = atan(at.y, at.x);
  vec2 own = self.xy;
  if (form.x < 0.5) {
    // Rays of soot, longer and shorter, and a middle that is burnt clean.
    float ray = noise(vec2(cos(a), sin(a)) * 3.1 + own) * 0.5 + noise(vec2(cos(a), sin(a)) * 9.0 + own + 9.0) * 0.28;
    float grain = cloud(at * 1.9 + own), edge = 0.86 + 0.36 * ray + 0.1 * grain;
    float soot = smoothstep(edge, edge * 0.3, r) * (0.72 + 0.28 * grain);
    float crack = 1.0 - smoothstep(0.0, 0.16, 0.62 * abs(noise(at * 1.9 + own + 31.0) + 0.35 * noise(at * 4.7 + own)) + 0.08 * (noise(at * 7.0 + own) + 0.6));
    float fleck = smoothstep(0.52, 0.86, noise(at * 6.3 + own + 3.0) + 0.25 * noise(at * 13.0 + own));
    float live = form.z * (0.75 + 0.25 * noise(vec2(self.z * 1.2, 0.0) + floor(at * 2.0) * 7.3));
    float h = max(crack * 0.85, fleck) * smoothstep(edge * 0.95, edge * 0.15, r) * live;
    gl_FragColor = vec4(shines(h) * smoothstep(0.06, 0.4, h), clamp(soot * form.w, 0.0, 0.9)) * self.w;
  } else {
    float w = 0.05 + 0.1 * form.z, ring = exp(-pow((r - 1.0 - 0.035 * noise(vec2(a * 5.0, 0.0) + own)) / w, 2.0));
    float much = ring * (0.55 + 0.45 * noise(at * 1.7 + own)) * form.w;
    gl_FragColor = vec4(mix(vec3(0.34, 0.27, 0.22), vec3(0.95, 0.5, 0.2), form.z * 0.0 + turned.x) * much, much * 0.5) * self.w;
  }
}`;

// Something small and hot that flies: brightest at its head (at.x is 1), with what it has come through behind it.
// form: how hot it is; how much there is of it.
export const fireSpark = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
void main() {
  float u = at.x * 0.5 + 0.5, wide = mix(0.12, 0.85, u * u), d = length(vec2(max(0.0, at.x - 0.7) * 3.0, at.y / wide));
  float core = smoothstep(0.5, 0.0, d), glow = exp(-d * d * 2.6) * 0.5, much = (core + glow) * u * form.y;
  vec3 c = mix(mix(vec3(0.5, 0.05, 0.01), vec3(1.0, 0.36, 0.06), smoothstep(0.1, 0.5, form.x)), vec3(1.0, 0.84, 0.5), smoothstep(0.5, 1.0, form.x) * core);
  gl_FragColor = vec4(c * much, much * 0.35);
}`;
