type U = readonly [number, number];

// The one wind of a garden (DR-736). It comes from the south-west, off the river, with a gust every so many seconds
// that goes over the ground at a walking horse's pace: whatever it moves asks here how strong it is at a place and a
// time, and nothing sways by itself. Told once for the card, and once for whoever reckons without it.
export class Breeze {
  static readonly way: U = [0.92, -0.39];
  static readonly each = 9;
  private static readonly pace = 5;
  // Strong: from about 0.15, when it is still, to a little over 1. gone: how far it has taken what it carries.
  static readonly words = `const vec2 windy = vec2(${this.way.join()});
float blown(vec2 p) { return when.x - dot(p, windy) / ${this.pace.toFixed(1)}; }
float gust(vec2 p) {
  float t = blown(p), part = fract(t / ${this.each.toFixed(1)});
  return .15 + .07 * sin(t * .8 + p.x * .35) + smoothstep(0., .07, part) * smoothstep(.45, .1, part);
}
float gone(vec2 p) {
  float t = blown(p) / ${this.each.toFixed(1)}; return t * 1.5 + (floor(t) + smoothstep(0., .4, fract(t))) * 2.4;
}`;
  static gust([x, y]: U, seconds: number): number {
    const t = seconds - (x * this.way[0] + y * this.way[1]) / this.pace,
      part = t / this.each - Math.floor(t / this.each);
    return 0.15 + 0.07 * Math.sin(t * 0.8 + x * 0.35) + this.soft(0, 0.07, part) * this.soft(0.45, 0.1, part);
  }
  static soft(from: number, to: number, n: number): number {
    const t = Math.min(1, Math.max(0, (n - from) / (to - from)));
    return t * t * (3 - 2 * t);
  }
}
