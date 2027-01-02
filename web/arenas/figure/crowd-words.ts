import { Bone, Bones } from './bones';
import { Stature } from './stature';
import { Ink, Looks } from './inks';

// What the card is told of a figure. A corner is moved as its bones are in the two poses they are between, turned the
// way they face, and put on the page by the floor's own slant: the joints lie as the floor does, and what is round
// about them is seen as round (Space). Depth is by the row of the floor a part is over, as the pillars' is.
export const moved = `#version 300 es
precision highp float;
precision highp int;
in vec3 corner, middle, way;
in vec4 hung, one, two;
in float light;
in vec4 place, pose, leans;
uniform highp sampler2D poses;
uniform sampler2D looks;
uniform vec4 lens;
uniform vec2 canvas, rows;
uniform vec3 fall;
uniform vec4 eyes, looks_;
uniform float across;
uniform float black, time;
out vec3 colour, turned;
mat3x4 bone(int row, int n) {
  return mat3x4(texelFetch(poses, ivec2(n * 3, row), 0), texelFetch(poses, ivec2(n * 3 + 1, row), 0),
    texelFetch(poses, ivec2(n * 3 + 2, row), 0));
}
// What goes round the head by itself is turned about it before it is moved as the head is.
mat3x4 at(int row) {
  if (int(hung.x) == ${Bone.round}) { return bone(row, ${Bone.head}); }
  mat3x4 first = bone(row, int(hung.x));
  return hung.z > 0. ? first * (1. - hung.z) + bone(row, int(hung.y)) * hung.z : first;
}
// How far a number of this face moves the corner: the numbers are bytes, four to a point, after the colours.
vec3 trait(vec4 by) {
  if (by.xyz == vec3(0)) { return vec3(0); }
  int n = int(by.w);
  return by.xyz * (texelFetch(looks, ivec2(${Looks.colours} + n / 4, int(pose.w)), 0)[n % 4] * 2. - 1.);
}
const vec2 head = vec2(${Bones.still.head.slice(0, 2).map(n => n.toFixed(2)).join()});
vec3 about(vec3 p) {
  float c = cos(time * .7), s = sin(time * .7);
  return vec3(head + mat2(c, s, -s, c) * (p.xy - head), p.z);
}
float flatter(float high) {
  return high < .06 ? 1. : high < .46 ? 1. - .3 * (high - .06) / .4 : max(.46, .7 - .24 * (high - .46) / .34);
}
void main() {
  mat3x4 to = at(int(pose.x)) * (1. - pose.z) + at(int(pose.y)) * pose.z;
  float c = cos(place.w), s = sin(place.w);
  mat3 turn = mat3(c, s, 0, -s, c, 0, 0, 0, 1);
  vec3 whole = corner + trait(one) + trait(two), centre = middle;
  if (int(hung.x) == ${Bone.round}) { whole = about(whole); centre = about(centre); }
  vec4 form = texelFetch(looks, ivec2(${Looks.beast}, int(pose.w)), 0);
  bool adult = form.a > .5, skull = int(hung.x) == ${Bone.head} || int(hung.x) == ${Bone.round};
  bool shield = int(hung.x) == ${Bone.fore} && (int(hung.w) == ${Ink.wood} ||
    int(hung.w) == ${Ink.steel} || int(hung.w) == ${Ink.shield});
  bool held = int(hung.x) == ${Bone.right} || shield;
  if (adult && skull) {
    vec3 pivot = vec3(${Bones.still.head.join(', ')});
    centre = vec3(${Stature.centre.join(', ')});
    whole = centre + (whole - pivot) * ${Stature.head};
  } else if (adult && held) {
    centre = shield ? vec3(${Stature.shield.join(', ')}) : vec3(${Stature.wrist.join(', ')});
  } else if (adult && int(hung.x) >= ${Bone.skirt} && int(hung.x) < ${Bone.cloak}) {
    float ease = min(1., ${Stature.depth} + .5 * max(0., to[0].x - 1.));
    whole.x *= ease;
    centre.x *= ease;
  } else if (adult && int(hung.x) < ${Bone.foot}) {
    float axis = int(hung.x) < ${Bone.upper} ? 0. : middle.x;
    whole.x = mix(axis, whole.x, ${Stature.depth});
    centre.x = mix(axis, centre.x, ${Stature.depth});
  }
  vec3 p = vec4(whole, 1) * to, on = vec4(centre, 1) * to;
  vec3 normal = vec4(way, 0) * to;
  // Mixing two turns shortens the blade. Keep the interpolated wrist and rebuild
  // the rigid frame of the entire grasp there, including the normals.
  if (adult && int(hung.x) == ${Bone.right}) {
    vec3 knuckles = normalize(vec4(1, 0, 0, 0) * to);
    vec3 across = normalize(cross(vec4(0, 0, 1, 0) * to, knuckles));
    mat3 grip = mat3(knuckles, across, cross(knuckles, across));
    p = on + grip * (whole - centre);
    normal = grip * way;
  }
  if (adult) {
    // Turn the head as a solid, including everything worn on it.
    p.y = skull || held ? p.y - on.y * (1. - ${Stature.across}) : p.y * ${Stature.across};
    on.y *= ${Stature.across};
  }
  p = turn * p / 100.;
  on = turn * on / 100.;
  // Bent over their feet, which stay where they are.
  p.xy += leans.xy * max(0., p.z);
  on.xy += leans.xy * max(0., on.z);
  turned = turn * normal;
  colour = texelFetch(looks, ivec2(int(hung.w), int(pose.w)), 0).rgb * light * (1. - black);
  // Whether it is a beast; and how large it is, along the floor and from that to its crown.
  vec3 own = form.rgb * vec3(1, 255. / 64., 255. / 64.);
  vec2 size = own.yz;
  float high = p.z * size.y + place.z, deep;
  // From somebody's own eyes, as the solids about them are seen (OwnEyes).
  if (looks_.w > .5) {
    // Eyes are at one and a half squares, and a door is two and a quarter: whoever stands there is as tall as that asks.
    const float whole_ = 1.3;
    vec3 d = vec3(place.xy + p.xy * whole_ * (own.x > .5 ? 1. : size.x), place.z + p.z * size.y * whole_) - eyes.xyz;
    colour *= leans.z;
    vec2 c = cos(looks_.xy), s = sin(looks_.xy);
    float z = dot(d, vec3(c.x * c.y, s.x * c.y, s.y)), aside = dot(d.xy, vec2(-s.x, c.x));
    float over = dot(d, vec3(-c.x * s.y, -s.x * s.y, c.y));
    gl_Position = vec4(aside * looks_.z / across, over * looks_.z, (z / 40. - 1.) * z, z);
    return;
  }
  vec2 page;
  if (fall.z > 0.) {
    page = place.xy + p.xy * size.x + fall.xy * max(0., high);
    deep = fall.z;
  } else if (own.x > .5) {
    // A beast is long as well as tall, and is seen from one way throughout, or its legs would stand out from under it.
    page = place.xy + vec2(p.x, p.y * .8 - high);
    deep = .8 - 1.6 * clamp((place.y + p.y + high * .8 - rows.x) / rows.y, 0., 1.);
  } else {
    vec3 off = p - on;
    page = place.xy + size * vec2(p.x, on.y * flatter(on.z) - on.z * 1.15 + off.y * .6562 - off.z * .7546);
    page.y -= place.z * 1.15;
    // A skirt counts as a little nearer than it is, so that no knee shows through it.
    float skirt = hung.x >= ${Bone.skirt}. && hung.x < ${Bone.cloak}. ? .05 : 0.;
    deep = .8 - 1.6 * clamp((place.y + (p.y + skirt) * size.x + high * .06 - rows.x) / rows.y, 0., 1.);
  }
  vec2 put = (page - lens.xy) * lens.z / canvas * 2. - 1.;
  gl_Position = vec4(put.x, put.y * lens.w, deep, 1);
}`;
// The light is the sum that the floor's own things are lit by; round the edge of a form it is a little darker.
export const lit = `#version 300 es
precision mediump float;
in vec3 colour, turned;
uniform vec4 shade;
uniform highp vec4 looks_;
out vec4 shown;
void main() {
  if (shade.a > 0.) { shown = vec4(shade.rgb * shade.a, shade.a); return; }
  vec3 n = normalize(turned);
  // What is seen is turned to the eye, whatever its corners are; and from within, the other way.
  if (!gl_FrontFacing) { n = -n; }
  // From somebody's own eyes all sides are seen, and the sky and the sun are on each as it is turned.
  if (looks_.w > .5) {
    shown = vec4(colour * (.38 + .12 * n.z + .3 * max(0., dot(n, vec3(-.63, .5, .6)))) * (gl_FrontFacing ? 1. : .62), 1);
    return;
  }
  const vec3 eye = vec3(0, .7546, .6562);
  float toward = dot(n, eye);
  if (toward < 0.) { n = normalize(n - eye * toward); }
  float faces = dot(n, vec3(-.63, -.1, .97));
  float by = faces > 0. ? .69 + .43 * min(faces, 1.25) : .69 + .5 * max(-.53, faces);
  shown = vec4(colour * by * (.7 + .3 * smoothstep(0., .45, max(0., toward))) * (gl_FrontFacing ? 1. : .62), 1);
}`;
