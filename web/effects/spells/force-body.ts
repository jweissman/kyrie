// The pictures of magic that is a force and no fire (DR-717), and of whatever small thing flies off a blow.

// Something small that flies or lies: a shard, brightest at its heart where it shines, and plain matter where it does
// not. form: how much of it there is; whether it shines; how many times longer than wide it is. turned, self: its
// colour, and its heart's.
export const bit = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
uniform vec4 day;
void main() {
  float x = at.x * form.z, end = form.z - 1.0, p = length(vec2(max(0.0, abs(x) - end),
    at.y / mix(0.35, 1.0, at.x * 0.5 + 0.5)));
  float body = smoothstep(0.95, 0.6, p), heart = smoothstep(0.55, 0.1, p) * form.y,
    tail = mix(1.0, smoothstep(-1.1, 0.6, at.x), form.y);
  vec3 c = mix(turned.rgb, self.rgb, form.y > 0.5 ? heart : smoothstep(0.4, -0.5, at.y));
  float a = body * tail * form.x;
  // By day one that shines has a deep edge, and hides what it flies over.
  c = mix(c, turned.rgb * 0.55, day.x * form.y * (1.0 - heart));
  gl_FragColor = vec4(c * a, a * mix(0.95, mix(0.6, 0.95, day.x), form.y));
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
