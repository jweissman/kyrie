import { noise } from './effect-shader';

// The surface of still water (DR-692), for the graphics card: what stands beyond it, turned over and wavering a little;
// the fires about it, broken on its ripples; and the rings that steps send out. It is laid over the bed, which is seen
// through it. about: the middle of the pool and half its size. how: seconds, how strong. piers: the middle, half the
// width and the foot of each. fires: where, how high and how bright. rings: where, how old and how strong. All of it
// is in squares of the floor.
export const water = `${noise}
uniform vec4 colours[4], about, how, piers[6], fires[6], rings[8], glow;
vec2 leans(vec2 p, float t) {
  return vec2(noise(vec2(p.x * 0.7 + t * 0.11, p.y * 1.7 - t * 0.16)),
      noise(vec2(p.x * 0.6 - t * 0.13 + 31.0, p.y * 1.5 + t * 0.1 + 17.0)))
    + 0.45 * vec2(noise(vec2(p.x * 2.3 - t * 0.13, p.y * 4.1 + t * 0.25)),
      noise(vec2(p.x * 2.1 + t * 0.19 + 9.0, p.y * 3.7 - t * 0.22 + 5.0)));
}
void main() {
  float t = how.x, crest = 0.0; vec2 lean = leans(at, t);
  // A ring is two or three low waves together, going out slowly and lower as they go.
  for (int i = 0; i < 8; i++) {
    vec4 ring = rings[i]; vec2 from = (at - ring.xy) * vec2(1.0, 1.25); float d = length(from);
    float w = d - 0.15 - 0.95 * ring.z, wave = ring.w * exp(-w * w * 9.0) * sin(w * 11.0 + 1.6);
    lean += 2.2 * wave * from / max(d, 0.05); crest += wave;
  }
  vec2 p = at + lean * vec2(0.2, 0.34);
  // The dark over it, and the pillars that go up into the dark, warm by the foot where the fires are.
  vec3 colour = colours[0].rgb; float much = 0.34;
  for (int i = 0; i < 6; i++) {
    vec4 pier = piers[i]; if (pier.y <= 0.0) { continue; }
    float up = p.y - pier.z, soft = 0.1 + 0.02 * up, x = (p.x - pier.x) / pier.y;
    float in_ = smoothstep(1.0 + soft, 1.0 - soft, abs(x)) * exp(-max(0.0, up - 6.0) / 11.0);
    vec3 stone = mix(colours[1].rgb, colours[2].rgb, 0.5 - 0.35 * x + 0.25 * lean.y);
    colour = mix(colour, stone, in_); much = mix(much, 0.72, in_);
  }
  colour *= much;
  // Each fire where a ripple leans so that it throws it to the eye, which looks down on it from before.
  vec3 more = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    vec4 fire = fires[i]; if (fire.w <= 0.0) { continue; }
    vec2 off = fire.xy - at; float far = length(off);
    vec3 half_ = normalize(vec3(off, fire.z + 1.0) / length(vec3(off, fire.z + 1.0)) + vec3(0.0, 0.707, 0.707));
    vec2 miss = lean * 0.95 - half_.xy / half_.z;
    more += glow.rgb * fire.w * exp(-dot(miss, miss) * 5.0) * 26.0 / (26.0 + far * far);
  }
  // The light from over it, on the crests.
  more += colours[3].rgb * (0.10 * smoothstep(0.2, 0.9, lean.x + lean.y) + 0.34 * max(0.0, crest));
  float edge = length((at - about.xy) / about.zw);
  more += colours[3].rgb * 0.14 * smoothstep(0.965, 0.995, edge);
  more = more / (1.0 + more);
  gl_FragColor = vec4(colour + more * (1.0 - colour), max(much, max(more.r, max(more.g, more.b)))) * how.y;
}`;
