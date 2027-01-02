import { KeptLoop } from './kept-loop';
import { noise } from '../effect-shader';
import { shines } from './flame-body';

// A ball of fire that rolls (OR-14411), seen in the round on a flat square: plates of crust on what is white with heat
// between them, which lie on the ball and so go round with it, and fire that runs off its edge.
// at: in squares from its middle, up being more. form: how wide it is from there; for how long it has burnt; which way
// its fire is carried on the screen. turned: two numbers of its own; how hot it is; and how much of it is seen. self:
// how it is turned, as four numbers of a turn in space (HallSpin).
export const roll = `${noise}${shines}
vec3 back(vec4 q, vec3 v) { vec3 a = -q.xyz; return v + 2.0 * cross(a, cross(a, v) + q.w * v); }
vec3 seed(vec3 i) { vec2 a = pick(i.xy + i.z * vec2(17.0, 31.0)); return vec3(a, pick(i.yz * 1.7 + i.x * vec2(13.0, 7.0)).x); }
// How near the next plate is, and a number of the plate itself.
vec2 plates(vec3 p) {
  vec3 i = floor(p), f = fract(p); float a = 9.0, b = 9.0, own = 0.0;
  ${KeptLoop.of('x', -1, 2)} ${KeptLoop.of('y', -1, 2)} ${KeptLoop.of('z', -1, 2)}
    vec3 o = vec3(float(x), float(y), float(z)), r = seed(i + o), d = o + 0.15 + 0.7 * r - f; float l = dot(d, d);
    if (l < a) { b = a; a = l; own = r.z; } else if (l < b) { b = l; }
  } } }
  return vec2(sqrt(b) - sqrt(a), own);
}
void main() {
  float R = form.x, t = form.y; vec2 p = at / R, own = turned.xy, way = form.zw; float r = length(p);
  // Off its edge: fire that is drawn out along the way it is carried, torn as it goes.
  float off = length(way), on = dot(p / max(r, 0.01), way / max(off, 0.01));
  vec2 f = p * 1.9 - way * t * 2.1 / max(off, 0.4) + own; float torn = noise(f) + 0.5 * noise(f * 2.3 + 7.0);
  float reach = 0.13 + (0.2 + 0.34 * off) * smoothstep(-0.35, 1.0, on), F = 1.0 - (r - 0.97) / reach + 0.75 * torn;
  float rim = smoothstep(0.05, 0.5, F) * smoothstep(0.9, 1.0, r), hot = clamp(0.2 + 0.5 * F, 0.0, 0.95);
  vec4 c = vec4(shines(hot) * (0.9 + 0.4 * hot), 0.9) * rim;
  float glow = exp(-max(0.0, r - 1.0) * 3.4) * 0.3 * (1.0 - smoothstep(1.5, 1.95, r));
  c.rgb += vec3(1.0, 0.36, 0.07) * glow * (1.0 - c.a);
  float body = smoothstep(1.0, 0.965, r);
  if (body > 0.0) {
    // The eye looks as much down on the floor as along it. east, south, up.
    vec3 n = vec3(p, sqrt(max(0.0, 1.0 - r * r))), w = vec3(n.x, (n.z - n.y) * 0.7071, (n.y + n.z) * 0.7071);
    // The crust is torn and not cut: its seams run crooked, are wide here and shut there, and lie in two sizes.
    vec3 m = back(self, w), q = m * 1.5 + own.x; vec3 bent = vec3(noise(q.yz * 1.3), noise(q.zx * 1.3 + 9.0), noise(q.xy * 1.3 + 21.0));
    vec2 plate = plates(q + 0.34 * bent), chip = plates(q * 2.3 - 0.25 * bent + 5.0);
    float grain = noise(m.xy * 4.1 + m.z * 2.7 + own) * 0.5 + noise(m.yz * 9.0 - m.x * 5.0) * 0.3, open = 0.5 + 0.5 * bent.x;
    float crack = 1.0 - smoothstep(0.0, 0.1 + 0.34 * open, plate.x + 0.06 * grain), fine = 1.0 - smoothstep(0.0, 0.16, chip.x);
    float h = 0.3 + 0.2 * plate.y * open + 0.13 * grain + 0.62 * crack * (0.55 + 0.45 * open) + 0.2 * fine * (1.0 - crack);
    // What burns over its face, which goes up and back and does not turn with it.
    vec2 over = p * 1.5 - way * t * 1.5 / max(off, 0.4) - own; float veil = smoothstep(0.25, 0.9, noise(over) + 0.45 * noise(over * 2.6));
    h += 0.34 * veil * turned.z;
    float edge = smoothstep(0.55, 1.0, r), below = smoothstep(0.35, -0.9, w.z);
    h = h * (1.0 - 0.45 * below) + 0.2 * edge * edge; h *= turned.z;
    vec3 face = shines(h) * (0.5 + 0.9 * h) * (0.82 + 0.3 * max(0.0, n.z) * smoothstep(0.1, 0.5, h));
    c = mix(c, vec4(face, 1.0), body);
  }
  gl_FragColor = c * turned.w;
}`;
