import { noise } from './effect-shader';
import { summed } from './summed-light';

// The net of light where it is thrown off the floor of the water (DR-705): up over what stands beside it, and, larger
// and softer, down through the leaves of a tree. It is a part more of the light that is there already: the canvas has
// what is there taken so many times as this, and added.
// at: where the light on the floor is read for it. form: how strong it is here; where in the net it is, in squares; and
// whether it comes through leaves. how: seconds. sky: the light's own colour, and how much of the fires' it has.
export const thrown = `${noise}${summed}
uniform sampler2D net, field; uniform vec4 how, sky;
float read(vec2 p, float soft) { return texture2D(net, p, soft).r; }
// Two readings, slow, going two ways, and the darker kept; here and there, and now and then, there is none.
float water(vec2 p, float t) {
  float lit = min(read(p * 0.17 + t * vec2(0.0061, 0.0083), 1.2), read(p * 0.12 + 0.37 + t * vec2(-0.0047, 0.0064), 1.2));
  return 2.6 * lit * smoothstep(-0.7, 0.3, noise(p * 0.3 + t * vec2(0.05, 0.03)));
}
// The cells of it, and not its lines, are where the leaves let the light by: a spot is where two readings both have
// one. They go over and back by the wind, a slow one and a less slow, and do not all go at once.
float leaves(vec2 p, float t) {
  vec2 wind = vec2(0.9, 0.35) * (sin(t * 0.43 + p.x * 0.11) + 0.5 * sin(t * 0.97 + p.y * 0.17 + 1.3));
  float shut = read((p + 0.2 * wind) * 0.083, 2.6) + read((p.yx - 0.13 * wind.yx) * 0.059 + 0.41, 2.2);
  return 1.5 * smoothstep(0.3, 0.1, shut) * smoothstep(-0.25, 0.45, noise(p * 0.21 + t * 0.011));
}
void main() {
  float lit = form.w > 0.5 ? leaves(form.yz, how.x) : water(form.yz, how.x);
  gl_FragColor = vec4(form.x * lit * (sky.rgb + sky.a * held(summed(texture2D(field, at).rgb), 2.0, 4.0)), 0.0);
}`;
