import { noise } from '../effect-shader';

// A stream of fire as a body in the round (DR-717), laid out along a ribbon that bends: at.x goes across it, from -1 to
// 1, and at.y along this length of it. The card goes through it from the near side to the far one, as it does through a
// burst (fireBody). Its lobes are as large as it is wide where they are, and run out along it, slower the further.
// form: where this length begins and ends, in squares from the hand; how hot it is; and how far it has run. turned,
// stood: whoever stands in it, by how far along, how far across and how wide they are, all in squares; turned.w and
// self.z: how long the whole of it is, and where it now begins. self: two numbers of its own; and how large it is, one
// being the least.
export const widths = { root: 0.1, grows: 0.24 } as const;
export const fireJet = `${noise}
float solid(vec3 p) {
  float z = floor(p.z), f = p.z - z; f = f * f * (3.0 - 2.0 * f); vec2 a = vec2(37.0, 17.0);
  return mix(noise(p.xy + z * a), noise(p.xy + (z + 1.0) * a), f);
}
float lobes(vec3 p) { return 1.0 - 1.5 * abs(solid(p)) - 0.75 * abs(solid(p * 2.1 + 5.0)) - 0.4 * abs(solid(p * 4.3 + 11.0)); }
vec3 shines(float h) {
  vec3 c = mix(vec3(0.16, 0.012, 0.003), vec3(0.82, 0.13, 0.02), smoothstep(0.08, 0.36, h));
  c = mix(c, vec3(1.0, 0.43, 0.07), smoothstep(0.3, 0.6, h));
  c = mix(c, vec3(1.0, 0.86, 0.5), smoothstep(0.58, 0.9, h));
  return mix(c, vec3(1.25, 1.2, 1.05), smoothstep(0.9, 1.5, h));
}
// What somebody who stands in it does to it: it is heaped up before them, parts round them, and leaves a hollow behind.
float breaks(vec3 who, float s, float y) {
  if (who.z <= 0.0) { return 0.0; }
  vec2 o = vec2(s - who.x, y - who.y) / who.z; float far = length(o);
  return 0.2 * exp(-pow((far - 1.15) * 2.6, 2.0)) * smoothstep(0.4, -0.7, o.x) - 0.8 * smoothstep(1.0, 0.3, far)
    - 0.5 * smoothstep(1.0, 0.0, abs(o.y)) * smoothstep(0.0, 0.6, o.x) * exp(-max(0.0, o.x) * 0.55);
}
void main() {
  float s = mix(form.x, form.y, at.y), whole = turned.w, u = s / whole, wide = (${widths.root.toFixed(2)} + ${widths.grows.toFixed(2)} * s) * self.w;
  float along = 4.17 * log(1.0 + 2.4 * s), left = 1.0; vec3 c = vec3(0.0);
  float met = breaks(turned.xyz, s, at.x * wide) + breaks(stood.xyz, s, at.x * wide);
  float from = 0.36 + 0.28 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
  float tears = smoothstep(0.45, 1.0, u), ends = 0.62 * tears + 1.1 * smoothstep(0.88, 1.0, u) + 0.9 * smoothstep(0.35, 0.0, s - self.z) * step(0.01, self.z);
  for (int i = 0; i < 9; i++) {
    float w = 1.0 - (float(i) + from) / 4.5; float r = length(vec2(at.x, w)); if (r > 1.0) { continue; }
    vec3 q = vec3(along - form.w, at.x * 1.25, w * 1.25) + vec3(self.xy, 0.0);
    float body = 0.62 - r - ends + met + 0.1 * smoothstep(0.3, 0.0, u); if (body < -0.36 - 0.25 * tears) { continue; }
    float d = body + (0.46 + 0.42 * tears) * (lobes(q) - 0.28 - 0.16 * tears) + 0.06 * solid(q * 6.0); if (d <= 0.0) { continue; }
    float a = 1.0 - exp(-smoothstep(0.0, 0.14, d) * 1.15), h = clamp(form.z * (0.3 + 1.3 * d) * mix(1.9, 0.8, smoothstep(0.0, 0.8, u)), 0.0, 1.6);
    float shade = h > 0.34 ? 1.0 : smoothstep(-0.1, 0.55, d - body + 0.3 * (w - at.x));
    vec3 smoke = vec3(0.05, 0.042, 0.045) + vec3(0.2, 0.17, 0.17) * shade * shade + vec3(0.5, 0.14, 0.03) * (1.0 - 0.5 * shade);
    c += mix(smoke, shines(h) * (0.75 + 0.75 * h), smoothstep(0.1, 0.34, h)) * a * left; left *= 1.0 - a; if (left < 0.03) { break; }
  }
  gl_FragColor = vec4(c, 1.0 - left);
}`;

// Fire that clings to somebody and goes with them: one box to a body, and flat, so that forty may burn at once. Tongues
// of it stand up from all over them, with them to be seen between, and lean the way that the air goes by. at: from
// their feet, in squares, up being more. form: how tall and how wide they are; how strongly they burn; how long it has.
// turned: how far it leans aside, for each square that it is high, and how far down or up the screen. self: two numbers
// of its own.
export const fireClings = `${noise}
vec3 shines(float h) {
  vec3 c = mix(vec3(0.4, 0.04, 0.005), vec3(0.95, 0.24, 0.03), smoothstep(0.0, 0.35, h));
  return mix(mix(c, vec3(1.0, 0.52, 0.1), smoothstep(0.3, 0.6, h)), vec3(1.0, 0.88, 0.55), smoothstep(0.6, 1.0, h));
}
void main() {
  float tall = form.x, wide = form.y, t = form.w, y = at.y / tall, up = max(0.0, y);
  float x = (at.x - turned.x * up * up * tall) / wide;
  // So many tongues, each with its own height and its own time; they part as they rise.
  float size = 1.7 / (0.35 + tall * 0.55), lick = noise(vec2(x * 2.3 + self.x, at.y * size * 1.5 - t * 3.4)) + 0.5 * noise(vec2(x * 5.1 + self.y, at.y * size * 3.1 - t * 5.6));
  float patches = noise(vec2(x * 1.6 + self.y + t * 0.35, y * 2.2 + self.x - t * 0.8));
  // Narrower at the feet, as they are, and with no edge there.
  float waist = 0.5 + 0.5 * smoothstep(-0.05, 0.45, y), body = 1.0 - smoothstep(0.3, 1.0, abs(x) / waist + 0.34 * lick * (0.5 + up));
  float high = 1.0 - smoothstep(0.3, 1.25, up - 0.45 * lick), low = smoothstep(-0.12, 0.28, y + 0.22 * lick);
  float h = body * high * low * (0.3 + 0.85 * lick + 0.95 * patches) * form.z, a = smoothstep(0.07, 0.24, h);
  gl_FragColor = vec4(shines(clamp(h * 1.25, 0.0, 1.0)) * (0.7 + 0.6 * h), 0.62 + 0.3 * h) * a;
}`;
