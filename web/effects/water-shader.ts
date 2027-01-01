import { noise } from './effect-shader';
import { summed } from './summed-light';

// What still water is for whatever is seen in it or through it: how much light lies at a place, as the light's own
// shader wrote it; and how it stirs there, which is how far it leans aside, each way, and how high it stands. It leans
// by a slow tremble and by the rings that steps send out, two or three low waves together, going out slowly and lower
// as they go. A sheet of heights, where there is one, is read in place of those rings, and here alone (OR-14198).
// rings: where, how old and how strong. field: the light on all the floor in view, whatever throws it; seen: how a
// square of the floor is found there.
const still = `${noise}${summed}
uniform vec4 rings[8], seen; uniform sampler2D field;
vec3 lying(vec2 p) { return held(summed(texture2D(field, p * seen.xy + seen.zw).rgb), 2.0, 4.0); }
float leans(vec2 p, float t) {
  return noise(vec2(p.x * 0.7 + t * 0.11, p.y * 1.7 - t * 0.16))
    + 0.45 * noise(vec2(p.x * 2.3 - t * 0.13, p.y * 4.1 + t * 0.25));
}
vec3 stirred(vec2 p, float t) {
  vec3 out_ = vec3(leans(p, t), 0.0, 0.0);
  for (int i = 0; i < 8; i++) {
    vec4 ring = rings[i]; vec2 from = (p - ring.xy) * vec2(1.0, 1.25); float d = length(from);
    float w = d - 0.15 - 0.95 * ring.z, wave = ring.w * exp(-w * w * 9.0) * sin(w * 11.0 + 1.6);
    out_ += vec3(2.0 * wave * from / max(d, 0.05), wave);
  }
  return out_;
}`;

// The net of light on the bed of it (DR-705), laid on before the water is: the baked tile read at two sizes going two
// ways, and the darker kept; and once more, larger, softer and fainter, which is all that is left of it over the
// deepest of the bed. How much of it there is drifts slowly about, and here and there is nearly nothing. It has the
// colour of the sky and of whatever fire lights it. Where the water leans it is pushed aside.
// about: the middle of the pool and half its size. how: seconds, and how strong of each. sky: its colour.
export const bed = `${still}
uniform vec4 about, how, sky; uniform sampler2D net;
float read(vec2 p, float soft) { return texture2D(net, p, soft).r; }
void main() {
  float t = how.x, deep = smoothstep(0.95, 0.25, length((at - about.xy) / about.zw));
  vec3 stir = stirred(at, t); vec2 p = at + 0.16 * stir.xy;
  float fine = min(read(p * 0.19 + t * vec2(0.0052, 0.0031), 1.5 * deep),
    read(p * 0.131 + 0.37 + t * vec2(-0.0027, 0.0043), 1.5 * deep));
  float broad = read(p * 0.083 + 0.61 + t * vec2(-0.0019, -0.0012), 1.6);
  float here = smoothstep(-0.45, 0.4, noise(at * 0.26 + t * vec2(0.021, -0.013)));
  float lit = (mix(1.25, 0.5, deep) * fine + mix(0.16, 0.24, deep) * broad) * mix(0.12, 1.0, here);
  lit *= 1.0 + 0.45 * clamp(stir.z, -1.0, 1.0);
  gl_FragColor = vec4(lit * (sky.rgb * how.y + lying(at) * how.z), 0.0);
}`;

// The surface of still water (DR-692), for the graphics card. It is told by what is in it: the gloom over it, lighter
// at the far rim; the pillars beyond it, long and dark, downward from their feet; each fire beyond it, a broken streak
// toward whoever looks; and the rings that steps send out. Its ripple has no shape of its own, and is only a slow
// tremble aside of all these. It is laid over the bed, which is seen through it, and least where something is in it.
// about: the middle of the pool and half its size. how: seconds, how strong. piers: the middle, half the width and the
// foot of each. eye: who looks at it, as a place on the floor. fires: where, and how bright. All of it is in squares of
// the floor. most: how many pillars and fires it is made for; a card is the longer over it the more they are.
export class WaterShader {
  static of(most: number): string {
    return `${still}
uniform vec4 colours[4], about, how, glow, eye, piers[${most}], fires[${most}];
void main() {
  float t = how.x; vec2 out_ = (at - about.xy) / about.zw; vec3 stir = stirred(at, t);
  float lean = stir.x, crest = stir.z;
  float x = at.x + 0.26 * lean, near = clamp(out_.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 colour = mix(colours[0].rgb * 2.3, colours[0].rgb * 0.8, smoothstep(0.0, 0.75, near));
  float much = mix(0.52, 0.34, smoothstep(0.0, 0.6, near));
  // What stands beyond is broken by level strokes, the more the further from its foot, as a fire is.
  float level = noise(vec2(at.x * 0.3 + 7.0, at.y * 1.1 - t * 0.14)) + 0.4 * noise(vec2(at.x * 0.6, at.y * 2.3 + t * 0.2));
  for (int i = 0; i < ${most}; i++) {
    vec4 pier = piers[i]; if (pier.y <= 0.0) { continue; }
    float up = at.y - pier.z, soft = 0.13 + 0.016 * up, aside = (x - pier.x + level * (0.12 + 0.03 * up)) / pier.y;
    float in_ = smoothstep(1.0 + 2.0 * soft, 1.0 - 2.0 * soft, abs(aside)) * (1.0 - 0.9 * smoothstep(0.02, 0.72, near));
    vec3 stone = mix(colours[1].rgb, colours[2].rgb, 0.5 - 0.42 * aside);
    stone *= 0.6 + 0.9 * lying(vec2(pier.x, pier.z + 0.6)) * (1.0 - smoothstep(5.0, 20.0, up));
    colour = mix(colour, stone, in_ * 0.8); much = mix(much, 0.74, in_);
  }
  colour *= much;
  vec3 more = vec3(0.0);
  // What lies between a fire and the eye throws the fire to it, in level strokes, the more the nearer the fire.
  for (int i = 0; i < ${most}; i++) {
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
  }
}
