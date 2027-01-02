import { GlobeShape } from './globe-shape';

// What both programs of a globe have: where a line from the eye meets the half of a ball over the floor, on the side
// toward the eye or the other, and which of its panes that is in.
const ball = `precision highp float; uniform vec4 fine; varying vec2 at; varying vec4 form, turned, self, stood;
const float TURN = 6.28319;
${GlobeShape.told}
float any(vec2 i) { return fract(sin(dot(i, vec2(12.9898, 78.233)) + 0.7) * 43758.5453); }
// How far over a ball of one that side of it is met, and how squarely; none of it where that is under the floor.
vec4 meets(vec2 p, float R, float side) {
  const float HH = HIGH * HIGH; float left = (1.0 + HH) * (R * R - p.x * p.x) - p.y * p.y;
  if (left <= 0.0) { return vec4(0.0, 0.0, -1.0, 0.0); }
  float y = (-p.y + side * HIGH * sqrt(left)) / (1.0 + HH);
  return vec4(p.x / R, y / R, (p.y + y) / (HIGH * R), sqrt(left / (1.0 + HH)) / R);
}
vec3 over(vec2 on) { return vec3(cos(on.y) * cos(on.x), cos(on.y) * sin(on.x), sin(on.y)); }
// Of a place on it: which pane, its row and how many on; and how far it is from the lead, in parts of the ball.
vec3 pane(vec3 n) {
  float high = asin(clamp(n.z, 0.0, 1.0)), i = rowAt(high); vec4 r = row(i);
  float lead = min(high - r.x, r.y - high); if (i > 2.5) { return vec3(3.0, 0.0, high - r.x); }
  float along = atan(n.y, n.x) / TURN * r.z + r.w, k = floor(along), f = along - k;
  return vec3(i, mod(k + r.z, r.z), min(lead, min(f, 1.0 - f) / r.z * TURN * cos(high)));
}
vec3 middle(vec3 p) {
  vec4 r = row(p.x); if (p.x > 2.5) { return vec3(0.0, 0.0, 1.0); }
  return over(vec2((p.y + 0.5 - r.w) / r.z * TURN, (r.x + r.y) * 0.5));
}
`;

// A globe of leaded panes about somebody (DR-735, OR-14363), one side of it at a time, so that people are between the
// two. Every pane is set a little askew, and so each is lit by itself as light goes over the ball.
// form: how large, which side, how clear it is and how much of it has risen. turned, self: where it was struck last
// and before that, how long since and how hard. stood: a number of its own; and how strongly it is seen.
export const globeBody = `${ball}
uniform vec4 day;
// Light goes out from where it was struck, and each pane answers as it is come to.
float rung(vec3 mid, vec3 n, vec4 blow, float R) {
  float off = acos(clamp(dot(mid, over(blow.xy)), -1.0, 1.0)) * R, late = blow.z - off / 9.0;
  float edge = acos(clamp(dot(n, over(blow.xy)), -1.0, 1.0)) * R - blow.z * 9.0;
  return blow.w * (step(0.0, late) * exp(-late * 5.0) * exp(-off * 0.45) + 0.35 * exp(-edge * edge * 30.0) * exp(-blow.z * 3.0));
}
void main() {
  float R = form.x, px = fine.x, clear = form.z; vec4 m = meets(at, R, form.y);
  if (m.z < 0.0) { discard; }
  vec3 n = m.xyz, p = pane(n), mid = middle(p); float own = any(p.xy + stood.x), thin = px / max(0.16, m.w), d = p.z * R;
  float slant = 1.0 - m.w, inside = smoothstep(0.0, 3.0 * px, R * m.w);
  float lead = 1.0 - smoothstep(0.022, 0.03 + thin, d), edge = exp(-pow((d - 0.055) / (0.014 + thin), 2.0));
  float rings = rung(mid, n, turned, R) + rung(mid, n, self, R);
  // Its tilt, and how near that brings it to throwing back the light that is over it to the left.
  vec3 tilt = normalize(mid + 0.22 * (vec3(own, any(p.yx + 3.1), any(p.xy + 9.7)) - 0.5) + 0.35 * (n - mid));
  float gleam = pow(max(0.0, dot(tilt, normalize(vec3(-0.5, 0.25, 0.83)))), 22.0);
  float rim = pow(slant, 2.5), foot = exp(-n.z * R * 9.0);
  float glass = (0.012 + 0.07 * clear) * (0.5 + own) + gleam * (0.05 + 0.2 * clear) + rim * (0.07 + 0.25 * clear) + rings * (0.28 + 0.2 * own);
  float bright = edge * (0.05 + 0.38 * clear + 0.7 * min(1.0, rings) + 0.25 * gleam + 0.2 * rim) + foot * (0.1 + 0.34 * clear);
  // What is before whoever stands in the middle is fainter yet, and never between them and the eye.
  float off = length(vec2(at.x, at.y - clamp(at.y, 0.1, 1.6))), far = form.y < 0.0 ? 1.0 : mix(0.25, 1.0, smoothstep(0.35, 1.3, off));
  // Row by row it is set, from the floor up.
  float up = form.w * 1.7 - asin(clamp(n.z, 0.0, 1.0)) - 0.12 * any(p.xy + 5.0), here = smoothstep(0.0, 0.02, up);
  float much = ((glass + bright) * far * here + step(form.w, 0.999) * exp(-abs(up) * 26.0) * 0.8) * (form.y < 0.0 ? 0.6 : 1.0);
  float dark = lead * far * here * (0.08 + 0.42 * day.x * (1.0 - clear) + 0.38 * clear + 0.3 * min(1.0, rings)) * (form.y < 0.0 ? 0.6 : 1.0);
  vec3 pale = mix(vec3(0.42, 0.56, 0.9), vec3(0.95, 0.98, 1.0), clamp(edge * 0.6 + gleam * 0.5 + rings * 0.6 + foot * 0.3, 0.0, 1.0));
  much += 0.07 * day.x * here * far * (form.y < 0.0 ? 0.6 : 1.0);
  gl_FragColor = vec4(mix(pale * much, vec3(0.05, 0.07, 0.13) * dark + pale * much * 0.35, lead * here), clamp(max(much * 0.55, dark), 0.0, 0.9)) * inside * stood.z;
}`;

// One pane of it, in the colour of what died on it, or as it falls when the globe breaks. form: how large the globe is,
// which side, and which pane. turned: its colour, and how long it has had that, in seconds. self: where on it that
// began; how strongly it is seen, and how brightly it burns. 
export const globePane = `${ball}
void main() {
  float R = form.x, px = fine.x; vec4 m = meets(at, R, form.y); if (m.z < 0.0) { discard; }
  vec3 p = pane(m.xyz); if (abs(p.x - form.z) + abs(p.y - form.w) > 0.5) { discard; }
  float d = p.z * R, thin = px / max(0.16, m.w), off = acos(clamp(dot(m.xyz, over(self.xy)), -1.0, 1.0)) * R, t = turned.w;
  // The colour runs out through the glass from where it was struck, and is deepest along the lead.
  float front = t * 7.0 - off, filled = smoothstep(0.0, 0.18, front), new_ = exp(-front * front * 26.0) * exp(-t * 3.0);
  float deep = 0.62 + 0.38 * exp(-d * 7.0), heart = exp(-off * off * 16.0) * exp(-t * 5.0);
  float bright = exp(-pow((d - 0.055) / (0.016 + thin), 2.0)), within = smoothstep(0.022, 0.03 + thin, d);
  vec3 c = turned.rgb * deep * (0.5 + 0.9 * self.w) + mix(turned.rgb, vec3(1.0), 0.65) * (bright * (0.35 + 0.5 * self.w) + new_ + heart * 1.4);
  float much = (0.5 * filled + 0.4 * new_ + heart) * within;
  gl_FragColor = vec4(min(c, 1.3) * max(filled, min(1.0, new_ + heart)) * within * 0.8, clamp(much, 0.0, 0.85)) * self.z;
}`;

// A bit of what died on it. form: its colour, and how much of it there is.
export const globeFleck = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
void main() {
  float lit = exp(-at.y * at.y * 3.0) * smoothstep(-1.0, 0.7, at.x) * smoothstep(1.0, 0.8, at.x);
  gl_FragColor = vec4(mix(form.rgb, vec3(1.0), 0.55 * lit) * lit, lit * 0.5) * form.w;
}`;
