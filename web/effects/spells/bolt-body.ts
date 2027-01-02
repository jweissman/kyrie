import { noise } from '../effect-shader';

// The pictures of a bolt (DR-758, OR-14434): one body for every bolt there is, whose shape is its parts and no name.

// A bolt, flying to the right, in parts of how large it is: a ball of light with a hot heart and a soft edge. form:
// how much it goes through, which draws it out into a lens, sharp before and behind; how fast it is, which draws it out
// behind; how near it is to parting, which cleaves it along; and how hard it bursts, which is its heart. turned: its
// colour; and how much of it there is. self: that of its heart; and how far it is cleft across too, where
// it parts in four.
// stood: how far its box goes behind it, before it and to
// either side.
export const bolt = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
void main() {
  vec2 p = vec2(mix(-stood.x, stood.y, at.x * 0.5 + 0.5), at.y * stood.z);
  float lens = min(form.x, 1.0), fast = form.y, side = abs(p.y);
  float fore = 1.0 + 0.55 * form.x, back = fore * (1.0 + 0.75 * fast), wide = 1.0 / (1.0 + 0.22 * form.x);
  float x = p.x / (p.x > 0.0 ? fore : back), over = max(0.0, 1.0 - x * x);
  // Round where it is a ball, and pointed where it is a lens, or is drawn out behind.
  float sharp = p.x > 0.0 ? lens : max(lens, min(fast, 1.0)), edge = wide * pow(over, 0.5 + 0.6 * sharp + 0.1 * fast * sharp);
  // The two halves of one that will part stand away from each other, the more so before.
  float gap = form.z * (0.16 + 0.12 * smoothstep(-1.0, 1.0, x)), y = side - gap;
  float far = length(vec2(x, max(y, 0.0) / wide)), d = mix(wide * (1.0 - far), edge - y, sharp);
  if (form.z > 0.0) { d = min(d, y * 2.2); }
  if (self.w > 0.0) { d = min(d, (abs(p.x) - self.w * fore) * 2.2); }
  float body = smoothstep(0.0, 0.3, d), hot = 0.38 + 0.13 * form.w, heart = smoothstep(hot + 0.16, hot - 0.16, far) * body;
  float glow = exp(-far * far * 1.5) * (0.5 + 0.12 * form.w) * smoothstep(1.0, 0.72, max(abs(at.x), abs(at.y)));
  vec3 rim = mix(turned.rgb * 0.8, mix(turned.rgb, self.rgb, 0.35), smoothstep(0.05, 0.55, d));
  vec3 c = mix(rim, mix(self.rgb, vec3(1.0, 0.98, 0.9), 0.4 * min(form.w, 1.0)), heart);
  gl_FragColor = vec4(c * body + turned.rgb * glow * (1.0 - body), body * 0.96 + glow * 0.25 * (1.0 - body)) * turned.w;
}`;

// Where it has lately been, as a ribbon along its own way: at.x across it, at.y from 0 at its end to 1 at the bolt.
// form: how much of it there is. turned, self: its colour, and its heart's.
export const boltTail = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
void main() {
  float s = at.y, d = at.x / (0.25 + 0.75 * s), line = exp(-d * d * 5.0), much = s * s * smoothstep(1.0, 0.65, s) * form.x;
  gl_FragColor = vec4(mix(turned.rgb, self.rgb, 0.55 * s * line) * line, 0.35 * line) * much;
}`;

// Where it bursts upon somebody, or upon nothing: a small hard ball of light that is there at once, is torn open from
// its heart, and flies apart in pieces with sharp edges. It is no ring, and no fog. form: how far through it is, from
// 0 to 1; and how hard it bursts. turned, self: as of the bolt. stood: two numbers of its own; and how far its box
// goes.
export const boltBurst = `${noise}
void main() {
  vec2 p = at / stood.z; float u = form.x, r = length(p), grown = 1.0 - pow(1.0 - u, 4.0); if (r > 1.0) { gl_FragColor = vec4(0.0); return; }
  float rim = 0.3 + 0.52 * grown, e = r / rim; vec2 q = p / rim * 2.3 + stood.xy;
  float lump = noise(q) + 0.5 * noise(q * 2.3 + 5.0), edge = 1.0 + 0.2 * lump;
  // It is torn open from within, and what is left of it is its outer parts, which go the last.
  float d = min((edge - e) * 1.6, 1.5 - 2.9 * smoothstep(0.1, 1.0, u) + 0.75 * lump + 0.9 * (e - 0.6) * u);
  float body = smoothstep(0.0, 0.26, d), heart = exp(-e * e * (2.4 + 14.0 * u)) * (1.0 - u * u), round_ = sqrt(max(0.0, 1.0 - min(1.0, e * e)));
  float hot = clamp(0.5 * round_ + 0.3 * lump - 0.9 * u + 0.25, 0.0, 1.0), glow = exp(-r * r * 4.5) * (1.0 - u) * (1.0 - u) * 0.55;
  vec3 c = mix(turned.rgb * 0.75, mix(turned.rgb, self.rgb, 0.5), hot);
  c = mix(c, self.rgb, clamp(heart * 1.5, 0.0, 1.0));
  gl_FragColor = vec4(c * body + turned.rgb * glow * (1.0 - body), 0.9 * body + 0.2 * glow) * smoothstep(1.0, 0.8, u)
    * smoothstep(1.0, 0.9, r);
}`;

// What stays where one has ended: a little of its light on the floor, which seethes there and sinks. form: how much of
// it there is; and for how long it has been there. turned, self: as of the bolt. stood: as of its burst.
export const boltLeft = `${noise}
void main() {
  vec2 f = vec2(at.x, at.y / 0.62) / stood.z; float r = length(f), t = form.y;
  float slow = noise(f * 2.2 + stood.xy + vec2(0.0, 0.25 * t)), n = slow + 0.5 * noise(f * 4.6 - stood.xy - vec2(0.3 * t, 0.0));
  float much = form.x, edge = 0.82 + 0.16 * slow, body = smoothstep(edge, edge - 0.3, r);
  float vein = smoothstep(0.16, 0.0, abs(n)) * body, heart = exp(-r * r * 4.0);
  vec3 c = turned.rgb * (0.26 * body + 0.4 * heart) + mix(turned.rgb, self.rgb, 0.3) * vein * 0.45;
  gl_FragColor = vec4(c, 0.34 * body + 0.2 * vein) * much;
}`;
