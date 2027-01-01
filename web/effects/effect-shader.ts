// The one picture of every effect, for the graphics card: how much of a substance there is at a point of its shape at a
// time, and its colour there. A substance and a shape are the values handed to it; nothing in it knows their names.
// place: where on the sheet, and where in the shape. turn: which way it goes, how flat it is, how strong. own: two
// numbers of its own, and how far up its grain has gone. stands: its middle and its size, in squares of the floor; and
// how far from the eye it is, by which what stands before it hides it.
export const corners = `attribute vec4 place, shape, turn, own, stands;
varying vec2 at; varying vec4 form, turned, self, stood;
void main() { at = place.zw; form = shape; turned = turn; self = own; stood = stands;
  gl_Position = vec4(place.xy, stands.w, 1.0); }`;

// Noise on a grid of 64, so that a time may be wound back by it and nothing is seen; and three sizes of it together.
export const noise = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
vec2 pick(vec2 i) {
  i = mod(i, 64.0); vec3 q = fract(vec3(i.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(pick(i) - 0.5, f), b = dot(pick(i + vec2(1, 0)) - 0.5, f - vec2(1, 0));
  float c = dot(pick(i + vec2(0, 1)) - 0.5, f - vec2(0, 1)), d = dot(pick(i + 1.0) - 0.5, f - 1.0);
  return 2.2 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float cloud(vec2 p) { return noise(p) + 0.5 * noise(p * 2.0 + 7.0) + 0.25 * noise(p * 4.0 + 19.0); }
// The edges between cells: an angular grain.
float shards(vec2 p) {
  vec2 i = floor(p), f = fract(p); float one = 9.0, two = 9.0;
  for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y); float d = length(o + pick(i + o) - f);
    if (d < one) { two = one; one = d; } else { two = min(two, d); }
  } }
  return 1.0 - 2.6 * (two - one);
}`;

// form: long, from, to, hollow. body: rises, widens, sways, starts. grain: size, long, ragged. more: loose, sharp,
// strong, hides. last: aside, gaps, shy. holes: where somebody stands or something burns, and how far about it.
export const effect = `${noise}
uniform vec4 colours[4], body, grain, more, last, holes[8];
void main() {
  float up = self.z, flat_ = turned.z, starts = body.w; vec2 p = at, way = turned.xy, own = self.xy; vec4 shape = form;
  // The nearest place of the shape's spine, and how far above it this is.
  float s = shape.x > 0.0 ? clamp(dot(p, way) / shape.x, 0.0, 1.0) : 0.0, r = mix(shape.y, shape.z, s);
  vec2 a = way * s * shape.x;
  if (shape.w > 0.0) { a = normalize(vec2(p.x, p.y / flat_) + 1e-4) * shape.w * vec2(1.0, flat_); }
  // Each tongue of it goes up to a height of its own, which comes and goes slowly.
  float tongue = 0.72 + 0.9 * noise(vec2(p.x / (grain.x * 0.95) + own.x, up * 0.3 + own.y));
  float high = body.x * tongue * (0.6 + 0.4 * min(1.0, r));
  float k = clamp((p.y - a.y) / high, 0.0, 1.0);
  p.x += body.z * k * (noise(vec2(own.y, p.y * 0.55 - up * 0.5)) + 0.6 * noise(vec2(own.x + 5.0, p.y * 1.3 - up)));
  vec2 v = p - a; v.y = (v.y - k * high) / flat_;
  float wide = r * mix(1.0, body.y, body.y < 1.0 ? k * k : k), far = length(v) / max(wide, 0.02);
  vec2 g = vec2(p.x / grain.x, p.y / (grain.x * grain.y) - up) + own;
  g.x -= up * last.x;
  float much, heat;
  if (more.x > 0.5) {
    // Loose pieces: at most one to a cell of the grain, small, each its own size, and fewer the higher.
    vec2 c = floor(g), h = pick(c + 11.0), o = 0.25 + 0.5 * pick(c + 3.0);
    float d = length((fract(g) - o) * vec2(1.0, grain.y)), size = 0.05 + 0.07 * h.y;
    heat = (1.0 - k) * (0.6 + 0.5 * h.y);
    much = step(h.x, 0.34) * smoothstep(size, size * 0.35, d) * smoothstep(1.0, 0.7, far) * smoothstep(1.0, 0.55, k);
  } else {
    float rough = more.y > 0.5 ? shards(g * 1.4) - 0.35 : cloud(g + 0.5 * noise(g * 0.7 + 3.0));
    // Its near edge is eaten into the most, so that it stands among what it burns on and not upon it.
    float near = clamp(-v.y / max(wide, 0.02), 0.0, 1.0) * min(1.0, body.x);
    float d = 1.0 - far - 0.4 * near + grain.z * rough * (0.35 + 0.6 * near + 0.95 * k * min(1.0, body.x));
    much = smoothstep(0.0, 0.34 + 0.5 * body.y * k, d);
    heat = d * (1.15 - 0.62 * k) + 0.12 * rough;
    // What widens as it goes up thins; and some of it is not seen until it has gone up so far.
    much *= mix(1.0, pow(1.0 - k, 1.3), clamp(body.y - 1.0, 0.0, 1.0)) * smoothstep(starts * 0.35 - 0.001, starts, k);
  }
  if (last.y > 0.0) {
    // Another of its clouds goes the other way through the first, so that it turns over and does not only slide.
    much *= mix(1.0, smoothstep(-0.35, 0.75, cloud(g * 0.8 + vec2(up * 0.9, up * 1.7) + 23.0) + 0.3), last.y);
  }
  if (last.z > 0.0) {
    vec2 floor_ = stood.xy + vec2(at.x, -at.y) * stood.z;
    for (int i = 0; i < 8; i++) {
      float near = length(floor_ - holes[i].xy) + 0.35 * noise(floor_ * 0.8 + up * 3.0);
      if (holes[i].z > 0.0) { much *= mix(1.0, smoothstep(0.35, 1.3, near / holes[i].z), last.z * holes[i].w); }
    }
  }
  vec3 colour = mix(colours[0].rgb, colours[1].rgb, smoothstep(0.0, 0.3, heat));
  colour = mix(mix(colour, colours[2].rgb, smoothstep(0.25, 0.62, heat)), colours[3].rgb, smoothstep(0.6, 1.05, heat));
  much = clamp(much * more.z * turned.w, 0.0, 1.0);
  gl_FragColor = vec4(colour * much, much * more.w);
}`;

// The light on the floor: how many times brighter it makes each colour there, as a part that the canvas's dodge turns
// into that many times (one, less one over it). form: how strong it is, and how much of it comes and goes.
export const light = `${noise}
uniform vec4 light; uniform sampler2D rounds;
// How much of it goes past whatever stands about: how far it goes each way is a row of its own (own's last). First how
// near what stands there is, and then how soft its edge: sharp by the thing itself, and softer the further off.
float past(vec2 p) {
  float way = atan(-p.y, p.x) / 6.2831853, far = length(p), stands = 0.0, met = 0.0, all = 0.0;
  for (int i = -3; i <= 3; i++) {
    float r = texture2D(rounds, vec2(way + float(i) * 0.005, self.w)).r;
    if (r < far - 0.01) { stands += r; met += 1.0; }
  }
  if (met < 0.5) { return 1.0; }
  float wide = 0.0006 + 0.0075 * clamp((far * met / stands - 1.0) * 0.8, 0.0, 1.0);
  for (int i = -4; i <= 4; i++) {
    all += step(far - 0.01, texture2D(rounds, vec2(way + float(i) * wide, self.w)).r);
  }
  return all / 9.0;
}
void main() {
  float up = self.z, far = length(at), waver = 1.0; vec2 own = self.xy, lean = vec2(0.0);
  if (far >= 1.0) { discard; }
  // The middle of one that wavers leans about as the flames do, and slow patches of more and less light cross it.
  if (form.y > 0.0) {
    lean = 0.065 * vec2(noise(vec2(up * 0.5, own.x)), noise(vec2(own.y, up * 0.44)));
    float lobe = noise(at * 1.9 + own + vec2(up * 0.27, -up * 0.19)) + 0.4 * noise(at * 4.2 - own + up * 0.38);
    waver += form.y * (0.32 * lobe + 0.45 * noise(vec2(up * 0.4, own.x)));
  }
  float from = length(at - lean * smoothstep(0.0, 0.3, far));
  float fall = pow(max(0.0, 1.0 - from * from), 2.0) / (1.0 + 4.0 * from * from) * smoothstep(1.0, 0.8, far);
  float much = form.x * turned.w * fall * waver;
  if (self.w > 0.0) { much *= past(at - 0.5 * lean); }
  vec3 more = max(0.0, much) * light.rgb;
  gl_FragColor = vec4(more / (1.0 + more), 1.0);
}`;
