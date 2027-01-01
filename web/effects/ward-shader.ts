import { BuiltStuffs } from '../built/built-stuffs';
import { chance, stuffs } from '../built/built-surface';
import { summed } from './summed-light';

// The buildings of a ward (BuiltMesh), seen as the storeys are: a square of height is so much up the page, and what is
// nearer the eye is larger about the middle of the view. eye: where the first square of the storey that is stood on is
// on the canvas, its points to a square, and how far off the eye is, in points. page: the middle of the view, and the
// canvas's size. lies: how high that storey is, where its rows begin and how many there are, and how high the floor is
// that the light is read from. A face that is turned from the eye is put out of sight: nothing else sorts those of one
// building, where no depth is kept.
export const wardCorners = `#version 300 es
precision highp float;
layout(location=0) in vec3 place; layout(location=1) in vec2 on; layout(location=2) in vec2 size;
layout(location=3) in vec4 way; layout(location=4) in vec4 kind;
uniform vec4 eye, page, lies;
out vec3 at, faces; out vec2 uv, lamp; flat out vec2 whole; flat out ivec4 made; out float near;
vec3 put(vec3 p) {
  float z = p.z - lies.x, k = eye.w / (eye.w - z * eye.z);
  return vec3((page.xy + (eye.xy + vec2(p.x, p.y - 1.15 * z) * eye.z - page.xy) * k) / page.zw * 2. - 1., k);
}
bool turned(vec3 p, vec3 n) {
  float z = p.z - lies.x;
  vec2 up = (eye.xy + vec2(p.x, p.y - 1.15 * z) * eye.z - page.xy) / (eye.w - z * eye.z) - vec2(0, 1.15);
  return n.z < dot(n.xy, up);
}
void main() {
  at = place; uv = on; whole = size; faces = way.xyz; made = ivec4(kind * 255. + .5);
  vec3 to = put(place); near = to.z * eye.z;
  lamp = put(vec3(place.xy + way.xy * .8, lies.w)).xy * vec2(.5, -.5) + .5;
  gl_Position = turned(place, way.xyz) ? vec4(2, 2, 2, 1) : vec4(to.x, -to.y, .8 - 1.6 * clamp((place.y + .004 * place.z - lies.y) / lies.z, 0., 1.), 1);
}`;
// sky: as the floor has it. fog: its colour, and how many squares down it is before most of a thing is gone in it.
// thin: how much of the building is left, of one; and how far over the storey that is stood on its foot stays, and all
// its edges with it, so that it is known for a building still. hole: as the storeys have it (storeyed), for the ground.
export const ward = `#version 300 es
precision highp float; precision highp int;
in vec3 at, faces; in vec2 uv, lamp; flat in vec2 whole; flat in ivec4 made; in float near;
uniform sampler2D field; uniform vec4 sky, fog, thin, lies, sun, hole;
out vec4 colour;
${chance}${stuffs}${summed}
void main() {
  float px = max(1. / near, .7 * max(length(dFdx(uv)), length(dFdy(uv)))), own = float(made.w) / 255.; vec3 n = normalize(faces);
  Made m = stuff(made.x, uv, n, own, px);
  float gives = 0.; vec3 glow = vec3(0);
  if (made.y == 5) {
    float half_ = whole.x * .5, x = uv.x - half_, up = clamp((uv.y - 1.1) / .7, 0., 1.), w = half_ * sqrt(max(0., 1. - up * up));
    if (abs(x) > w) { discard; }
    m.ink = mix(tint(140., 130., 114.), m.ink * .7, clamp((w - .1 - abs(x)) / px + .5, 0., 1.));
  } else if (abs(n.z) < .5 && whole.y > 0.) {
    vec4 w = windowed(uv, whole, made.yz, px); float there = fract(w.z + own * 3.7);
    m.ink = mix(m.ink, made.x == ${BuiltStuffs.of('ashlar')} ? tint(176., 166., 146.) : tint(84., 64., 48.), w.y * .85);
    m.ink = mix(m.ink, vec3(.014, .019, .03), w.x);
    glow = w.x * step(there, .42) * (.5 + .7 * fract(there * 31.)) * mix(vec3(1., .5, .16), vec3(1., .66, .3), fract(there * 57.)) * (1. - .3 * w.w);
    m.ink *= 1. - .25 * smoothstep(1.4, 0., uv.y) - .22 * smoothstep(1.1, 0., whole.y - uv.y) * step(uv.y, whole.y);
  }
  float toward = max(0., dot(m.way, sun.xyz));
  vec3 c = pow(m.ink * (sun.w * toward * vec3(.86, .92, 1.1) + (.2 + .24 * m.way.z) * vec3(.72, .84, 1.3)), vec3(.4545)) * sky.rgb;
  vec3 s = summed(texture(field, lamp).rgb) * .8 * exp(-max(0., at.z - lies.w) * .3);
  c *= held(1. + sky.a * s, 1.5, 2.);
  c += glow;
  c = mix(c, fog.rgb, 1. - exp(-max(0., lies.x - at.z) / fog.w));
  float keeps = 1.;
  if (thin.x < 1.) {
    vec2 e = min(uv, whole - uv); float edge = whole.x > 0. ? min(e.x, abs(n.z) < .5 ? e.y : 9.) : 9., up = at.z - lies.x;
    float stays = max(.62 * clamp((.07 - edge) / px + .5, 0., 1.), abs(n.z) < .5 ? .75 * smoothstep(thin.y, thin.y * .4, up) : 0.);
    keeps = mix(max(.07, stays), 1., thin.x);
  }
  colour = vec4(c, 1) * keeps * (1. - hole.w * smoothstep(1., .6, length(gl_FragCoord.xy - hole.xy) / hole.z));
}`;
