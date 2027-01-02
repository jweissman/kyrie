import { SolidDays } from './solid-days';

// The card's words for a place that the day goes on along (SolidDays), and for the ground of it.
export class DaysShader {
  // suns: three rows to each of its parts; lamps: the way to each sun and how bright that is; inks: its colour, and the
  // row of squares where the part ends; skies: the colour of each sky, and how much
  // of the sun the leaves there take. dayed is asked first, at each point.
  static readonly light = `uniform highp sampler2DArrayShadow dark; uniform vec4 suns[15], lamps[5], inks[5], skies[5];
vec3 lampInk, skyInk; vec4 sunny, leafy; int part; float next;
#define lamp sunny
#define crown leafy
void dayed() {
  int i = 0; float by = 0.;
  for (int k = 0; k < 4; k++) { float to = inks[k].w; if (at.x > to - ${SolidDays.over}.) { i = k; by = smoothstep(to - ${SolidDays.over}., to + ${SolidDays.over}., at.x); } }
  sunny = mix(lamps[i], lamps[i + 1], by); sunny.xyz = normalize(sunny.xyz);
  lampInk = mix(inks[i].rgb, inks[i + 1].rgb, by); skyInk = mix(skies[i].rgb, skies[i + 1].rgb, by);
  part = i; next = by; leafy = vec4(at.xy, 1e4, mix(skies[i].w, skies[i + 1].w, by));
}
// Where two parts meet, each throws its own shadow, and the one fades as the other comes.
float shaded(vec3 p, vec3 n) {
  float s = 0., turn = 6.283 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  for (int k = 0; k < 2; k++) {
    float much = k == 0 ? 1. - next : next; if (much < .01) { continue; }
    int i = part + k; vec4 q = vec4(p + n * .07, 1.); vec3 to = vec3(dot(suns[i * 3], q), dot(suns[i * 3 + 1], q), dot(suns[i * 3 + 2], q)) * .5 + .5;
    for (int j = 0; j < 5; j++) {
      float t = turn + float(j) * 2.4, r = sqrt((float(j) + .5) / 5.) * .0011;
      s += much * texture(dark, vec4(to.xy + vec2(cos(t), sin(t)) * r, float(i), to.z - .0012));
    }
  }
  return s / 5.;
}
`;
  // Pasture, the red litter of beeches, moss, needles and heather, one going over into the next by patches; earth or rock
  // where it is steep; trodden where one walks; and stones and mud by the water.
  static readonly land = `
void landed() {
  float tuft = noise(at * vec3(6.5, 4.2, 5.)), leafs = noise(at * vec3(19., 14., 15.)), fine = noise(at * vec3(44., 21., 30.)) * seen(px, .05) + .5 * (1. - seen(px, .05));
  float x = at.x + 16. * (noise(at * .21) - .5) + 5. * (mid - .5), patch_ = noise(at * .5 + 21.) + .22 * (leafs - .5) + .16 * (tuft - .5);
  vec3 grass = mix(vec3(.03, .062, .014), vec3(.12, .15, .038), tuft * .6 + fine * .35 + .3 * (broad - .5));
  vec3 beech = mix(vec3(.085, .03, .011), vec3(.2, .088, .034), leafs * .75 + fine * .45 - .1);
  beech = mix(beech, vec3(.045, .075, .018) * (.6 + tuft), smoothstep(.52, .8, patch_) * .8);
  vec3 moss = mix(vec3(.02, .045, .014), vec3(.07, .115, .026), tuft * .5 + fine * .5); moss = mix(moss, beech * .7, smoothstep(.5, .25, patch_) * .6);
  vec3 pine = mix(vec3(.05, .032, .02), vec3(.17, .105, .06), leafs * .5 + fine * .5); pine = mix(pine, vec3(.07, .09, .03) * (.5 + tuft), smoothstep(.56, .7, patch_) * .7);
  vec3 heath = mix(vec3(.05, .035, .04), vec3(.2, .095, .155), smoothstep(.3, .75, tuft * .6 + leafs * .4) * smoothstep(.25, .55, patch_ + .2 * mid)); heath = mix(heath, vec3(.13, .125, .05) * (.5 + tuft), smoothstep(.5, .32, patch_) * .8);
  ink = mix(grass, beech, smoothstep(-6., 6., x - inks[0].w)); ink = mix(ink, moss, smoothstep(-6., 6., x - inks[1].w));
  ink = mix(ink, pine, smoothstep(-6., 6., x - inks[2].w)); ink = mix(ink, heath, smoothstep(-6., 6., x - inks[3].w));
  float stony = smoothstep(-8., 8., x - inks[1].w), steep = smoothstep(.92, .6, N.z + .2 * (mid - .5) + .22 * (leafs - .5));
  vec3 earth = mix(vec3(.055, .036, .022), vec3(.15, .1, .062), mid * .6 + leafs * .5);
  ink = mix(ink, earth, steep * (1. - stony));
  float bare = steep * stony, trod = smoothstep(.12, .85, edge + .4 * (tuft - .5) + .3 * (mid - .5) + .3 * (leafs - .5));
  if (bare > .01) { vec3 was = ink; rocky(); ink = mix(was, ink, bare); wet = 0.; }
  float wood = smoothstep(-8., 8., x - inks[0].w) * smoothstep(8., -8., x - inks[3].w);
  ink = mix(ink, mix(vec3(.25, .19, .12), vec3(.15, .105, .068), wood) * (.6 + .5 * leafs + .25 * fine), trod * (.9 - .25 * wood * smoothstep(.5, .7, leafs)));
  ink *= .5 * finest(.9);
  float bank = smoothstep(-.1, -.5, edge); ink = mix(ink, mix(vec3(.05, .045, .035), vec3(.17, .16, .14), smoothstep(.4, .7, noise(at * 5.2))) * (.6 + .6 * fine), bank); wet = bank * .45; gloss = .05;
}
`;
}
