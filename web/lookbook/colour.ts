// A colour as the sheet of colours measures it (OR-11375): read from a sheet's own words, moved about in OKLCH (its
// lightness, how strong it is, its hue), told from another, and read against the ground it is drawn on.
export type Srgb = readonly [number, number, number];
export class Colour {
  constructor(readonly rgb: Srgb, readonly alpha = 1) {}
  // From a hex or an rgb() of a sheet's; nothing for anything else (a gradient, a colour mixed as the page is drawn).
  static read(text: string): Colour | undefined {
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim())?.[1];
    if (hex) {
      const full = hex.length === 3 ? [...hex].map(c => c + c).join('') : hex;
      return new Colour([0, 2, 4].map(i => Number.parseInt(full.slice(i, i + 2), 16)) as unknown as Srgb);
    }
    const parts = /^rgba?\(([^)]+)\)$/i.exec(text.trim())?.[1]?.split(/[\s,/]+/).filter(Boolean).map(Number);
    return parts && parts.length >= 3 && parts.every(n => !Number.isNaN(n))
      ? new Colour([parts[0]!, parts[1]!, parts[2]!], parts[3] ?? 1) : undefined;
  }
  get hex(): string {
    return `#${this.rgb.map(n => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  }
  private static linear(n: number): number {
    const c = n / 255;
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  }
  private static gamma(linear: number): number {
    const c = Math.min(1, Math.max(0, linear));
    return 255 * (c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055);
  }
  // Björn Ottosson's OKLab, in which what looks as far apart is as far apart.
  get lab(): Srgb {
    const [r, g, b] = this.rgb.map(n => Colour.linear(n)) as unknown as Srgb;
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
    const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
    const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s,
      .0259040371 * l + .7827717662 * m - .808675766 * s];
  }
  get lch(): Srgb {
    const [l, a, b] = this.lab;
    return [l, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360];
  }
  private static linearOf([l, c, h]: Srgb): Srgb {
    const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180);
    const L = (l + .3963377774 * a + .2158037573 * b) ** 3, M = (l - .1055613458 * a - .0638541728 * b) ** 3;
    const S = (l - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * L - 3.3077115913 * M + .2309699292 * S,
      -1.2684380046 * L + 2.6097574011 * M - .3413193965 * S, -.0041960863 * L - .7034186147 * M + 1.707614701 * S];
  }
  private static fits(lch: Srgb): boolean { return Colour.linearOf(lch).every(n => n >= -.0005 && n <= 1.0005); }
  // As strong as asked, or as strong as a screen can draw it at that lightness and hue.
  static of([l, c, h]: Srgb): Colour {
    let [low, high] = Colour.fits([l, c, h]) ? [c, c] : [0, c];
    for (let i = 0; i < 24 && high - low > 1e-5; i++) {
      const mid = (low + high) / 2;
      if (Colour.fits([l, mid, h])) { low = mid; } else { high = mid; }
    }
    return new Colour(Colour.linearOf([l, low, h]).map(n => Math.round(Colour.gamma(n))) as unknown as Srgb);
  }
  // The same drawn at so much of its strength.
  at(light: number): Colour { return new Colour(this.rgb, this.alpha * light); }
  // As it is seen drawn over a ground, where it lets the ground through.
  over(ground: Colour): Colour {
    return new Colour(this.rgb.map((n, i) => n * this.alpha + ground.rgb[i]! * (1 - this.alpha)) as unknown as Srgb);
  }
  private get light(): number {
    const [r, g, b] = this.rgb.map(n => Colour.linear(n)) as unknown as Srgb;
    return .2126 * r + .7152 * g + .0722 * b;
  }
  // The web's own measure: 4.5 to be read, 3 to be seen as a mark.
  against(ground: Colour): number {
    const [a, b] = [this.over(ground).light, ground.light];
    return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  }
  // How far one is from another by eye, in hundredths of OKLab.
  from(other: Colour): number {
    const a = this.lab, b = other.lab;
    return 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  }
  // As somebody who sees no green apart from red sees it, one man in sixteen or so in some degree (Machado, Oliveira
  // and Fernandes, 2009: deuteranopia).
  get unseen(): Colour {
    const [r, g, b] = this.rgb.map(n => Colour.linear(n)) as unknown as Srgb;
    return new Colour([.367322 * r + .860646 * g - .227968 * b, .280085 * r + .672501 * g + .047413 * b,
      -.01182 * r + .04294 * g + .968881 * b].map(n => Colour.gamma(n)) as unknown as Srgb);
  }
}
