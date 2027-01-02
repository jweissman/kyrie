import { KeptLoop } from './kept-loop';
import { noise } from '../effect-shader';

// How what burns of it looks, by for how long it has: it glows before the fire, and is eaten after it.
const burns = `
void burns(float age, float fine, inout vec3 c, inout float seen) {
  if (age < -0.25) { return; }
  float eats = age * 2.1 + 0.35 * fine;
  c = mix(c, mix(vec3(1.0, 0.72, 0.3), vec3(0.75, 0.1, 0.02), smoothstep(0.1, 0.8, eats)), smoothstep(-0.25, 0.05, age));
  seen *= 1.0 - smoothstep(0.75, 1.0, eats);
}`;

// One rope of a web (DR-733): strands of silk drawn together, laid along a ribbon; at.x goes across it, from -1 to 1.
// It is thick where it is knotted, thin between, and frays into threads where it is made fast or torn. form: where
// this length of it begins and ends, in squares along the rope; how strongly it is seen; and a number of its own.
// turned: for how long it has burnt at either end, in seconds, below nothing where the fire is still to come; whether
// its far end frays; and how long the whole rope. A number of its own over two hundred is of a rope that was made:
// of hemp, brown, and laid tight all along.
const rope = `
void rope() {
  float hemp = step(150.0, form.w), s = mix(form.x, form.y, at.y), loops = max(0.0, -turned.z), x = at.x / mix(1.0, 0.35 + 0.65 * sin(3.14 * at.y), loops), age = mix(turned.x, turned.y, at.y), own = form.w - 200.0 * hemp, best = -9.0, side = 0.0, whole = 0.0;
  float rest = max(0.0, turned.w - s), frays = max(0.0, turned.z) * exp(-rest * 2.6), splays = max(exp(-min(s, rest) * 5.0) * (1.0 - hemp), frays), thick = 0.34 + 0.16 * noise(vec2(s * 2.7, own)) + 0.46 * splays;
  ${KeptLoop.of('k', 0, 5)}
    float n = float(k) * 1.2566 + own, turn = n + s * mix((1.3 + 0.4 * sin(n * 3.0)) / (0.3 + splays), 11.0, hemp);
    // Frayed, each strand goes its own way, thins, and ends where it will.
    float ends = rest - 0.5 * fract(n * 7.31) * max(0.0, turned.z), thins = 1.0 - 0.72 * frays; if (ends < 0.0) { continue; }
    float d = (x - thick * mix(sin(turn) + 0.5 * noise(vec2(s * 3.0, n * 7.0)), float(k) * 0.5 - 1.0 + 0.5 * noise(vec2(s * 5.0, n * 7.0)), frays * frays)) / ((0.13 + 0.12 * (1.0 - splays)) * thins * smoothstep(-0.02, 0.3, ends + 0.3 * (1.0 - max(0.0, turned.z))));
    if (abs(d) > 1.0) { continue; }
    whole = max(whole, smoothstep(1.0, 0.72, abs(d)));
    float high = 0.6 * cos(turn) + sqrt(1.0 - d * d); if (high > best) { best = high; side = d; }
  }
  float fine = noise(vec2(s * 9.0, x * 1.5 + own)), seen = whole * 0.97;
  ${KeptLoop.of('k', 0, 3)}
    float n = float(k) * 2.3 + own; seen = max(seen, (0.5 - 0.4 * hemp) * smoothstep(0.09, 0.02, abs(x - 0.95 * noise(vec2(s * 1.9 + n, n * 5.0)))));
  }
  float shade = clamp(0.5 + 0.3 * frays + 0.24 * max(best, -0.1) - 0.24 * side + 0.16 * fine, 0.0, 1.0);
  vec3 c = mix(vec3(0.15, 0.17, 0.25), vec3(0.86, 0.87, 0.9), shade * shade * 1.1);
  c = mix(c, mix(vec3(0.13, 0.08, 0.04), vec3(0.74, 0.57, 0.34), shade), hemp);
  c += (1.0 - hemp) * vec3(0.55, 0.58, 0.62) * smoothstep(0.46, 0.62, noise(vec2(s * 6.0, own * 3.0))) * smoothstep(0.35, 0.0, abs(x + 0.15));
  burns(age, fine, c, seen); seen *= form.z;
  gl_FragColor = vec4(c * seen, seen);
}`;

// A film of it between two ropes that leave one knot: at.y goes from the knot out. It is thin, drawn in threads from
// one rope to the other, and torn. form, turned: as of a rope.
const film = `
void film() {
  float u = at.y, x = at.x, age = mix(turned.x, turned.y, u), own = form.w, s = mix(form.x, form.y, u);
  float bows = s - 0.16 * (1.0 - x * x), thread = abs(fract(bows * 2.9 + 0.6 * noise(vec2(x * 1.5, s * 2.0 + own))) - 0.5) * 2.0;
  float lace = smoothstep(0.86, 0.98, thread), hole = smoothstep(0.02, 0.3, noise(vec2(x * 1.6 + own, s * 2.2)) + 0.42 - 0.55 * u);
  float fine = noise(vec2(x * 9.0, s * 14.0)), seen = (0.16 + 0.08 * fine + 0.42 * lace) * hole * smoothstep(1.0, 0.8, u);
  vec3 c = mix(vec3(0.36, 0.4, 0.5), vec3(0.8, 0.82, 0.87), lace);
  burns(age, fine, c, seen); if (age > -0.25) { seen *= 1.5; } seen *= form.z;
  gl_FragColor = vec4(c * seen, seen);
}`;

// Both in one program, since they lie among each other by their rows: a film tells of no length.
export const webSilk = `${noise}
${burns}${rope}${film}
void main() { if (turned.w > 0.0) { rope(); } else { film(); } }`;

// What a rope of it throws on the floor: a soft dark line. form, turned: as of the rope.
export const webShade = `${noise}
void main() {
  float age = mix(turned.x, turned.y, at.y), much = 1.0 - at.x * at.x;
  gl_FragColor = vec4(0.0, 0.0, 0.01, 0.5 * much * much * form.z * (1.0 - smoothstep(0.1, 0.5, age)));
}`;
