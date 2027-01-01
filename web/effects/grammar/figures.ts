// What each substance is seen to be made of (DR-714), as a few lines for the card: the only thing that is drawn by hand
// for a substance, and the same in every shape. Each says how much of it there is at a point (much), and how near its
// heart that is (heat), from what the shape says of the point:
//   f, g       the point, in squares, and the way that the shape goes there, a length of one;
//   deep(p)    how far inside the shape a point is, in squares, and less than none outside it; d, that of this one;
//   e          the same as a part, from 0 at the edge to 1 at the heart; fine, how small the grain is, 1 in the open;
//   along, across, lane   where it is down the shape's way and aside of the middle of its strand, and which strand;
//   drift      how far what flows has gone by now, one way for the whole of a round shape;
//   t          the time, and seed, two numbers of its own.
export const figures: Readonly<Record<string, string>> = {
  // Tongues, which lean the way it goes and are eaten into at their edge.
  tongues: `
  float n = flowing(1.7 / fine, 0.75), m = 0.5 * noise(f * 5.0 / fine + seed - drift * 2.0);
  float body = 1.5 * e - 0.28 + 0.95 * n * (1.15 - 0.6 * e) + 0.3 * m;
  much = smoothstep(0.0, 0.4, body) * within(0.3); heat = 0.1 + 0.34 * min(body, 1.2) + 0.5 * n + 0.2 * m + 0.25 * lead;
  heat += 0.3 * (1.0 - fine);`,
  // Cells with an edge, each there or not, and each with a light of its own.
  shards: `
  vec4 c = cells(f * 2.7 / fine + seed); vec2 to = c.xy * fine / 2.7, h = pick(floor(c.zw));
  float in_ = deep(f + to) - turned.w * thick * (0.4 + 1.2 * h.y);
  float there = smoothstep(-0.02, 0.03, in_ + (h.x - 0.55) * min(0.5 * thick, 0.3)), edge = smoothstep(0.1, 0.02, rim);
  much = there * mix(0.62 + 0.38 * h.y, 1.0, edge);
  heat = 0.2 + 0.42 * h.y + 0.55 * dot(c.xy, vec2(0.6, -0.75)) + 0.55 * edge + 0.15 * e;`,
  // Crooked threads with a white heart, and smaller ones out of them.
  forks: `
  float a = thread(0.55, 1.3, 0.0, 0.035), b = thread(1.0, 2.1, 5.0, 0.018), c = thread(1.25, 3.4, 11.0, 0.012);
  float all = a + 0.7 * b + 0.5 * c, air = smoothstep(0.0, 1.0, e) * 0.16;
  much = min(1.0, all + air) * smoothstep(-0.15, 0.1, d / thick + 0.12); heat = 0.15 + 0.95 * min(1.0, all);`,
  // Gouts of it, drawn out the way they go, which run together, eat a dark edge into what they lie on, and smoke.
  drops: `
  vec2 h_ = form.x < 3.5 ? g : vec2(0.2, -0.98), q = vec2(dot(f, h_) * 0.62, dot(f, vec2(-h_.y, h_.x))) * 1.9 / fine + seed - vec2(t * 0.16, 0.0);
  vec2 i = floor(q), push = vec2(0.0); float all = 0.0;
  q += 0.22 * vec2(noise(f * 2.3 + seed), noise(f * 2.3 - seed));
  for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) {
    vec2 k = i + vec2(x, y), h = pick(k), o = k + 0.2 + 0.6 * h - q; float r = (0.62 + 0.45 * h.y) * (0.93 + 0.08 * sin(t * (0.7 + h.x) + h.y * 20.0));
    vec2 on = f + fine / 1.9 * (h_ * o.x / 0.62 + vec2(-h_.y, h_.x) * o.y);
    r *= smoothstep(-0.05, 0.5, deep(on) / thick + 0.1 - turned.w * 1.4 * h.x);
    float one = step(0.12, r) * max(0.0, 1.0 - dot(o, o) / max(r * r, 0.001)); all += one * one; push += o * one;
  } }
  float bite = noise(f * 7.0 + seed) * 0.06, body = smoothstep(0.16, 0.24, all + bite), side = dot(normalize(push + 1e-4), vec2(0.5, -0.86));
  float bubble = smoothstep(0.25, 0.4, noise(f * 5.5 / fine + seed + vec2(t * 0.1, 0.0))), fume = smoothstep(0.0, 0.8, e) * smoothstep(0.1, 0.9, cloud(f * 1.3 + seed - vec2(t * 0.12, t * 0.4))) * 0.3;
  much = max(smoothstep(0.05, 0.16, all + bite) * 0.8, max(body, fume));
  heat = mix(mix(0.5, 0.02, smoothstep(0.03, 0.1, all)), 0.34 + 0.2 * smoothstep(0.25, 1.0, all) - 0.12 * bubble, body);
  heat += body * (0.3 * side * smoothstep(0.8, 0.25, all) + 0.5 * smoothstep(0.86, 0.99, side) * smoothstep(0.24, 0.36, all) * smoothstep(0.6, 0.45, all));`,
  // A clean edge, and panes of light between straight lines, over which one gleam goes.
  panes: `
  vec2 q = f * 1.5 / fine + seed; vec3 w = vec3(q.y, dot(q, vec2(0.866, 0.5)), dot(q, vec2(0.866, -0.5)));
  vec3 l = abs(fract(w) - 0.5) * 2.0; float line = smoothstep(0.9, 0.98, max(l.x, max(l.y, l.z)));
  vec2 h = pick(floor(w.xy) + 3.0 * floor(w.z));
  float edge = smoothstep(0.075 * sqrt(fine) + 0.01, 0.0, abs(d - 0.045)), gleam = smoothstep(0.75, 1.0, sin(dot(f, g) * 1.6 - t * 2.4));
  float in_ = smoothstep(0.0, 0.03, d), heart = smoothstep(0.35, 1.0, e) * (1.0 - fine);
  much = max(edge, in_ * (0.2 + 0.14 * h.x + 0.3 * line + 0.2 * gleam + heart)); heat = 0.3 + 0.7 * edge + 0.28 * line + 0.25 * gleam + 0.8 * heart;`,
  // Straight shafts of it, soft at their sides, and bright where they begin.
  shafts: `
  vec2 l = ray(); float n = noise(l * 2.6 + seed + t * 0.13) + 0.55 * noise(l * 6.3 + seed * 2.0 - t * 0.17);
  float soft = smoothstep(0.0, 0.75, e), rays = smoothstep(-0.25, 0.9, n), near = exp(-along * 0.55);
  vec2 q = f * 2.4 - drift * 0.5 + seed, h = pick(floor(q)); float mote = smoothstep(0.1, 0.02, length(fract(q) - 0.25 - 0.5 * h)) * step(h.x, 0.3);
  much = soft * (0.3 + 0.75 * rays + 0.4 * near) + mote * smoothstep(0.0, 0.3, e);
  heat = 0.4 + 0.5 * rays * soft + 0.45 * near * soft + mote + 0.2 * lead + 0.3 * (1.0 - fine);`,
  // Ink, which turns over slowly and lets nothing through; its rim is the only light in it.
  ink: `
  float n = flowing(1.1 / fine, 0.5), body = 1.35 * e - 0.16 + 0.62 * n;
  much = smoothstep(0.0, 0.12, body) * within(0.3) * 0.97; heat = smoothstep(0.1, 0.5, body) + 0.35 * flowing(2.2 / fine, 0.3) - 0.1;`,
  // Even rings one within another, which go out through a second set of them.
  ripples: `
  float w = 9.5 / mix(fine, 1.0, 0.35), n = 0.9 * noise(f * 1.1 + seed + t * 0.2), run = along * w - t * 3.2;
  float one = 0.5 + 0.5 * sin(run + n + 1.2 * abs(across) * w * 0.4), two = 0.5 + 0.5 * sin(length(f - vec2(0.55, 0.35)) * w * 0.8 + t * 1.7 + n);
  float band = smoothstep(0.42, 0.95, one), both = band * (0.45 + 0.55 * two);
  much = smoothstep(0.0, 0.4, e) * (0.1 + 0.85 * both); heat = 0.22 + 0.72 * both * (0.5 + 0.5 * e) + 0.2 * lead;`,
  // Pale threads that curl and sink in a dark breath.
  wisps: `
  vec2 q = f * 1.15 / fine + seed + 0.55 * vec2(noise(f * 1.3 / fine + seed + t * 0.21), noise(f * 1.3 / fine - seed - t * 0.17)) - drift * 0.2;
  float a = 1.0 - abs(noise(q)) * 3.2, b = 1.0 - abs(noise(q * 1.9 + 9.0)) * 3.6, all = max(0.0, a) * max(0.0, a) + 0.5 * max(0.0, b);
  float soft = smoothstep(0.0, 0.55, e + 0.3 * noise(f * 2.0 + seed));
  much = soft * within(0.15) * (0.42 + 0.58 * min(1.0, all)); heat = 0.08 + 0.85 * min(1.0, all) * (0.5 + 0.5 * soft);`,
  // Stones with gaps between them, lit from one side, and dust about them.
  stones: `
  vec4 c = cells(f * 2.3 / fine + seed + 20.0); vec2 h = pick(floor(c.zw) + 5.0), to = c.xy * fine / 2.3;
  float in_ = deep(f + to) + (h.x - 0.7) * min(0.5 * thick, 0.3) - turned.w * h.y * thick, stone = smoothstep(0.05, 0.12, rim - 0.1 * h.y) * smoothstep(-0.03, 0.03, in_);
  float dust = smoothstep(0.1, 0.9, e + 0.6 * flowing(1.4, 0.4)) * 0.42, side = dot(c.xy, vec2(0.55, -0.85));
  much = max(stone, dust); heat = mix(0.42 + 0.1 * e, 0.28 + 0.3 * h.y + 0.7 * side + 0.1 * noise(f * 9.0), stone);`,
  // Long thin strokes that bend round as they go.
  streaks: `
  vec2 l = ray(); float n = noise(l * 5.0 + seed + vec2(0.0, along * 0.35 - t * 0.9)) + 0.5 * noise(l * 11.0 + seed - vec2(along * 0.5 - t * 1.4, 0.0));
  float line = smoothstep(0.05, 0.6, n + 0.25 * lead), soft = smoothstep(0.0, 0.3, e);
  much = soft * (0.16 + 0.84 * line); heat = 0.2 + 0.8 * line;`,
  // A clear body that runs one way, in crests that break and come again, with foam at its front.
  currents: `
  float k_ = form.x; vec2 h_ = k_ < 3.5 || k_ > 5.5 && k_ < 6.5 || k_ > 12.5 ? g : k_ > 3.5 && k_ < 4.5 ? normalize(f + 1e-4) : vec2(0.94, -0.34);
  float on = k_ > 3.5 && k_ < 4.5 ? length(f) : dot(f, h_), by = dot(f, vec2(-h_.y, h_.x)), go = t * 1.5, n = noise(vec2(on * 0.5 - go * 0.4, by * 1.1) + seed);
  float one = 0.5 + 0.5 * sin(on * 5.2 / fine + 2.4 * n + 1.1 * noise(f * 2.2 + seed) - go * 4.2), two = 0.5 + 0.5 * sin(on * 11.0 / fine - 3.1 * n + by * 0.9 - go * 6.1);
  float crest = pow(one, 7.0) * smoothstep(-0.35, 0.35, noise(vec2(on * 0.8 - go, by * 2.6) + seed + 9.0)) + 0.35 * pow(two, 5.0) * smoothstep(0.0, 0.5, n);
  float body = 1.5 * e + 0.1 + 0.3 * noise(f * 2.6 + seed - h_ * go * 0.5), front = max(lead, smoothstep(0.34, 0.02, e) * (0.45 + 0.55 * smoothstep(-0.2, 0.9, dot(normalize(f + 1e-4), h_))));
  float foam = front * smoothstep(-0.15, 0.35, noise(f * 7.0 / sqrt(fine) + seed - h_ * go) + 0.5 * noise(f * 15.0 - h_ * go * 2.0));
  much = smoothstep(0.0, 0.2, body) * within(0.1) * (0.78 + 0.2 * max(crest, foam));
  heat = 0.1 + 0.2 * one + 0.1 * n + 0.75 * crest + 0.7 * foam;`,
  // Leaves, each its own way, over dark stems.
  leaves: `
  vec2 q = f * 3.0 / fine + seed + 40.0, i = floor(q); float stem = thread(0.7, 1.1, 3.0, 0.05) + 0.8 * thread(1.2, 1.7, 8.0, 0.035);
  much = min(1.0, stem) * smoothstep(-0.1, 0.1, d); heat = 0.1;
  for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) {
    vec2 k = i + vec2(x, y), h = pick(k), o = q - k - 0.2 - 0.6 * h; float a = h.x * 6.28 + 0.16 * sin(t * 1.3 + h.y * 9.0);
    float grown = smoothstep(-0.2, 0.35, deep(f - o * fine / 3.0) / thick + 0.5 * h.y - 0.18 - turned.w * 1.5 * h.x); vec2 v = vec2(dot(o, vec2(cos(a), sin(a))), dot(o, vec2(-sin(a), cos(a)))) / max(grown, 0.01) / (0.5 + 0.25 * h.y);
    float in_ = 0.5 * (1.0 - v.x * v.x) * (1.0 - 0.35 * v.x) - abs(v.y), leaf = smoothstep(0.0, 0.07, in_) * step(abs(v.x), 1.0) * step(0.05, grown);
    float tone_ = 0.34 + 0.38 * h.y + (v.y > 0.0 ? 0.12 : -0.04) - 0.22 * smoothstep(0.07, 0.02, abs(v.y)) + 0.1 * v.x;
    much = max(much, leaf); heat = mix(heat, tone_, leaf);
  } }`,
  // A shape that nothing is in yet: its whole edge, and as much of it filled as there is time gone.
  warning: `
  float full, edge; come = 1.0; full = deep(f); edge = smoothstep(0.07, 0.02, abs(full - 0.05));
  float in_ = smoothstep(0.0, 0.04, d) * smoothstep(0.0, 0.04, full), lines = smoothstep(0.55, 0.8, abs(fract((f.x + f.y) * 2.2 - t * 0.25) - 0.5) * 2.0);
  much = max(0.85 * edge, in_ * (0.24 + 0.2 * lines + 0.5 * lead)) + 0.07 * smoothstep(0.0, 0.1, full); heat = 0.3 + 0.35 * edge + 0.5 * lead * in_;`,
};
