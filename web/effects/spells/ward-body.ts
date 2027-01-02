import { KeptLoop } from './kept-loop';
import { WardShape } from './ward-shape';

const [half, top, foot, high, bow, thick, horn, round] = WardShape.told;
// How many pieces it breaks into, and how long those are seen, in seconds.
export const breaks = { into: 13, lasts: 0.85 } as const;

// A shield of force (OR-14335): a bowed pane of pale light with a rim, in the shape that WardShape has. Each point of
// the screen is a line from the eye, which meets the round that it is a piece of before it and behind it; where it
// meets it within the outline there is shield. form: which way it faces across and down the floor, how clear it is,
// and how much of it has risen. turned: where it was struck last, how long since, and how hard, or 10 and how far it
// swells there toward a blow that it throws back. self: how worn it is; how long since it broke, or less than nothing,
// and 10 more if that was inward; and where it was struck before that. stood: a number of its own, how long since that
// other blow, and how strongly it is seen, halved, and a whole number more for each hundredth that it is larger than
// it is made. fine: how much of a square three quarters of a point of the canvas are.
export const wardBody = `precision highp float; uniform vec4 fine; varying vec2 at; varying vec4 form, turned, self, stood;
const float HALF = ${half}, TOP = ${top}, FOOT = ${foot}, HIGH = ${high}, BOW = ${bow}, THICK = ${thick};
const float ROUND = ${round};
vec2 any(float i) { return fract(sin(vec2(i * 12.9898 + stood.x, i * 78.233 + stood.x * 1.7)) * 43758.5453); }
// How far within the outline a place on the pane is.
float within(vec2 p) {
  float x = abs(p.x), side = p.y > 0.0 ? HALF - x : ROUND + HALF - length(vec2(x + ROUND, p.y));
  return min(side, TOP + ${horn} * x * x / (HALF * HALF) - p.y);
}
// Where a line from the eye meets a round of the pane's, on the pane: aside, up; and how squarely. near: on which side.
vec3 meets(vec2 p, float r, float near) {
  vec2 middle = -form.xy * BOW; float x = p.x - middle.x, left = r * r - x * x;
  if (left <= 0.0) { return vec3(9.0); }
  float y = near * sqrt(left); vec2 to = vec2(x, y) / r;
  float turn = atan(form.x * to.y - form.y * to.x, dot(form.xy, to));
  // To the right of whoever is behind it, by the page, where down is more.
  return vec3(turn * BOW, p.y + y + middle.y - HIGH, abs(to.y));
}
vec2 put(vec2 o) {
  float a = o.x / BOW, c = cos(a), s = sin(a);
  return vec2((form.x * c - form.y * s - form.x) * BOW, HIGH + o.y - (form.y * c + form.x * s - form.y) * BOW);
}
vec2 seed(float i) {
  vec2 o = any(i), g = vec2(mod(i, 3.0), floor(i / 3.0));
  return vec2((g.x - 1.0) * 0.3 + (o.x - 0.5) * 0.24, 0.5 - g.y * 0.27 + (o.y - 0.5) * 0.24);
}
// Which piece of it a place is in, and how far it is from that one's edge.
vec2 piece(vec2 p) {
  float one = 9.0, two = 9.0, which = 0.0;
  ${KeptLoop.of('i', 0, breaks.into)}
    float d = length(p - seed(float(i)));
    if (d < one) { two = one; one = d; which = float(i); } else { two = min(two, d); }
  }
  return vec2(which, (two - one) * 0.5);
}
// Light that runs out from where it was struck, and lights the rim as it comes there.
float rung(vec2 p, vec2 from, float since, float hard, float d) {
  float off = length(p - from), gone = since * 3.4, late = since - off / 3.4;
  float front = exp(-pow((off - gone) / (0.05 + 0.1 * since), 2.0)) * exp(-since * 2.6);
  float heart = 0.75 * exp(-off * off * 60.0) * exp(-since * 9.0) * min(1.0, since * 25.0 + 0.2);
  float rim = smoothstep(0.1, 0.0, d) * step(0.0, late) * exp(-late * 4.5) * 0.9;
  return (front + heart + rim) * hard;
}
// What is seen at a place on one of its faces: light, and how much it hides.
vec4 face(vec3 m, float px, bool back) {
  float d = within(m.xy); if (d < -px) { return vec4(0.0); }
  float clear = form.z, in_ = smoothstep(-px, px, d), slant = 1.0 - m.z;
  float line = smoothstep(0.034 + px, 0.022, d) * (0.72 + 0.28 * smoothstep(-0.7, 0.6, m.y)), inner = exp(-pow((d - 0.1) / (0.008 + px), 2.0));
  // A keel down the middle of it, and light that slides along it as it turns.
  float a = m.x / BOW; vec2 to = vec2(form.x * cos(a) - form.y * sin(a), form.y * cos(a) + form.x * sin(a));
  float keel = exp(-pow(m.x / (0.01 + px), 2.0)) * smoothstep(0.1, 0.22, d);
  float gleam = pow(max(0.0, dot(to, normalize(vec2(-0.55, 0.83)))), 26.0) * smoothstep(-0.9, 0.7, m.y);
  float rings = rung(m.xy, turned.xy, turned.z, turned.w > 5.0 ? 1.3 : turned.w, d) + rung(m.xy, self.zw, stood.y, 0.8, d);
  vec2 cell = piece(m.xy);
  float worn = smoothstep(0.0, 0.16, self.x * 0.9 + 0.08 * step(0.01, self.x) - length(m.xy - turned.xy) * 1.05 - 0.22 * any(cell.x + 40.0).x);
  float crack = (1.0 - smoothstep(0.002, 0.007 + px, cell.y)) * worn;
  float glass = (0.02 + 0.13 * clear + 0.12 * slant * clear + 0.12 * gleam * (0.3 + clear)) * (0.7 + 0.5 * smoothstep(0.24, 0.0, d));
  float much = glass + line * (0.2 + 0.5 * clear) + inner * (0.02 + 0.2 * clear) + keel * (0.01 + 0.18 * clear) + rings * 0.85 + crack * (0.35 + 0.4 * clear);
  vec3 pale = mix(vec3(0.46, 0.6, 0.94), vec3(0.94, 0.97, 1.0), clamp(line * 0.72 + gleam * 0.5 + rings + crack * 0.8 + inner * 0.4 + keel * 0.4, 0.0, 1.0));
  // What has yet to rise is not there, and where it is rising there is an edge of light.
  float up = (form.w * 1.12 - 0.06) * (TOP + FOOT + 0.1) - FOOT - m.y, here = smoothstep(0.0, 0.03, up);
  much = much * here + exp(-pow(up / 0.035, 2.0)) * step(form.w, 0.999) * 0.9;
  much *= in_ * (back ? 0.55 : 1.0);
  return vec4(pale * much, clamp(much * 0.72, 0.0, 0.94));
}
vec4 over(vec4 a, vec4 b) { return b + a * (1.0 - b.a); }
void main() {
  // How many times its size it is.
  float big = 1.0 + floor(stood.z) * 0.01, px = fine.x / big; vec4 c = vec4(0.0); vec2 here = at / big, seen = here;
  if (turned.w > 5.0 && self.y < 0.0) {
    vec2 heart = put(turned.xy), off = here - heart; float swell = (turned.w - 10.0) * exp(-dot(off, off) * 3.2);
    seen = here - vec2(form.x, -form.y) * swell - off * swell * 0.55;
  }
  if (self.y < 0.0) {
    for (int s = -1; s <= 1; s += 2) {
      bool back = form.y * float(s) < 0.0;
      // The thickness of its rim: the same edge again, a little further in each time.
      for (int i = 6; i > 0; i--) {
        vec3 m = meets(seen, BOW - THICK * float(i) / 6.0, float(s)); if (abs(m.x) > 0.6) { continue; }
        float d = within(m.xy), edge = smoothstep(-px, px, d) * smoothstep(0.03 + px, 0.02, d) * step(m.y + FOOT, (form.w * 1.12 - 0.06) * (TOP + FOOT + 0.1));
        c = over(c, vec4(vec3(0.3, 0.44, 0.78) * edge, edge) * (0.07 + 0.22 * form.z));
      }
      vec3 m = meets(seen, BOW, float(s)); if (abs(m.x) < 0.6) { c = over(c, face(m, px, back)); }
    }
  } else {
    // Broken: each piece flies off from where it was struck, turns, and falls.
    bool inward = self.y > 5.0; float t = inward ? self.y - 10.0 : self.y, gone = 1.0 - smoothstep(0.35, 1.0, t / ${breaks.lasts.toFixed(2)}), near = form.y < 0.0 ? -1.0 : 1.0;
    ${KeptLoop.of('i', 0, breaks.into)}
      float k = float(i); vec2 own = any(k + 20.0), o = seed(k), from = put(o), out_ = from - put(turned.xy);
      vec2 fly = out_ * (2.2 + 2.0 * own.x) + vec2(own.y - 0.5, 0.5 + own.x) * 0.9 + vec2(form.x, -form.y) * (inward ? -2.6 : -0.35);
      float held = 1.0 - exp(-t * 5.0), turn = (own.x - 0.5) * 9.0 * t, a = cos(turn), b = sin(turn);
      vec2 p = here - from - fly * held * 0.32 + vec2(0.0, 2.3 * t * t); p = vec2(p.x * a + p.y * b, p.y * a - p.x * b) + from;
      if (length(p - from) > 0.5) { continue; }
      vec3 m = meets(p, BOW, near); if (abs(m.x) > 0.6) { continue; }
      vec2 cell = piece(m.xy); if (cell.x != k) { continue; }
      float d = within(m.xy), here = smoothstep(-px, px, d) * smoothstep(0.0, px, cell.y);
      float edge = max(smoothstep(0.03, 0.0, cell.y), smoothstep(0.045, 0.02, d)), flat_ = 0.22 + 0.5 * exp(-t * 9.0) * min(1.0, t * 40.0 + 0.4);
      float much = here * gone * (flat_ + edge * 0.75);
      c = over(c, vec4(mix(vec3(0.4, 0.58, 1.0), vec3(0.95, 0.98, 1.0), edge) * much, much * 0.75));
    }
  }
  gl_FragColor = c * fract(stood.z) * 2.0;
}`;

// What glances off it: a fleck of light, or a splinter of whatever it was that struck. form: how much there is of it,
// and 1 for a splinter.
export const wardFleck = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
void main() {
  float u = at.x * 0.5 + 0.5, lit = exp(-pow(at.y / mix(0.2, 0.75, u), 2.0) * 3.0) * smoothstep(0.0, 0.8, u) * smoothstep(1.0, 0.85, u);
  float wood = step(abs(at.y), 0.55) * step(abs(at.x), 0.96);
  gl_FragColor = form.y > 0.5 ? vec4(mix(vec3(0.3, 0.22, 0.15), vec3(0.62, 0.52, 0.4), step(0.0, at.y)), 1.0) * wood * form.x
    : vec4(mix(vec3(0.5, 0.68, 1.0), vec3(1.0), u) * lit, lit * 0.5) * form.x;
}`;

// A blow thrown back: an edge of light bowed the way it goes, which is along at.x, with threads drawn after it. form:
// how much of it there is, a number of its own, and how long since.
export const wardThrown = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
float any(float n) { return fract(sin(n * 12.9898 + form.y) * 43758.5453); }
void main() {
  float y = at.y, off = 0.86 - 0.95 * y * y - at.x, ends = smoothstep(1.0, 0.55, abs(y));
  float edge = smoothstep(-0.03, 0.03, off) * exp(-max(0.0, off) * 9.0), body = step(0.0, off) * exp(-off * 2.6);
  float lane = (y + 1.0) * 6.5, k = floor(lane), thread = exp(-pow((fract(lane) - 0.5) * 4.0, 2.0)) * (0.3 + 0.7 * any(k));
  float tail = step(0.0, off) * exp(-off * (1.1 + 2.0 * any(k + 5.0))) * thread * smoothstep(-1.0, -0.5, at.x);
  float much = (edge * 1.15 + body * 0.34 + tail * 0.6) * ends * form.x;
  vec3 c = mix(vec3(0.36, 0.54, 1.0), vec3(0.95, 0.98, 1.0), clamp(edge * 1.1 + tail * 0.3, 0.0, 1.0));
  gl_FragColor = vec4(c * much, clamp(much * 0.6, 0.0, 0.9));
}`;

// A small six-sided pane that a shaft is stopped by, with rings that run out from its middle. form: how its breadth is
// seen, aside and up; how long since, in seconds; and how much of it there is. turned: how far a corner of it is.
export const wardFacet = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
void main() {
  float x = at.x / form.x; vec2 p = vec2(x, at.y - x * form.y) / turned.x, q = abs(p);
  float d = 0.866 - max(q.y, q.x * 0.866 + q.y * 0.5), since = form.z, r = length(p), px = 0.03;
  float grown = smoothstep(0.0, 0.09, since), hot = exp(-since * 4.0);
  float edge = smoothstep(0.0, px, d) * smoothstep(0.13, 0.05, d), in_ = smoothstep(0.0, px, d);
  float front = exp(-pow((r - since * 4.0) / 0.12, 2.0)) * exp(-since * 3.0) + 0.5 * exp(-pow((r - since * 2.0) / 0.09, 2.0)) * exp(-since * 2.4);
  float heart = exp(-r * r * 26.0) * (0.35 + 0.65 * hot);
  float much = (in_ * (0.1 + 0.1 * hot + front * 0.8 + heart * 0.9) + edge * (0.42 + 0.5 * hot)) * grown * form.w;
  vec3 c = mix(vec3(0.42, 0.58, 1.0), vec3(0.95, 0.98, 1.0), clamp(edge * 0.8 + front + heart, 0.0, 1.0));
  gl_FragColor = vec4(c * much, clamp(much * 0.6, 0.0, 0.9));
}`;
