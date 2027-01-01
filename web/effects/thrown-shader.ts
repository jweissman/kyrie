import { noise } from './effect-shader';

// The net of light where it is thrown off the floor of the water (DR-705), up over what stands beside it. It is a part
// more of the light that is there already: the canvas has what is there taken so many times as this, and added.
// at: where the light on the floor is read for it. form: how strong it is here; where in the net it is, in squares.
// how: seconds. sky: the light's own colour, and how much of the fires' it has.
export const thrown = `${noise}
uniform sampler2D net, field; uniform vec4 how, sky;
float read(vec2 p, float soft) { return texture2D(net, p, soft).r; }
// Two readings, slow, going two ways, and the darker kept; here and there, and now and then, there is none.
float water(vec2 p, float t) {
  float lit = min(read(p * 0.17 + t * vec2(0.0061, 0.0083), 1.2), read(p * 0.12 + 0.37 + t * vec2(-0.0047, 0.0064), 1.2));
  return 2.6 * lit * smoothstep(-0.7, 0.3, noise(p * 0.3 + t * vec2(0.05, 0.03)));
}
void main() {
  float lit = water(form.yz, how.x);
  vec3 s = min(texture2D(field, at).rgb, 0.8);
  gl_FragColor = vec4(form.x * lit * (sky.rgb + sky.a * s / (1.0 - s)), 0.0);
}`;
