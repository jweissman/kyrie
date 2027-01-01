import { noise } from './effect-shader';
import { gusts } from './wind';

// The air of a place, for the card alone (DR-713): each puff, bank and flake is told once where it belongs, and its
// corners work out from the time and the wind where it is now. So the page does nothing for any of them in a frame,
// however many there are.
// place: which corner; and two numbers of its own, from 0 to 1. shape: where it is at home on the floor; how high over
// it; and how much of it there is. turn: how long it lasts, in seconds; how large it is, in squares; how high it goes;
// and what it is. view: where the floor's first corner falls, its points to a square. page: the canvas's size, and the
// floor's first line and how many squares it goes down, by which whatever stands before a thing hides it.
const head = `attribute vec4 place, shape, turn, own, stands;
varying vec2 at; varying vec4 form, turned, self, stood;
uniform highp vec4 view, page;
${gusts}
vec4 put(vec2 p, float up, vec2 corner, float near) {
  vec2 on = view.xy + (p - vec2(0.0, up)) * view.z + corner;
  float deep = 0.8 - 1.6 * clamp((p.y + near - page.z) / page.w, 0.0, 1.0);
  return vec4(on.x / page.x * 2.0 - 1.0, 1.0 - on.y / page.y * 2.0, deep, 1.0);
}`;

// Smoke goes straight up out of a chimney, and is taken by the wind as it slows. Each puff grows as it goes and is gone
// before it is begun again, so that none is seen to leave.
export const smokeCorners = `${head}
void main() {
  float t = wind.w, life = turn.x, u = fract(place.z + t / life), born = t - u * life;
  float blows = 0.62 + 0.76 * gust(shape.xy, born + 0.45 * u * life);
  float up = turn.z * (1.0 - pow(1.0 - u, 1.7)), far = wind.z * life * pow(u, 1.45) * blows;
  vec2 aside = vec2(-wind.y, wind.x) * (place.w - 0.5) * 1.6 * u;
  vec2 p = shape.xy + wind.xy * far + aside; float size = turn.y * (0.55 + 3.4 * pow(u, 0.8));
  at = place.xy; form = vec4(smoothstep(0.0, 0.1, u) * pow(1.0 - u, 1.25) * shape.w, u, size, turn.w);
  self = vec4(place.zw * 64.0, 0.0, 0.0); stood = vec4(p - vec2(0.0, shape.z + up), 0.0, 0.0); turned = vec4(0.0);
  gl_Position = put(shape.xy + vec2(wind.x * far, 0.0) + vec2(0.0, aside.y), shape.z + up - wind.y * far * 0.5,
    place.xy * size * view.z, 0.0);
}`;
// light: how light the sky is that it is seen against. fire: the colour that is under it as it leaves.
export const smoke = `${noise}
uniform vec4 light, fire;
void main() {
  float d = length(at); if (d >= 1.0) { discard; }
  vec2 p = at * 1.15 + self.xy; float n = cloud(p + vec2(0.0, form.y * 1.6));
  float thick = smoothstep(1.0, 0.25, d + 0.24 * n) * form.x;
  // Its upper side has the sky, and its under side is dark.
  float side = clamp(0.5 - 0.42 * at.y - 0.22 * at.x + 0.3 * n, 0.0, 1.0);
  vec3 c = light.rgb * mix(0.34, 1.0, side) + fire.rgb * form.w * exp(-form.y * 11.0);
  gl_FragColor = vec4(c, 1.0) * thick * 0.5;
}`;

// Fog lies, and all of it is one field that drifts: a bank is only where that field is seen. So banks that meet are one.
export const fogCorners = `${head}
void main() {
  float size = turn.y; vec2 p = shape.xy + place.xy * vec2(size, size * turn.z);
  at = place.xy; stood = vec4(p, 0.0, 0.0);
  form = vec4(shape.w * (0.8 + 0.2 * sin(wind.w * 0.11 + place.z * 6.28)), 0.0, 0.0, 0.0);
  turned = vec4(wind.xy * wind.z * wind.w * 0.32, 0.0, 0.0); self = vec4(0.0);
  gl_Position = put(p, 0.3, vec2(0.0), 0.9);
}`;
export const fog = `${noise}
uniform vec4 light;
void main() {
  float d = length(at); if (d >= 1.0) { discard; }
  vec2 p = (stood.xy - turned.xy) * vec2(0.26, 0.42);
  // It is folded by a slower field of its own, or it would only slide.
  p += 0.55 * vec2(noise(p * 0.5 + 3.0 + turned.xy * 0.05), noise(p * 0.5 + 31.0 - turned.xy * 0.04));
  float n = cloud(p), edge = 1.0 - d; edge = edge * edge * (3.0 - 2.0 * edge);
  float thick = edge * smoothstep(-0.95, 1.1, n + 0.5 * edge) * form.x;
  gl_FragColor = vec4(light.rgb * (0.86 + 0.16 * n), 1.0) * thick * 0.62;
}`;

// What is small and falls, or goes up: ash, which is slow and sinks; sparks, which rise and die; and leaves, which turn
// over as they fall, and are taken along the ground by a gust. turn's last says which: 0, 1 or 2.
export const flakeCorners = `${head}
void main() {
  float t = wind.w, life = turn.x, u = fract(place.z + t / life), kind = turn.w, a = place.w * 6.2831853;
  float born = t - u * life, blows = 0.5 + 0.9 * gust(shape.xy, born + 0.6 * u * life), up, size = turn.y, much;
  vec2 p = shape.xy, sway = vec2(sin(t * (0.7 + place.w) + a), cos(t * (0.53 + place.w * 0.8) + a * 2.0));
  float far = wind.z * life * blows, spin = a + t * (place.w - 0.5) * 1.4, turns = 1.0;
  if (kind < 0.5) {
    up = turn.z * (1.0 - u); p += wind.xy * far * (u - 0.5) * 0.7 + sway * 0.22;
    much = smoothstep(0.0, 0.14, u) * smoothstep(1.0, 0.84, u); turns = 0.55 + 0.45 * sin(t * 1.1 + a);
  } else if (kind < 1.5) {
    up = turn.z * (1.0 - pow(1.0 - u, 1.5)); p += wind.xy * far * u * u * 0.8 + sway * 0.16 * u;
    much = smoothstep(0.0, 0.05, u) * pow(1.0 - u, 1.4); size *= 1.0 - 0.6 * u;
  } else {
    float down = min(1.0, u / 0.62), on = max(0.0, u - 0.62);
    up = turn.z * (1.0 - down) * (1.0 - 0.25 * down) + 0.25 * on * gust(p, t);
    p += wind.xy * far * (u - 0.4) * 0.75 + sway * (0.5 * (1.0 - down) + 0.05);
    much = smoothstep(0.0, 0.08, u) * smoothstep(1.0, 0.9, u);
    // It turns over as it falls, and lies nearly flat once it is down.
    turns = mix(cos(t * (2.1 + 1.7 * place.w) + a), 0.8, smoothstep(0.55, 0.7, u)); spin += sway.x * 0.9;
  }
  // One that would be less than a point is a point, and the fainter.
  float points = size * view.z, least = max(points, 1.1); much *= min(1.0, points / least + 0.25);
  vec2 c = place.xy * vec2(turns, 1.0) * least; c = vec2(c.x * cos(spin) - c.y * sin(spin), c.x * sin(spin) + c.y * cos(spin));
  at = place.xy; form = vec4(much * shape.w, kind, place.w, turns); turned = vec4(0.0); self = vec4(0.0);
  stood = vec4(0.0); gl_Position = put(p, shape.z + up, c, 0.05);
}`;
export const flake = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood; uniform vec4 light;
void main() {
  float kind = form.y, d = length(at); vec3 c; float a;
  if (kind < 0.5) {
    a = smoothstep(1.0, 0.35, d + 0.25 * sin(at.x * 5.0 + form.z * 40.0)) * 0.6; c = light.rgb * mix(0.55, 0.95, form.z);
  } else if (kind < 1.5) {
    a = smoothstep(1.0, 0.0, d); c = mix(vec3(1.0, 0.36, 0.08), vec3(1.0, 0.86, 0.5), a * a); a *= 0.95;
  } else {
    // Two arcs that meet in a point at each end, with a rib; its under side is the paler.
    float half_ = 0.46 * (1.0 - at.y * at.y); a = smoothstep(half_ + 0.06, half_ - 0.06, abs(at.x));
    c = form.z < 0.4 ? vec3(0.66, 0.28, 0.1) : form.z < 0.72 ? vec3(0.74, 0.5, 0.16) : vec3(0.42, 0.4, 0.17);
    c *= (form.w > 0.0 ? 1.0 : 1.3) * (1.0 - 0.3 * smoothstep(0.09, 0.02, abs(at.x)));
    c *= 0.28 + 0.9 * light.rgb;
  }
  gl_FragColor = vec4(c, 1.0) * a * form.x;
}`;
