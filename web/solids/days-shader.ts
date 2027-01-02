import { SolidDays } from './solid-days';

// The card's words for a place that the day goes on along (SolidDays), and for the ground of it.
export class DaysShader {
  // suns: three rows to each of its parts; lamps: the way to each sun and how bright that is; inks: its colour, and the
  // row of squares where the part ends; skies: the colour of each sky. dayed is asked first, at each point.
  static readonly light = `uniform highp sampler2DArrayShadow dark; uniform vec4 suns[15], lamps[5], inks[5], skies[5];
vec3 lampInk, skyInk; vec4 sunny; int part;
#define lamp sunny
void dayed() {
  int i = 0; float by = 0.;
  for (int k = 0; k < 4; k++) { float to = inks[k].w; if (at.x > to - ${SolidDays.over}.) { i = k; by = smoothstep(to - ${SolidDays.over}., to + ${SolidDays.over}., at.x); } }
  sunny = mix(lamps[i], lamps[i + 1], by); sunny.xyz = normalize(sunny.xyz);
  lampInk = mix(inks[i].rgb, inks[i + 1].rgb, by); skyInk = mix(skies[i].rgb, skies[i + 1].rgb, by);
  part = by > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) ? i + 1 : i;
}
vec3 sunned(vec3 p) { vec4 q = vec4(p, 1.); return vec3(dot(suns[part * 3], q), dot(suns[part * 3 + 1], q), dot(suns[part * 3 + 2], q)); }
float shut(vec3 p) { return texture(dark, vec4(p.xy, float(part), p.z)); }
`;
  // Pasture, the red litter of beeches, moss, needles and heather, one going over into the next by patches; earth or rock
  // where it is steep; trodden where one walks; and stones and mud by the water.
  static readonly land = `
void landed() {
  float tuft = noise(at * vec3(6.5, 4.2, 1.)), leafs = noise(at * vec3(19., 14., 6.)), fine = noise(at * vec3(44., 21., 9.)) * seen(px, .05) + .5 * (1. - seen(px, .05));
  float x = at.x + 16. * (noise(at * .21) - .5) + 5. * (mid - .5), patch_ = noise(at * .5 + 21.);
  vec3 grass = mix(vec3(.03, .062, .014), vec3(.12, .15, .038), tuft * .6 + fine * .35 + .3 * (broad - .5));
  vec3 beech = mix(vec3(.085, .03, .011), vec3(.3, .125, .036), leafs * .75 + fine * .45 - .1);
  beech = mix(beech, vec3(.045, .075, .018) * (.6 + tuft), smoothstep(.6, .74, patch_) * .8);
  vec3 moss = mix(vec3(.02, .045, .014), vec3(.07, .115, .026), tuft * .5 + fine * .5); moss = mix(moss, beech * .7, smoothstep(.45, .3, patch_) * .7);
  vec3 pine = mix(vec3(.05, .032, .02), vec3(.17, .105, .06), leafs * .5 + fine * .5); pine = mix(pine, vec3(.07, .09, .03) * (.5 + tuft), smoothstep(.56, .7, patch_) * .7);
  vec3 heath = mix(vec3(.05, .035, .04), vec3(.24, .1, .2), smoothstep(.3, .75, tuft * .6 + leafs * .4) * smoothstep(.25, .55, patch_ + .2 * mid)); heath = mix(heath, vec3(.13, .125, .05) * (.5 + tuft), smoothstep(.5, .32, patch_) * .8);
  ink = mix(grass, beech, smoothstep(-6., 6., x - inks[0].w)); ink = mix(ink, moss, smoothstep(-6., 6., x - inks[1].w));
  ink = mix(ink, pine, smoothstep(-6., 6., x - inks[2].w)); ink = mix(ink, heath, smoothstep(-6., 6., x - inks[3].w));
  float stony = smoothstep(-8., 8., x - inks[1].w), steep = smoothstep(.8, .66, N.z + .16 * (mid - .5));
  vec3 earth = mix(vec3(.055, .036, .022), vec3(.15, .1, .062), mid * .6 + leafs * .5);
  ink = mix(ink, earth, steep * (1. - stony));
  float bare = steep * stony, trod = smoothstep(.3, .62, edge + .5 * (tuft - .5) + .3 * (mid - .5));
  if (bare > .01) { vec3 was = ink; rocky(); ink = mix(was, ink, bare); wet = 0.; }
  float wood = smoothstep(-8., 8., x - inks[0].w) * smoothstep(8., -8., x - inks[3].w);
  ink = mix(ink, mix(vec3(.25, .19, .12), vec3(.15, .105, .068), wood) * (.6 + .5 * leafs + .25 * fine), trod * (.9 - .25 * wood * smoothstep(.5, .7, leafs)));
  float bank = smoothstep(-.1, -.5, edge); ink = mix(ink, mix(vec3(.05, .045, .035), vec3(.17, .16, .14), smoothstep(.4, .7, noise(at * 5.2))) * (.6 + .6 * fine), bank); wet = bank * .45; gloss = .05;
}
`;
}
