import { noise } from './effect-shader';

// The surface of still water (DR-692), for the graphics card. It is told by what is in it: the gloom over it, lighter
// at the far rim; the pillars beyond it, long and dark, downward from their feet; each fire beyond it, a broken streak
// toward whoever looks; and the rings that steps send out. Its ripple has no shape of its own, and is only a slow
// tremble aside of all these. It is laid over the bed, which is seen through it, and least where something is in it.
// about: the middle of the pool and half its size. how: seconds, how strong. piers: the middle, half the width and the
// foot of each. eye: who looks at it, as a place on the floor. fires: where, and how bright.
// rings: where, how old and how strong. All of it is in squares of the floor. field: the light on all the floor in
// view, whatever throws it; seen: how a square of the floor is found there.
export const water = `${noise}
uniform vec4 colours[4], about, how, glow, eye, piers[6], fires[6], rings[8], seen; uniform sampler2D field;
// How much light lies at a place, as the light's own shader wrote it.
vec3 lying(vec2 p) {
  vec3 s = min(texture2D(field, p * seen.xy + seen.zw).rgb, 0.8); return s / (1.0 - s);
}
float leans(vec2 p, float t) {
  return noise(vec2(p.x * 0.7 + t * 0.11, p.y * 1.7 - t * 0.16))
    + 0.45 * noise(vec2(p.x * 2.3 - t * 0.13, p.y * 4.1 + t * 0.25));
}
void main() {
  float t = how.x, lean = leans(at, t), crest = 0.0; vec2 out_ = (at - about.xy) / about.zw;
  // A ring is two or three low waves together, going out slowly and lower as they go.
  for (int i = 0; i < 8; i++) {
    vec4 ring = rings[i]; vec2 from = (at - ring.xy) * vec2(1.0, 1.25); float d = length(from);
    float w = d - 0.15 - 0.95 * ring.z, wave = ring.w * exp(-w * w * 9.0) * sin(w * 11.0 + 1.6);
    lean += 2.0 * wave * from.x / max(d, 0.05); crest += wave;
  }
  float x = at.x + 0.26 * lean, near = clamp(out_.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 colour = mix(colours[0].rgb * 2.3, colours[0].rgb * 0.8, smoothstep(0.0, 0.75, near));
  float much = mix(0.52, 0.34, smoothstep(0.0, 0.6, near));
  for (int i = 0; i < 6; i++) {
    vec4 pier = piers[i]; if (pier.y <= 0.0) { continue; }
    float up = at.y - pier.z, soft = 0.05 + 0.009 * up, aside = (x - pier.x) / pier.y;
    float in_ = smoothstep(1.0 + soft, 1.0 - soft, abs(aside)) * (1.0 - 0.75 * smoothstep(12.0, 27.0, up));
    vec3 stone = mix(colours[1].rgb, colours[2].rgb, 0.5 - 0.42 * aside);
    stone *= 0.6 + 0.9 * lying(vec2(pier.x, pier.z + 0.6)) * (1.0 - smoothstep(5.0, 20.0, up));
    colour = mix(colour, stone, in_ * 0.8); much = mix(much, 0.74, in_);
  }
  colour *= much;
  vec3 more = vec3(0.0);
  // What lies between a fire and the eye throws the fire to it, in level strokes, the more the nearer the fire.
  for (int i = 0; i < 6; i++) {
    vec4 fire = fires[i]; if (fire.w <= 0.0) { continue; }
    vec2 way = eye.xy - fire.xy, off = at - fire.xy; float long_ = length(way); way /= long_;
    float on = dot(off, way), aside = off.x * way.y - off.y * way.x + 0.6 * lean, s = on / long_;
    float wide = 0.45 + 1.1 * s, across = aside / wide;
    float broken = smoothstep(-0.25, 0.4, noise(vec2(at.x * 0.75 + float(i) * 9.0, at.y * 3.1 - t * 0.3))
      + 0.5 * noise(vec2(at.x * 1.7 - t * 0.12, at.y * 7.3 + t * 0.35)));
    more += glow.rgb * fire.w * 0.8 * broken * exp(-across * across) * smoothstep(1.0, 0.3, s)
      * smoothstep(1.0, 0.86, length(out_));
  }
  // The day over it, along the rim and on the rings.
  float edge = length(out_);
  more += (colours[3].rgb * 0.08 + 0.25 * lying(about.xy + out_ * about.zw * 1.2)) * smoothstep(0.965, 0.995, edge);
  more += colours[3].rgb * 0.3 * max(0.0, crest);
  more = more / (1.0 + more);
  gl_FragColor = vec4(colour + more * (1.0 - colour), max(much, max(more.r, max(more.g, more.b)))) * how.y;
}`;
