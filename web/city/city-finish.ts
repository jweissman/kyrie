// What is done to the whole picture once it is drawn: a glow about whatever is very bright, and as much light as a page
// can show.
export const over = `#version 300 es
precision highp float;
out vec2 uv;
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1); uv = p * .5 + .5; gl_Position = vec4(p, 0, 1); }`;
// step: one point of what is read; least: how bright a point must be to be counted, at the first time of it.
export const spread = `#version 300 es
precision highp float;
in vec2 uv; uniform sampler2D from; uniform vec3 step_; out vec4 colour;
vec3 read(vec2 off) { vec3 c = min(texture(from, uv + off * step_.xy).rgb, vec3(12)); float b = max(c.r, max(c.g, c.b));
  return step_.z > 0. ? c * max(0., b - step_.z) / max(b, 1e-3) : c; }
void main() {
  vec3 c = read(vec2(0)) * 4.;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i % 2 * 2 - 1, i / 2 * 2 - 1);
    c += read(o) * 2. + read(i < 2 ? vec2(o.x * 2., 0) : vec2(0, o.x * 2.));
  }
  colour = vec4(c / 16., 1);
}`;
export const finish = `#version 300 es
precision highp float;
in vec2 uv; uniform sampler2D whole, near, mid, far; uniform vec3 how; out vec4 colour;
vec3 film(vec3 x) { return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  vec3 c = texture(whole, uv).rgb + (texture(near, uv).rgb * .5 + texture(mid, uv).rgb * .35 + texture(far, uv).rgb * .3) * how.y;
  c = film(c * how.x); float grey = dot(c, vec3(.3, .59, .11));
  // By night little is seen of a colour but what is lit.
  c = mix(c, grey * vec3(.82, .98, 1.3), how.z * (1. - smoothstep(.05, .4, c.r)));
  c = pow(mix(vec3(grey), c, 1.02), vec3(1. / 2.2));
  float d = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  colour = vec4(c + (d - .5) / 255., 1);
}`;
// A light on the ground about it, added to what is there: how high it is goes with it, by how strong it is.
export const glowing = `#version 300 es
precision highp float;
layout(location=0) in vec4 lamp; layout(location=1) in vec4 ink; uniform vec4 about; out vec2 on; out vec4 is;
void main() {
  on = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2. - 1.; is = vec4(ink.rgb, lamp.z);
  gl_Position = vec4(((lamp.xy + on * lamp.w - about.xy) * about.w) * 2. - 1., 0, 1);
}`;
export const glowing_ = `#version 300 es
precision highp float;
in vec2 on; in vec4 is; out vec4 colour;
void main() { float d = dot(on, on), a = max(0., 1. - d); a *= a / (1. + 7. * d); colour = vec4(is.rgb * a, is.a * a * (is.r + is.g + is.b)); }`;
