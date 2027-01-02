// Small water by day, as it is seen from over it: its bed, which the light plays on and which is lost where it is deep
// (edge: how deep it is there, told by GroveWater); what falls into it and the rock behind that, turned over in it; and
// fish, which go from whoever comes near (who: where they stand, and how high). shade: the row that it is fed at, and
// a hundred more where it runs.
export const gardenPool = `uniform vec4 who, struck;
const vec3 froth = vec3(.72, .84, .9);
// How far apart the top of it is, and how it leans.
vec3 leaning(vec2 p, bool runs) {
  float t = when.x; vec2 s = runs ? vec2(3.4, 1.5) : vec2(2.6, 3.2), go = runs ? vec2(0., -t * 1.5) : vec2(t * .1, -t * .16);
  vec2 a = p * s + go, b = p * s * 2.7 + go * 1.7; float e = .34, h = noise(vec3(a, t * .4)), k = noise(vec3(b, t * .6));
  vec2 lean = vec2(h - noise(vec3(a + vec2(e, 0.), t * .4)), h - noise(vec3(a + vec2(0., e), t * .4)))
    + .6 * vec2(k - noise(vec3(b + vec2(e, 0.), t * .6)), k - noise(vec3(b + vec2(0., e), t * .6)));
  // Rings go out from where it falls in, from every foot that is set by it, and from a stone that sounds.
  float from = mod(shade, 100.); vec2 c = p - vec2(falls.x, from + .75); float d = length(c);
  if (!runs) { lean += c / max(d, .1) * .1 * sin(d * 13. - t * 6.5) * smoothstep(2.4, .5, d) * smoothstep(.2, .6, d); }
  vec2 g = p - struck.xy; d = length(g); float out_ = struck.w * 1.7;
  lean += g / max(d, .1) * .5 * sin((d - out_) * 16.) * smoothstep(.45, .0, abs(d - out_)) * smoothstep(2.6, .2, struck.w) * step(abs(at.z - struck.z), .5);
  return normalize(vec3(lean * (runs ? .8 : .55), 1.));
}
// A carp, or its shadow: how much of a place on the bed it covers. They go each its own round, and away from whoever
// is near, and come back.
float carp(vec2 p, int i, vec2 c, out float gold) {
  float n = float(i), t = when.x * (.21 + .03 * n) + n * 2.3; gold = mod(n, 2.);
  vec2 at2 = c + vec2(1.55 * sin(t) + .3 * sin(t * 2.7), .95 * cos(t * 1.3 + n)), way = vec2(1.55 * cos(t) + .81 * cos(t * 2.7), -1.235 * sin(t * 1.3 + n));
  vec2 off = at2 - who.xy; float near = smoothstep(3.1, .7, length(off)) * step(abs(at.z - who.z), 1.); vec2 flee = normalize(off + vec2(.01, 0.));
  at2 += flee * near * 1.5; way = normalize(mix(normalize(way), flee, near * .8));
  vec2 d = p - at2; float u = dot(d, way), v = dot(d, vec2(-way.y, way.x)); v += .035 * sin(u * 14. + when.x * (5. + 9. * near) + n) * smoothstep(.1, -.3, u);
  float body = .074 * sqrt(max(0., 1. - pow((u + .02) / .28, 2.))) * (1. - .35 * smoothstep(.0, -.28, u)), tail = .085 * smoothstep(-.23, -.4, u) * step(-.41, u);
  return smoothstep(.014, -.008, abs(v) - max(body, tail)) * step(abs(u), .41);
}
vec3 pooled(vec3 L, float air, float fall) {
  bool runs = shade > 50.; float deep = edge, from = mod(shade, 100.), t = when.x; vec2 p = at.xy; vec3 W = leaning(p, runs);
  // The bed, drawn aside by the top of it: pebbles, and sand between them.
  vec2 b = p + W.xy * .5 * deep + vec2(0., -.22 * deep); float stones = noise(vec3(b * 5.2, 3.)), small = noise(vec3(b * 14., 7.));
  vec3 bed = mix(vec3(.15, .125, .08), vec3(.05, .066, .045), smoothstep(.3, .7, stones)) * (.45 + .9 * small);
  // And the net of light on it, which goes with the stream, finest where it is shallow.
  float net = netted(b + W.xy * .1, vec2(0., runs ? .8 : .06), 1.4 * deep);
  float sun = min(fall, 3.2), play = sun * .85 + .2 * lamp.w;
  vec3 c = bed * (skyInk * (.15 + air) * .6 + lampInk * (sun * .1 + play * 5. * net * (1. - .4 * deep)));
  if (!runs) { float gold, g2; for (int i = 0; i < 5; i++) {
    vec2 mid = vec2(falls.x, from + 2.75); float dark = carp(b + vec2(-.13, .1), i, mid, g2), fish = carp(b, i, mid, gold);
    c *= 1. - .6 * dark * smoothstep(.2, .5, deep);
    c = mix(c, mix(vec3(.32, .3, .26), vec3(.8, .25, .03), gold) * (skyInk * (.3 + air) + lampInk * (.3 + sun * .42)), fish * .85 * smoothstep(.2, .5, deep));
  } }
  c = mix(c, vec3(.005, .032, .026) * (skyInk * (.5 + air) + lampInk * sun * .5) * 1.6, smoothstep(.2, 1., deep) * .52);
  // What is turned over in it.
  vec3 R = reflect(-V, normalize(vec3(W.xy * .22, 1.))); float to = (p.y - from) / max(.05, -R.y); vec2 hit = vec2(p.x + R.x * to * 2., at.z + R.z * to);
  float white = smoothstep(falls.y * 1.1, falls.y * .3, abs(hit.x - falls.x)) * (.35 + .5 * noise(vec3(hit.x * 3.4, hit.y * .5 + t * 2., 1.)));
  float stone = noise(vec3(hit * vec2(.9, 1.6), 4.)), clear = .09 + .8 * pow(1. - clamp(dot(W, V), 0., 1.), 2.);
  c += clear * mix(vec3(.03, .045, .04) * (.3 + 1.1 * stone) + skyInk * .05 * air, vec3(.3, .36, .38), runs ? white * .25 : white * .8);
  // The sun on it, in small pieces.
  c += lampInk * sun * pow(max(0., dot(W, normalize(L + V))), 340.) * .9;
  float near2 = noise(vec3(p * vec2(6., 23.) + vec2(t * .3, -t * (runs ? 2.4 : .3)), t * .9)), far2 = noise(vec3(p * vec2(1.9, 3.4) + vec2(t * .12, 0.), t * .25 + 5.));
  c += lampInk * sun * .3 * smoothstep(.62, .9, near2) * smoothstep(.45, .75, far2) * smoothstep(.1, .4, deep);
  vec3 light = skyInk * (.28 + .4 * air) + lampInk * (.03 + sun * .13);
  // White where it runs fast and where it falls in, and thin along the bank.
  if (runs) { float run = noise(vec3(p.x * 9. + W.x * 2., p.y * 1.3 - t * 1.9, 1.)); c = mix(c, froth * light, smoothstep(.62, .84, run) * .45 * smoothstep(.1, .5, deep)); }
  else {
    vec2 f = (p - vec2(falls.x, from + .55)) * vec2(.62, 1.); float boil = smoothstep(1.05, .1, length(f) + .55 * (noise(vec3(p * 4.2, t * 1.3)) - .5) + .3 * (noise(vec3(p * 11., t * 2.)) - .5));
    c = mix(c, froth * light * 1.25, boil * (.35 + .65 * smoothstep(.3, .62, noise(vec3(p * 9., t * 2.4)))));
  }
  float lap = smoothstep(.2, .04, deep + .09 * (noise(vec3(p * 5., t * .5)) - .5)) * smoothstep(.0, .03, deep);
  return mix(c, froth * light, lap * .2 * smoothstep(.35, .6, noise(vec3(p * 7., t * .7))));
}`;
