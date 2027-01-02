import { Kinds } from './solid-kinds';

// What is laid in blades: thatch, and turf with the earth that feet have bared in it. Both are seen from some way
// above, where a blade is a point wide or less, so each is drawn in tufts first, every one with its lit side and its
// gap, and the blades come as one goes nearer.
// Straw lies down the slope in courses, and each course ends ragged over the next and throws a shade on it.
export const thatch = `void thatched() {
  vec3 m = normalize(n); float along = abs(m.x) > abs(m.y) ? at.y : at.x, down = -at.z * 1.42;
  float broad = noise(at * .9), mid = noise(at * 3.1 + 9.), s = along + .16 * (noise(vec3(along * .8, down * .9, 3.)) - .5);
  float reed = smoothstep(.25, .75, noise(vec3(s * 21., down * 1.7, 5.))), thin = noise(vec3(s * 47., down * 3.4, 9.)), lock = noise(vec3(s * 6.5, down * .8, 15.));
  float course = down / 1.25 + .34 * (noise(vec3(s * 5., 1.5, 7.)) - .5) + .32 * (noise(vec3(s * 23., down * 2., 2.)) - .5) + .2 * (mid - .5), f = fract(course);
  float old = smoothstep(.3, .7, broad);
  ink = mix(vec3(.2, .15, .085), vec3(.165, .14, .1), old);
  ink *= (.66 + .42 * reed) * (1. + .7 * (thin - .5) * seen(px, .09)) * (.72 + .56 * lock);
  // Tufts that stand a little proud, and the dark between them.
  ink *= 1. - .45 * smoothstep(.42, .3, noise(vec3(s * 15., down * 3.1, 25.)));
  ink *= mix(.8, 1., smoothstep(0., .14, f)) * (1. + .07 * smoothstep(.6, .97, f));
  ink = mix(ink, vec3(.06, .075, .025) * (.5 + .8 * reed), .6 * smoothstep(.56, .74, noise(at * vec3(.9, .9, 1.3) + 21.) + .2 * (reed - .5)));
  // Where it is cut, at the eaves and the gables, its ends are seen.
  float cut = smoothstep(.45, .3, m.z); ink = mix(ink, vec3(.17, .128, .075) * (.45 + 1.1 * noise(at * 23.)), cut); gloss = .05;
}
`;
export const turf = `// How high the tufts stand at a place, and the same a little nearer the sun, by which one side of each is lit.
float tufts(vec2 p) { return noise(vec3(p * vec2(8.5, 6.), 1.)) * .6 + noise(vec3(p * vec2(19., 12.), 6.)) * .4; }
void grassed() {
  // By where it is in the place, and not in its piece, or the pieces' edges would be seen.
  float broad = noise(at * .9), mid = noise(at * 3.1 + 9.);
  float tuft = noise(at * vec3(6.5, 4.2, 1.)), blade = noise(at * vec3(21., 9., 1.)) * seen(px, .05), k = gust(at.xy);
  float high = tufts(at.xy), lit = (high - tufts(at.xy + vec2(-.035, -.06))) * seen(px, .16), gap = smoothstep(.43, .33, high) * seen(px, .16);
  float bare = smoothstep(.55, .72, noise(at * .33 + 5.) * .7 + .3 * mid);
  ink = mix(vec3(.022, .05, .014), vec3(.07, .105, .026), tuft * .7 + blade * .5 + .25 * (broad - .5));
  ink = mix(ink, ink * vec3(1.35, 1.1, .8), smoothstep(.5, .75, noise(at * vec3(2.3, 2.3, 1.) + 13.)) * .6);
  ink = mix(ink, vec3(.075, .055, .032) * (.6 + .8 * tuft), bare * .6);
  // The edge of a path is a ragged one, of tufts that stand in it.
  float trod = smoothstep(.36, .5, edge + .5 * (tuft - .5) + .25 * (mid - .5) + .5 * (high - .5) * seen(px, .16));
  vec2 g = at.xy * 3.1, cell = floor(g); float odd = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5), other = fract(odd * 91.7);
  // Trodden earth is no fur: it is grit, and dips, and a stone here and there.
  vec3 earth = vec3(.088, .066, .04) * (.72 + .45 * mid + .25 * (broad - .5)) * (1. + .5 * (noise(at * vec3(15., 15., 3.)) - .5) * seen(px, .16) + .5 * (noise(at * vec3(37., 37., 3.)) - .5) * seen(px, .07));
  vec2 s = g - cell - .25 - .5 * vec2(other, fract(other * 53.)); float wide = .05 + .17 * pow(fract(odd * 17.), 2.), stone = length(s * vec2(1., 1.35)) + .05 * (noise(at * 21.) - .5);
  float there = step(.8, odd) * seen(px, .2); earth *= 1. - .45 * there * smoothstep(wide * 1.5, wide, length((s - vec2(.03, .05)) * vec2(1., 1.35)));
  earth = mix(earth, vec3(.15, .135, .11) * (.75 + .5 * fract(odd * 31.)) * (1. - 2.2 * (s.x + s.y)), there * smoothstep(wide, wide * .75, stone));
  // Blade by blade, and a daisy here and there where nobody walks.
  float thin = (noise(at * vec3(58., 19., 9.)) - .5) * seen(px, .04) + (noise(at * vec3(31., 10., 9.) + 7.) - .5) * seen(px, .07);
  ink *= (1. + thin * 1.5) * (1. + 2.1 * lit) * (1. - .42 * gap);
  ink = mix(ink, earth * (1. + thin * .4), trod * .92); bare = max(bare, trod);
  float daisy = length(g - cell - .25 - .5 * vec2(other, fract(other * 53.))) * step(.9, odd + .3 * (mid - .5)) + step(odd + .3 * (mid - .5), .9);
  ink = mix(ink, mix(vec3(.5, .5, .46), vec3(.5, .33, .03), smoothstep(.055, .03, daisy)), smoothstep(.13, .09, daisy) * (1. - trod) * seen(px, .08) * step(.5, N.z));
  float bank = smoothstep(-.03, -.13, at.z); bank = max(bank, smoothstep(-.1, -.4, edge)); ink = mix(ink, vec3(.05, .042, .03) * (.5 + tuft), bank); wet = bank * .25;
  ink *= 1. + (1. - bare) * max(0., k - .2) * (.35 + .5 * sin(blown(at.xy) * 5. + tuft * 5.)) * .8; gloss = .05;
}
`;
export const laid = `else if (${Kinds.is('grass')}) { grassed(); } else if (${Kinds.is('thatch')}) { thatched(); }`;
