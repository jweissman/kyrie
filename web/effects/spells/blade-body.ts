// How a sword of force is made, in squares from its hilt: how long its blade is, half as wide as it is there, its grip,
// and how far its box goes before the hilt, behind it and to either side.
export const blade = { long: 1.62, half: 0.105, grip: 0.3, box: [-0.5, 1.8, 0.42] } as const;
const [behind, before, aside] = blade.box;

// A great sword of clear force with a bright edge (DR-735, DR-737), its point along at.x. form: how much of it there
// is; how much of it has risen, from the hilt on; how hot it is from a blow; and how long it has been there, in
// seconds.
export const bladeBody = `precision highp float; uniform vec4 fine; varying vec2 at; varying vec4 form, turned, self, stood;
const float LONG = ${blade.long}, HALF = ${blade.half}, GRIP = ${blade.grip};
float box(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
void main() {
  vec2 p = vec2(mix(${behind.toFixed(2)}, ${before.toFixed(2)}, at.x * 0.5 + 0.5), at.y * ${aside.toFixed(2)}); float px = fine.x * 1.3, y = abs(p.y);
  // The blade narrows a little to its point, which is the last of it.
  float along = p.x / LONG, half_ = HALF * (1.0 - 0.3 * along) * smoothstep(1.0, 0.84, along) + 0.16 * HALF * step(along, 0.01);
  float d = min(half_ - y, min(p.x, LONG - p.x)), in_ = smoothstep(-px, px, d) * step(0.0, p.x);
  float edge = in_ * (1.0 - smoothstep(0.006, 0.03 + px, d)), fuller = in_ * exp(-pow(p.y / (0.012 + px), 2.0)) * (1.0 - smoothstep(0.6, 0.78, along));
  float ridge = in_ * exp(-pow((y - 0.034) / (0.006 + px), 2.0)) * (1.0 - smoothstep(0.62, 0.8, along)) * 0.5;
  // Light that goes along it, again and again.
  float run = exp(-pow((fract(form.w * 0.55) * 2.6 - 0.5 - p.x) / 0.16, 2.0));
  float bow = p.x + 0.35 * p.y * p.y, guard = box(vec2(bow, p.y), vec2(0.028, 0.27)) - 0.016;
  float hilt = min(box(p + vec2(GRIP * 0.5, 0.0), vec2(GRIP * 0.5, 0.022)) - 0.012, length(p + vec2(GRIP + 0.05, 0.0)) - 0.058);
  float solid = min(guard, hilt), held = 1.0 - smoothstep(-px, px, solid), rim = held * smoothstep(-0.026 - px, 0.0, solid);
  float glow = exp(-max(0.0, -d) * 16.0) * step(-0.05, p.x) * step(p.x, LONG + 0.1) * (1.0 - in_) + exp(-max(0.0, solid) * 22.0) * (1.0 - held) * 0.5;
  float much = in_ * (0.3 + 0.2 * along) + edge * 0.85 + fuller * 0.45 + ridge + in_ * run * 0.5 + held * 0.4 + rim * 0.6 + glow * (0.13 + 0.5 * form.z);
  much += in_ * form.z * 0.6;
  float up = form.y * (LONG + 0.9) - 0.5 - p.x; much *= smoothstep(0.0, 0.04, up) * form.x;
  much += exp(-up * up * 500.0) * step(form.y, 0.999) * max(in_, held) * form.x;
  vec3 c = mix(vec3(0.36, 0.54, 1.0), vec3(0.95, 0.98, 1.0), clamp(edge + rim * 0.8 + fuller * 0.6 + run * in_ * 0.5 + form.z * 0.6, 0.0, 1.0));
  gl_FragColor = vec4(c * much, clamp((in_ * 0.5 + edge * 0.4 + held * 0.6) * form.x * smoothstep(0.0, 0.04, up), 0.0, 0.9));
}`;

// The way it has just gone: a fan of light about the hilt, brightest at the blade and along the round that its point
// went. form: from which turn to which, how long it is, and how much of it there is.
export const bladeSweep = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
void main() {
  float r = length(at) / form.z, a = atan(at.y, at.x), whole = form.y - form.x;
  // How far along the sweep, from where it began to where it is now.
  float off = (a - form.x) * sign(whole); off -= floor(off / 6.28319) * 6.28319; float u = off / max(0.01, abs(whole));
  if (r > 1.05 || u > 1.0) { discard; }
  float front = pow(u, 2.2), out_ = smoothstep(0.2, 0.95, r) * (1.0 - smoothstep(0.97, 1.05, r));
  float edge = exp(-pow((r - 0.96) / 0.035, 2.0)) * pow(u, 1.2), threads = 0.65 + 0.35 * sin(r * 46.0 + stood.x);
  float much = (front * out_ * 0.72 * threads + edge * 0.95 + exp(-pow((1.0 - u) * 9.0, 2.0)) * out_ * 0.7) * form.w;
  gl_FragColor = vec4(mix(vec3(0.34, 0.52, 1.0), vec3(0.96, 0.98, 1.0), clamp(edge + front * 0.6, 0.0, 1.0)) * much, clamp(much * 0.55, 0.0, 0.85));
}`;
