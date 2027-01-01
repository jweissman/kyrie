// A whole ball of force about somebody (DR-735): no seam in it, but three rings of light within its shell by which it
// is seen to roll; one side of it at a time, so that whoever is in it is between the two. It is seen from half way up.
// form: how wide it is from its middle; which side; how clear it is; and how much of it has closed, from the floor up.
// turned: how it lies, as it has rolled (a quaternion). self: to which turn on the screen it was pushed last, and how
// long since, in seconds; and how much of it there is.
export const orbBody = `precision highp float; uniform vec4 fine; varying vec2 at; varying vec4 form, turned, self, stood;
vec3 back(vec3 v) { vec3 q = -turned.xyz; return v + 2.0 * cross(q, cross(q, v) + turned.w * v); }
void main() {
  float R = form.x, px = fine.x / R, r = length(at) / R; if (r > 1.0 + 2.0 * px) { discard; }
  float in_ = 1.0 - smoothstep(1.0 - px, 1.0 + px, r), deep = sqrt(max(0.0, 1.0 - r * r)) * form.y; vec2 p = at / R;
  // By the floor: across, down the page, and up.
  vec3 n = vec3(p.x, 0.7071 * (deep - p.y), 0.7071 * (deep + p.y)), b = back(n); float slant = 1.0 - abs(deep);
  vec3 ring = abs(b); float thin = 0.016 + px / max(0.12, abs(deep)), least = min(ring.x, min(ring.y, ring.z));
  float line = exp(-pow(least / thin, 2.0)), wide = exp(-least * 15.0), node = exp(-pow((1.0 - max(ring.x, max(ring.y, ring.z))) * 130.0, 2.0));
  float rim = pow(slant, 3.0), edge = exp(-pow((1.0 - r) / (0.016 + px), 2.0));
  float gleam = pow(max(0.0, dot(n, normalize(vec3(-0.5, 0.3, 0.81)))), 40.0) + 0.35 * pow(max(0.0, dot(n, normalize(vec3(0.55, 0.5, -0.2)))), 14.0);
  // Light runs over it from where it was pushed.
  float off = length(p + vec2(cos(self.x), sin(self.x))), front = exp(-pow((off - self.y * 4.2) / 0.16, 2.0)) * exp(-self.y * 3.0);
  float clear = form.z, near = step(0.0, form.y), face = mix(0.5, 1.0, near);
  float much = (0.05 + 0.07 * clear + rim * (0.34 + 0.3 * clear) + edge * 0.85 * near + line * (0.3 + 0.45 * clear) + wide * 0.1 + node * 0.5
    + gleam * 0.7 * near + front * 0.9) * face * in_;
  float up = form.w * 2.2 - 1.1 - p.y; much = much * smoothstep(0.0, 0.05, up) + exp(-up * up * 300.0) * step(form.w, 0.999) * in_ * 0.9;
  vec3 c = mix(vec3(0.34, 0.5, 0.98), vec3(0.95, 0.98, 1.0), clamp(edge * 0.8 + line * 0.5 + gleam + front + node, 0.0, 1.0));
  gl_FragColor = vec4(c * much, clamp(much * 0.5, 0.0, 0.85)) * self.z;
}`;
