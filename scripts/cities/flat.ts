import { chromium } from 'playwright-core';
import type { City } from '../../packages/kyr-cartographer/src/index';

// A city's plan drawn flat, from above, for whoever makes the plan to look at:
// bun scripts/cities/flat.ts <plan> <picture> [x y wide tall] [dots to a square].
declare const document: { querySelector(what: string): { getContext(of: '2d'): Pen } };
type Pen = Record<'fillStyle' | 'strokeStyle' | 'lineJoin' | 'lineCap', string> & { lineWidth: number; globalAlpha: number }
  & Record<'beginPath' | 'closePath' | 'fill' | 'stroke', () => void>
  & Record<'moveTo' | 'lineTo' | 'translate' | 'scale', (x: number, y: number) => void>
  & { arc(x: number, y: number, r: number, from: number, to: number): void };
class Flat {
  static async drawn(city: City, [x, y, w, h]: readonly number[], dots: number, to: string): Promise<void> {
    const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: w! * dots, height: h! * dots } });
    await page.setContent(`<body style="margin:0"><canvas width=${w! * dots} height=${h! * dots}>`);
    await page.evaluate(Flat.pen, { city, x: x!, y: y!, dots });
    await page.screenshot({ path: to });
    await browser.close();
  }
  private static pen(this: void, { city, x, y, dots }: { city: City; x: number; y: number; dots: number }): void {
    const ink = { ashlar: '#b9b4a6', rubble: '#99948a', brick: '#a5614b', timber: '#8a6a4a', plaster: '#d8ccb0', marble: '#e6e4de',
      slate: '#5d6b7c', tile: '#b2603f', thatch: '#b79a5c', lead: '#8d97a3', copper: '#6fa793', cobble: '#aaa396', earth: '#9d8a6c',
      grass: '#7f9a5c', gravel: '#c2b694', boards: '#8d765a' };
    const on = document.querySelector('canvas').getContext('2d');
    const path = (line: readonly (readonly [number, number])[], shut: boolean): void => {
      on.beginPath(); for (const [u, v] of line) { on.lineTo(u, v); } if (shut) { on.closePath(); }
    };
    const fill = (line: readonly (readonly [number, number])[], with_: string): void => { path(line, true); on.fillStyle = with_; on.fill(); };
    on.scale(dots, dots); on.translate(-x, -y); on.lineJoin = 'round'; on.lineCap = 'round';
    fill([[0, 0], [9999, 0], [9999, 9999], [0, 9999]], '#8fa468');
    for (const { outline } of city.quarters.filter(({ kind }) => !['fields', 'suburb'].includes(kind))) { fill(outline, '#a79f8d'); }
    for (const { outline } of city.water) { fill(outline, '#4f7793'); }
    for (const { outline, paved } of city.opens) { fill(outline, ink[paved]); }
    for (const { line, wide, paved, kind } of city.ways) {
      if (kind === 'wall-walk') { continue; }
      path(line, false); on.strokeStyle = ink[paved]; on.lineWidth = wide; on.stroke();
    }
    for (const { line, wide } of city.bridges) { path(line, false); on.strokeStyle = '#cfc8b8'; on.lineWidth = wide; on.stroke(); }
    for (const { line, thick } of city.walls) { path(line, false); on.strokeStyle = '#3c3a38'; on.lineWidth = thick; on.stroke(); }
    const all = city.buildings.flatMap(({ masses }) => masses).sort((a, b) => a.high + a.rise - b.high - b.rise);
    for (const { outline, high, rise, covered, roof, along } of all) {
      on.globalAlpha = 0.28; fill(outline.map(([u, v]) => [u + high * 0.22, v + high * 0.3]), '#101418'); on.globalAlpha = 1;
      fill(outline, ink[covered]); path(outline, true); on.strokeStyle = '#2a2826'; on.lineWidth = 0.35; on.stroke();
      if (!rise || roof === 'dome' || along === undefined) { continue; }
      const mx = outline.reduce((s, [u]) => s + u, 0) / outline.length, my = outline.reduce((s, [, v]) => s + v, 0) / outline.length;
      if (roof === 'cone' || roof === 'spire') { for (const at of outline) { path([at, [mx, my]], false); on.stroke(); } continue; }
      const [dx, dy] = [Math.cos(along * 2 * Math.PI), Math.sin(along * 2 * Math.PI)];
      const far = Math.max(...outline.map(([u, v]) => Math.abs((u - mx) * dx + (v - my) * dy))) * (roof === 'gable' ? 0.96 : 0.55);
      path([[mx - dx * far, my - dy * far], [mx + dx * far, my + dy * far]], false); on.stroke();
    }
    for (const { at: [u, v], wide } of city.grown) {
      on.beginPath(); on.arc(u, v, wide / 2, 0, 7); on.fillStyle = '#4c6b35'; on.fill();
    }
  }
}
const [from = 'city.json', to = 'city.png', ...rest] = process.argv.slice(2), plan = await Bun.file(from).json() as City;
const [x = 0, y = 0, w = plan.size[0], h = plan.size[1], dots = 0.8] = rest.map(Number);
await Flat.drawn(plan, [x, y, w, h], dots, to);
