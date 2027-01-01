import type { City } from 'kyr-cartographer';
import { ArenaCanvas } from '../arenas/arena-canvas';
import { ArenaLens } from '../arenas/arena-lens';
import { CityLaid } from './city-laid';
import { CityPainter } from './city-painter';
import { CitySample } from './city-sample';

// The page a city is looked at on.
class CityMain {
  private readonly box = document.getElementById('city')!;
  private readonly lens = new ArenaLens();
  private readonly painter = new CityPainter();
  private readonly page = new ArenaCanvas(this.box, () => { this.lens.fit(this.page.size); });
  hour = Number(new URLSearchParams(location.search).get('hour') ?? 18);
  private last = 0;
  private held?: [number, number];
  // plan: the name of a city kept beside the page, as it was planned.
  static async start(): Promise<void> {
    const plan = new URLSearchParams(location.search).get('plan');
    new CityMain(plan ? await (await fetch(`${plan}.json`)).json() as City : CitySample.city());
  }
  constructor(city: City) {
    this.box.append(this.painter.canvas);
    const from = performance.now(), laid = new CityLaid(city), then = performance.now();
    this.painter.takes(laid);
    console.info(`laid in ${Math.round(then - from)} ms, given to the card in ${Math.round(performance.now() - then)}`);
    this.page.fit();
    this.lens.of([0, -66, city.size[0], city.size[1] + 72], this.page.size);
    this.box.addEventListener('wheel', e => { e.preventDefault(); this.lens.nearer(Math.exp(-e.deltaY * 0.0017), [e.clientX, e.clientY]); }, { passive: false });
    this.box.addEventListener('pointerdown', e => { this.held = [e.clientX, e.clientY]; });
    window.addEventListener('pointerup', () => { this.held = undefined; });
    window.addEventListener('pointermove', e => { if (this.held) { this.lens.drag(this.held, [e.clientX, e.clientY]); this.held = [e.clientX, e.clientY]; } });
    Object.assign(window, { kyrieCity: this });
    requestAnimationFrame(this.drawn.bind(this));
  }
  private drawn(now: number): void {
    requestAnimationFrame(this.drawn.bind(this));
    this.lens.step(Math.min(50, now - this.last));
    this.last = now;
    const { lens, page: { size, dots }, hour } = this;
    lens.points = this.page.points;
    this.painter.paint({ lens, size, canvas: dots, hour, seconds: now / 1000 });
  }
}
void CityMain.start();
