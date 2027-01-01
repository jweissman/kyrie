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
  constructor() {
    const city = CitySample.city();
    this.box.append(this.painter.canvas);
    this.painter.takes(new CityLaid(city));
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
new CityMain();
