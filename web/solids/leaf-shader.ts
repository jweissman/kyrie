import { Breeze } from './breeze';
import { grain, inPlace, seeing } from './solid-shader';
import { wells } from '../effects/well-shader';

// What is made of leaves: pictures of them that look at the eye, each moved by the wind as it comes to it. Those that
// grow from the ground are bent from their foot; those on a bough go with it, and tremble; those that are loose lie.
export const leafCorners = `#version 300 es
precision highp float; layout(location=0) in vec4 put4; layout(location=1) in vec4 look; layout(location=2) in float dark;
invariant gl_Position; uniform vec4 when, well, rows, course[12]; out vec3 at, n; out vec2 on; flat out vec3 told;
${seeing}${Breeze.words}${wells}
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float kind = look.x, t = when.x, size = abs(put4.w), own = fract(dot(put4.xyz, vec3(3.1, 7.7, 5.3)));
  float k = gust(put4.xy) * (looks.w > .5 ? smoothstep(50., 24., distance(put4.xyz, head.xyz)) : 1.), turn = look.y; bool grown = kind == 3. || kind == 4. || kind == 6., loose = kind == 5. || kind == 7.;
  vec3 p = put4.xyz, X = looks.w > .5 && look.x != 5. && look.x != 7. ? rightward() : vec3(1, 0, 0), Y = looks.w > .5 && !loose ? (grown ? vec3(0., 0., 1.) : upward()) : grown ? vec3(0., -.25, .97) : loose ? vec3(0, -1, 0) : vec3(0., -.6562, .7546);
  turn += look.w * k * (loose ? .0 : .1) * sin(t * (3.1 + own * 2.) + own * 40.);
  vec2 d = vec2(c.x * cos(turn) - c.y * sin(turn), c.x * sin(turn) + c.y * cos(turn));
  if (look.w < 0.) {
    // On the water: along its course from the spring, faster down each fall, and turning in the pools.
    float part = fract(put4.z + t / 46. + .03 * sin(own * 60.)); int i = 0; while (i < 10 && course[i + 1].w < part) { i++; }
    vec4 a = course[i], b = course[i + 1]; float s = (part - a.w) / (b.w - a.w); vec2 way = b.xy - a.xy; vec2 over_ = normalize(vec2(-way.y, way.x) + .001);
    bool falls_ = a.z - b.z > 1.; p = mix(a.xyz, b.xyz, falls_ ? vec3(s, s, s * s) : vec3(s)) + vec3(over_ * (own - .5) * (falls_ ? .7 : .9) * (1. + .4 * sin(part * 50. + own * 30.)), falls_ ? .25 : 0.);
    // Its shadow lies on the bed, away from the sun, and is gone where the water falls.
    if (look.w < -1.5) { p += vec3(-.16, .12, -.015); size = falls_ ? 0. : .92 * size; }
    turn += t * (.3 + own) * (own > .5 ? 1. : -1.); d = vec2(c.x * cos(turn) - c.y * sin(turn), c.x * sin(turn) + c.y * cos(turn)); k = 0.;
  }
  if (kind == 5. && look.w > 1.) {
    // Loose on the wind: each goes its own round over the garden, and comes down between two gusts.
    float far = gone(p.xy) * 1.9 + own * 30., trip = mod(far, 24.); p.xy += windy * (trip - 9.) + vec2(0., .8 * sin(far * .9 + own * 9.));
    p.z = .03 + 1.7 * smoothstep(.2, .9, k) * (.5 + .5 * sin(far * 1.7 + own * 20.)) * smoothstep(0., 3., trip);
    float roll = far * 2.2 + own * 50.; d = vec2(d.x * cos(roll), d.y); Y = normalize(vec3(0., -.7, .7 * sin(roll)));
  }
  float bent = grown ? (c.y * .5 + .5) * (c.y * .5 + .5) * size * 1.1 : .32;
  p.xy += windy * k * bent * look.w; p.z -= (grown ? k * k * .35 * bent : .1 * k) * look.w;
  if (!grown && !loose) { p += look.w * k * .07 * vec3(sin(t * 4.7 + own * 30.), 0., sin(t * 5.9 + own * 50.)); }
  at = p + (X * d.x + Y * (grown ? d.y + 1. : d.y)) * size;
  n = normalize(X * d.x + vec3(0., .2, 1.) * (d.y * .8 + .35) + vec3(0., .5, .2));
  on = (vec2(mod(kind, 4.), floor(kind / 4.)) + c * vec2(.5, -.5) * .985 + .5) / vec2(4., 2.);
  told = vec3(kind, look.z, abs(dark) * (.86 + .28 * own));
  // Those that are over whoever plays go one by one, each whole.
  vec3 root = look.w < 0. ? p : put4.xyz; vec4 middle = put(root); vec2 page2 = (middle.xy * .5 + .5) * page.zw;
  float here = dark < 0. || looks.w > .5 ? 1. : left(well, vec3(root.z - flip.z - (grown ? .6 : 2.2), root.y - rows.z, 0.), page2), goes = smoothstep(-.12, .12, here - .13 - .8 * fract(own * 7.3));
  at = root + (at - root) * goes; gl_Position = goes < .02 || put4.w < 0. && looks.w < .5 ? vec4(2., 2., 2., 1.) : put(at);
}`;
const shape = `uniform sampler2D leaves; in vec2 on;
float whole() { float a = texture(leaves, on).a; return clamp((a - .42) / max(fwidth(a), .08) + .5, 0., 1.); }`;
export const leafNear = `#version 300 es
precision highp float; in vec3 at; out vec4 colour; ${shape}
void main() { colour = vec4(whole()); }`;
// They are lit from before, and through them from behind, where they are yellower.
export const leafInks = (light: string): string => `#version 300 es
precision highp float; precision highp int; in vec3 at, n; flat in vec3 told; out vec4 colour; uniform vec4 flip, rows;
${shape}${grain}${inPlace}${light}
void main() {
  dayed();
  vec4 s = texture(leaves, on); if (s.a < .42) { discard; }
  vec3 N = normalize(n), L;
  vec3 green = mix(vec3(.018, .05, .022), vec3(.085, .125, .024), clamp(told.y, 0., 1.)); green = mix(green, vec3(.2, .078, .016), clamp(told.y - 1., 0., 1.));
  vec3 flower = mix(vec3(.72, .66, .56), vec3(.5, .035, .07), clamp(told.y, 0., 1.));
  vec3 ink = mix(green, flower, s.b) * (.18 + 1.15 * s.r * s.r) * told.z;
  if (told.x == 3.) { ink = mix(vec3(.03, .062, .016), vec3(.12, .165, .036), s.r * .75 + .3 * told.y) * told.z * (.4 + .55 * s.r); }
  bool tuft = told.x == 3.; if (tuft) { N = vec3(0., 0., 1.); }
  float fall = fallen(at, vec3(0., 0., 1.), L), to = dot(N, L);
  // Some of it comes through whatever shades them.
  fall = at.z > lo.z + 9. ? mix(.3 * lamp.w, fall, .72) : mix((tuft ? .11 : .17) * lamp.w, fall, .84);
  vec4 o = texture(open, (at - lo.xyz) / span.xyz); float air = max(.3, o.a * .8 + .12) * (1. - .5 * crown.w) * (told.x == 3. ? 2.6 : 1.);
  vec3 through = mix(ink * vec3(1.45, 1.6, .5), ink, s.b) * (.35 + .65 * s.r);
  vec3 c = ink * (skyInk * air * (.55 + .45 * N.z) + lampInk * fall * (.3 + .7 * max(0., to)))
    + through * lampInk * fall * (.55 + .45 * max(0., -to)) * (tuft ? .25 : .9);
  float y = at.y; c = mix(c, c * (1. + .5 * s.g), .5); if (told.z < .1) { c = vec3(.02, .05, .042) * (.5 + air); }
  c = hazed(c); colour = vec4(mix(none, c, faded(at)), looks.w > .5 ? dot(at - head.xyz, toward()) / 40. - 1. : .8 - 1.6 * clamp((y - rows.x) / rows.y, 0., 1.));
}`;
