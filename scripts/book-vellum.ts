#!/usr/bin/env bun
// Draws the mottle of the books' vellum (Folio.mottle; OR-8507: its skin's slow unevenness, a low noise at a few
// hundredths of the ink) as a picture, web/reader/paintings/ink/vellum.webp. It had been worked out by the browser, 800
// pixels square and four octaves deep, under every part of a page it painted (OR-12419: 306 ms of a chapter's first
// painting, 83 without). The noise is the browser's own, drawn here once and read back; its finest octave is 25 pixels
// across, so a quarter of its size holds it. The grain over it is too fine for that, and stays the browser's.
//   bun scripts/book-vellum.ts
import { join } from 'node:path';
import { InkedPng } from '../src/handbook/inked-png';
import { MonoBrowser } from '../test/support/mono-browser';

// Tiled seamlessly: four whole cycles of its lowest octave to the tile's 800 pixels, or its edges show as seams.
class Vellum {
  static readonly file = join(import.meta.dir, '../web/reader/paintings/ink/vellum.webp');
  static readonly wide = 800;
  static readonly kept = 200;
  static readonly ink = '#AD9569';
  static readonly noise = `<svg xmlns="http://www.w3.org/2000/svg" width="${this.wide}" height="${this.wide}"><filter id="m">`
    + '<feTurbulence type="fractalNoise" baseFrequency=".005" numOctaves="4" seed="7" stitchTiles="stitch"/>'
    + '<feColorMatrix values="0 0 0 0 .42 0 0 0 0 .3 0 0 0 0 .14 0 0 0 -.3 .18"/></filter>'
    + '<rect width="100%" height="100%" filter="url(#m)"/></svg>';
  static async drawn(): Promise<Uint8Array> {
    const browser = await MonoBrowser.launch(MonoBrowser.pictures);
    try {
      const page = await browser.newPage({ viewport: { width: this.wide, height: this.wide }, deviceScaleFactor: 1 });
      await page.setContent(`<body style="margin:0;background:none">${this.noise}</body>`);
      return await page.screenshot({ omitBackground: true });
    } finally { await browser.close(); }
  }
  static async write(): Promise<void> {
    const drawn = new Bun.Image(InkedPng.of(await this.drawn(), this.ink));
    const small = await drawn.resize(this.kept, this.kept).png().bytes();
    const bytes = await new Bun.Image(InkedPng.of(small, this.ink)).webp({ lossless: true }).bytes();
    await Bun.write(this.file, bytes);
    console.log(`${this.file}: ${bytes.length} bytes`);
  }
}
await Vellum.write();
