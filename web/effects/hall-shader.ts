import { ArenaWell } from '../arenas/arena-well';
import { noise } from './effect-shader';
import { summed } from './summed-light';

// What draws an arena's floor and all that stands on it on the one canvas (OR-14180), beside the effects' own pictures.
// Each is told its numbers by the names of effect-shader's corners. field is the light that lies on the floor, over the
// whole of the view (summed-light.ts). under: that and the sky's together, in the colour they come to, and no more of
// them than twice what is lit, which is the most that the canvas can lay.
const lit = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood; uniform sampler2D field;
${summed}
vec3 under(vec4 sky, float much, vec2 uv) {
  return held(sky.rgb * (1.0 + much * sky.a * summed(texture2D(field, uv).rgb)), 1.5, 2.0);
}`;

// The sky's light and the fires' together, laid over the floor: the canvas has what is there taken twice as many times
// as this. at: where its light is read. form: how much of it there is. sky: its light; and how much the fires' counts
// for, which is more the less there is of the sky's.
export const shine = `${lit} uniform vec4 sky;
void main() { gl_FragColor = vec4(0.5 * under(sky, form.x, at), 0.5); }`;

// What stands, told once in squares of the floor: place, a point of it as it is drawn, the row of the floor where
// its light is read, and how far off it is; shape, how much of that light it has. onto: how squares go on the canvas.
export const standing = `attribute vec4 place, shape; varying vec2 at; varying vec4 form, turned, self, stood;
uniform vec4 onto;
void main() {
  vec2 p = place.xy * onto.xy + onto.zw; form = shape; turned = self = stood = vec4(0.0);
  at = vec2(p.x, place.z * onto.y + onto.w) * 0.5 + 0.5; gl_Position = vec4(p, place.w, 1.0);
}`;

// What lies on the floor, told once in squares of it: place, a point of it and how far off it is.
export const lying = `attribute vec4 place; varying vec2 at; varying vec4 form, turned, self, stood; uniform vec4 onto;
void main() {
  at = place.xy; form = turned = self = stood = vec4(0.0);
  gl_Position = vec4(place.xy * onto.xy + onto.zw, place.w, 1.0);
}`;

// A picture of the page's own. form: how much of it there is; whether it is to be lit here; and how much of the fires'
// light it has. stood: where that is read; or in every point's own place (z), by how much of the view one is.
const shown = `void main() {
  vec4 c = own();
  if (form.y > 0.0) {
    vec2 read = stood.z > 0.5 ? gl_FragCoord.xy * stood.xy : stood.xy;
    c.rgb *= under(sky, form.z, read);
  }
  gl_FragColor = c * form.x;
}`;
export const picture = `${lit} uniform sampler2D shown; uniform vec4 sky;
vec4 own() { return texture2D(shown, at); }
${shown}`;
// The same of a floor, or of what hangs over it, about whoever plays. open: where they are on the canvas; how far
// about them it is open; and how: of what hangs over it so much less is left there, or if it is under 0, so much of
// what the floor wants of a middle grey is given to its dark places.
export const opened = `${lit} uniform sampler2D shown; uniform vec4 sky, open;
vec4 own() {
  vec4 c = texture2D(shown, at);
  float near = 1.0 - smoothstep(0.35, 1.0, length(gl_FragCoord.xy - open.xy) / open.z);
  if (open.w > 0.0) { return c * (1.0 - open.w * near); }
  c.rgb += max(vec3(0.0), vec3(0.3, 0.285, 0.28) * c.a - c.rgb) * -open.w * near;
  return c;
}
${shown}`;

// A tile of a storey. form: how much of it there is; and how much of the fires' light it has. fog: its colour, and how
// much of it there is between the eye and the storey. hole: where whoever plays is beneath it, on the canvas; how far
// about them it is open; and how much (ArenaWell).
export const storeyed = `${lit} uniform sampler2D shown; uniform vec4 sky, fog, hole;
void main() {
  vec4 c = texture2D(shown, at);
  c.rgb *= under(sky, form.z, gl_FragCoord.xy * stood.xy);
  c.rgb = mix(c.rgb, fog.rgb * c.a, fog.a);
  gl_FragColor = c * form.x * (1.0 - hole.w * smoothstep(1.0, ${ArenaWell.whole.toFixed(2)}, length(gl_FragCoord.xy - hole.xy) / hole.z));
}`;

// So many of them in one go, each of its own picture. turned: which that is. For things, which are small: over all of
// the view, to ask which costs a card eight times what the tiles do.
export const most = 12;
export const pictures = `${lit} uniform sampler2D ${Array.from({ length: most }, (_, i) => `s${i}`).join(', ')};
uniform vec4 sky;
vec4 own() {
${Array.from({ length: most }, (_, i) => `  if (turned.x < ${i}.5) { return texture2D(s${i}, at); }`).join('\n')}
  return vec4(0.0);
}
${shown}`;

// Somebody. form: how much darker they are, or paler, if it is under 0, or lighter than the dusk and as warm as they
// are, with all the shading of their form, if it is under -1, and under -2 in all their own colour, or past 1 how much
// of them has burnt away; how far down their picture the water comes, and how much of them is seen under it; and how
// much of the light that water throws they have. turned, self: a fire, which way it is, how strong, and the colour of
// its light, as one number (GlCard.packed). stood: where on them this is, from their breast, in squares; and how far
// the net has gone by as they walk. how: seconds; how pale the edge of them is, which the last of the daylight finds
// from above; and how far on the sheet that edge goes, each way. veil: where whoever plays is on the canvas, how far
// about them others are thinner who stand before them, and how far off they are; and thins: how much thinner.
export const figure = `precision highp float; varying vec2 at; varying vec4 form, turned, self, stood;
uniform sampler2D shown, net; uniform vec4 how, veil, thins;
float any(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 warmed(vec3 c, float a, vec4 fire) {
  float told = floor(fire.w + 0.5);
  vec3 glow = vec3(floor(told / 4096.0), floor(mod(told, 4096.0) / 64.0), mod(told, 64.0)) / 63.0;
  float side = clamp(0.5 + dot(stood.xy, fire.xy), 0.0, 1.0);
  return mix(c, glow * a, fire.z * (side > 0.5 ? mix(0.18, 0.55, side * 2.0 - 1.0) : 0.36 * side));
}
void main() {
  vec4 c = texture2D(shown, at);
  // In the open, by day, they are as bright as the ground that they stand on.
  c.rgb = form.x < -2.99 ? min(vec3(c.a), c.rgb * (-form.x - 3.0)) : form.x < -1.0 ? min(vec3(c.a),
    mix(vec3(dot(c.rgb, vec3(0.34, 0.5, 0.16))), c.rgb, form.x < -1.99 ? 1.0 : 0.62)
      * vec3(1.02, 1.0, 0.95) * (form.x < -1.99 ? 1.6 : 1.0 - 1.45 * (form.x + 1.0)))
    : form.x < 0.0 ? mix(c.rgb, vec3(0.97, 0.92, 1.0) * c.a, -form.x)
    : mix(c.rgb, vec3(0.063, 0.067, 0.118) * c.a, form.x > 1.0 ? 0.3 : form.x);
  // Whoever is black with soot gives little of a fire's light back.
  vec3 soot = c.rgb;
  c.rgb = warmed(warmed(c.rgb, c.a, turned), c.a, self);
  if (form.x <= 1.0) { c.rgb = mix(c.rgb, soot, 0.72 * smoothstep(0.62, 0.72, form.x)); }
  if (how.y > 0.0) {
    float over = texture2D(shown, at - vec2(0.0, how.w)).a + 0.5 * texture2D(shown, at - how.zw).a
      + 0.5 * texture2D(shown, at - vec2(-how.z, how.w)).a;
    c.rgb = mix(c.rgb, vec3(0.6, 0.7, 0.94) * c.a, how.y * clamp(1.0 - 0.5 * over, 0.0, 1.0)
      * smoothstep(0.55, 0.9, c.a));
  }
  if (form.w > 0.0) {
    vec2 p = vec2(stood.x + stood.z, stood.y); float t = how.x;
    c.rgb *= 1.0 + 3.2 * form.w * min(texture2D(net, p * 0.21 + t * vec2(0.008, 0.011), 1.0).r,
      texture2D(net, p * 0.15 + 0.37 + t * vec2(-0.006, 0.008), 1.0).r);
  }
  if (form.x > 1.0) {
    // Whoever fell turns to ash in their own shape, the darkest of them first, and crumbles from there. Past 2 it is a
    // fire that had them, and its edge glows.
    float fire = step(2.0, form.x), u = form.x - 1.0 - fire, light = dot(c.rgb, vec3(0.4, 0.45, 0.15));
    vec2 p = stood.xy * 9.0, f = fract(p * 3.0); f = f * f * (3.0 - 2.0 * f);
    float whole = mix(any(floor(p)), mix(mix(any(floor(p * 3.0)), any(floor(p * 3.0) + vec2(1.0, 0.0)), f.x),
      mix(any(floor(p * 3.0) + vec2(0.0, 1.0)), any(floor(p * 3.0) + 1.0), f.x), f.y), 0.7);
    float left = whole - max(0.0, u - 0.25) * 1.45, turn = smoothstep(0.0, 0.3, u + 0.12 * (whole - 0.5));
    vec3 ash = vec3(0.2, 0.19, 0.205) * c.a * 0.55 + light * vec3(0.5, 0.48, 0.5);
    c.rgb = mix(c.rgb, ash, turn * (1.0 - 0.35 * fire));
    c.rgb = mix(c.rgb, mix(vec3(0.62, 0.56, 0.66), vec3(1.0, 0.5, 0.16), fire) * c.a, smoothstep(0.14, 0.0, left) * step(0.02, u - 0.25) * (0.5 + 0.5 * fire));
    c *= smoothstep(-0.02, 0.03, left) * (1.0 - smoothstep(0.75, 1.0, u));
  }
  if (thins.x > 0.0 && gl_FragCoord.z < veil.w) {
    c *= 1.0 - thins.x * (1.0 - smoothstep(0.55, 1.0, length((gl_FragCoord.xy - veil.xy) * vec2(1.5, 1.0)) / veil.z));
  }
  gl_FragColor = c * (at.y > form.y ? form.z : 1.0);
}`;

// The outline of somebody over whatever hides them (OR-14400): a thin light line just about them, and a dark one as
// thin without it, so that it is seen on pale bodies and on a dark floor. form: how wide the one is on the sheet, each
// way; and how much of it there is. self: the box of their picture. line: its colour.
export const outline = `precision highp float; varying vec2 at; varying vec4 form, self; uniform sampler2D shown;
uniform vec4 line;
float there(vec2 p) {
  vec2 in_ = step(self.xy, p) * step(p, self.zw); return texture2D(shown, p).a * in_.x * in_.y;
}
float about(float far) {
  float most = 0.0;
  for (int i = 0; i < 12; i++) {
    float way = float(i) * 0.5235988; most = max(most, there(at + vec2(cos(way), sin(way)) * form.xy * far));
  }
  return most;
}
void main() {
  float own = smoothstep(0.3, 0.7, there(at)), in_ = about(1.0) * (1.0 - own), out_ = about(1.75) * (1.0 - own);
  gl_FragColor = vec4(line.rgb * in_, max(in_, 0.72 * out_)) * form.z;
}`;

// Their shadow along the floor: their own outline, dark and sharp at the feet, fainter and softer the further off.
// form: how dark it is; how much of the sheet a square is, each way. self: the box of their picture on it.
export const shade = `precision highp float; varying vec2 at; varying vec4 form, self, stood; uniform sampler2D shown;
float there(vec2 p) {
  vec2 in_ = step(self.xy, p) * step(p, self.zw); return texture2D(shown, p).a * in_.x * in_.y;
}
void main() {
  float up = stood.x, sum = 0.0, near; vec2 wide = form.yz * (0.012 + 0.11 * up);
  for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) {
    near = (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
    sum += near * there(at + vec2(x, y) * wide);
  } }
  float dark = up < 0.5 ? mix(0.92, 0.74, up * 2.0) : mix(0.74, 0.2, min(1.0, up * 2.0 - 1.0));
  gl_FragColor = vec4(vec3(0.031, 0.027, 0.055), 1.0) * form.x * dark * sum / 16.0;
}`;

// Somebody turned over in still water, from the line where they meet it: darker, and trembling more aside the further
// from it. form: how much of the sheet a square is across; seconds. self: the box of their picture. stood: where it is
// on the floor, and the row of that line.
export const mirror = `${noise}
uniform sampler2D shown;
void main() {
  float t = form.y, down = stood.y - stood.z; vec2 p = at;
  p.x += form.x * (0.03 + 0.11 * down) * (noise(vec2(stood.x * 0.7 + t * 0.11, stood.y * 1.7 - t * 0.16))
    + 0.45 * noise(vec2(stood.x * 2.3 - t * 0.13, stood.y * 4.1 + t * 0.25)));
  vec2 in_ = step(self.xy, p) * step(p, self.zw); vec4 c = texture2D(shown, p) * in_.x * in_.y;
  c.rgb = mix(c.rgb, vec3(0.04, 0.055, 0.11) * c.a, 0.45);
  gl_FragColor = c * (0.66 - 0.24 * down);
}`;

// A mark on the floor: a ring, a light line between two dark; where a blow has gone round, a band; or the mouth of a
// hole. at: from its middle, one being its edge. form: which of them it is; how strong; and for a ring how many points
// its edge is from its middle, and how many its lines are thick to one; for a blow from where it goes, and how far.
export const mark = `precision highp float; varying vec2 at; varying vec4 form, self;
uniform vec4 line, ground;
float near(float d, float half_) { return smoothstep(half_ + 0.7, half_ - 0.7, d); }
void main() {
  float d = length(at);
  if (form.x < 0.5) {
    float off = abs(d - 1.0) * form.z, in_ = near(off, 0.875 * form.w), out_ = near(off, 1.75 * form.w);
    // Of one that fills, as much as has: from the top of it round by the right.
    float way = mod(atan(at.x, -at.y), 6.2831853) / 6.2831853;
    gl_FragColor = vec4(mix(ground.rgb, line.rgb, in_), 1.0) * out_ * form.y * step(way, self.x);
  } else if (form.x < 1.5) {
    float way = mod(form.z - atan(at.y, at.x), 6.2831853);
    gl_FragColor = vec4(line.rgb, 1.0) * step(way, form.w) * step(0.72, d) * step(d, 1.0) * form.y;
  } else {
    float in_ = smoothstep(1.0, 0.94, length(at / vec2(0.71, 0.77))), out_ = smoothstep(1.0, 0.94, d) * 0.55;
    gl_FragColor = vec4(mix(vec3(0.047, 0.039, 0.035) * out_, vec3(0.043, 0.035, 0.031), in_), max(out_, in_));
  }
}`;
