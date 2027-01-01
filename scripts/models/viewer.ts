/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import { Plate, type View } from './plate';
import { Sitter, type Focus, type Pose, type Study } from './sitter';

class Workshop {
  private readonly model = document.querySelector<HTMLSelectElement>('#model')!;
  private readonly focus = document.querySelector<HTMLSelectElement>('#focus')!;
  private readonly wear = document.querySelector<HTMLSelectElement>('#wear')!;
  private readonly large = document.querySelector<HTMLCanvasElement>('#large')!;
  private readonly all = document.getElementById('all')!;
  private readonly phase = document.querySelector<HTMLInputElement>('#phase')!;
  private readonly yaw = document.querySelector<HTMLInputElement>('#yaw')!;
  private readonly pitch = document.querySelector<HTMLInputElement>('#pitch')!;
  private readonly zoom = document.querySelector<HTMLInputElement>('#zoom')!;
  private readonly poses = { stand: 25, walk: 19, run: 12, strike: 52, hurt: 22, fall: 83 };
  private readonly names = Object.values(Sitter.groups).flat();
  private pose: Pose = 'stand';
  private mode = 'Lit';
  private sitter!: Sitter;
  private request = 0;
  private static label(name: string): string {
    if (name === 'woman') { return 'Human · female'; }
    if (name === 'human') { return 'Human · male'; }
    return name[0]!.toUpperCase() + name.slice(1).replaceAll('_', ' ');
  }
  constructor() {
    for (const [group, names] of Object.entries(Sitter.groups)) {
      const opt = document.createElement('optgroup');
      opt.label = group;
      for (const name of names) { opt.append(new Option(Workshop.label(name), name)); }
      this.model.append(opt);
    }
    this.model.addEventListener('change', () => this.choose(this.model.value));
    this.wear.addEventListener('change', () => this.load());
    this.focus.addEventListener('change', () => this.frame(this.focus.value as Focus));
    for (const [id, step] of [['prev', -1], ['next', 1]] as const) {
      document.getElementById(id)!.addEventListener('click', () => {
        const n = this.names.length;
        this.choose(this.names[(this.model.selectedIndex + n + step) % n]!);
      });
    }
    document.getElementById('gallery')!.addEventListener('click', () => this.gallery(!!this.all.hidden));
    document.getElementById('face')!.addEventListener('click', () => this.frame('head'));
    document.getElementById('hand')!.addEventListener('click', () => {
      this.frame(this.sitter.human ? 'right' : 'whole');
      if (!this.sitter.human) { this.pitch.value = '78'; this.yaw.value = '90'; }
    });
    for (const mode of ['Lit', 'Edges', 'Silhouette']) {
      Workshop.button('modes', mode, false).addEventListener('click', () => {
        this.mode = mode;
        this.refresh();
      });
    }
    for (const pose of Object.keys(this.poses) as Pose[]) {
      Workshop.button('poses', pose, true).addEventListener('click', () => {
        this.pose = pose;
        this.phase.valueAsNumber = this.poses[pose];
        this.refresh();
      });
    }
    this.controls();
    this.choose(this.names.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'woman');
    new ResizeObserver(() => this.refresh()).observe(this.large);
  }
  private static button(id: string, name: string, image: boolean): HTMLButtonElement {
    const button = document.createElement('button'), label = document.createElement('span');
    label.textContent = Workshop.label(name);
    button.value = name;
    if (image) { button.append(document.createElement('canvas')); }
    button.append(label);
    document.getElementById(id)!.append(button);
    return button;
  }
  private controls(): void {
    for (const input of [this.phase, this.yaw, this.pitch, this.zoom]) {
      input.addEventListener('input', () => this.refresh());
    }
    const { large, yaw, pitch } = this;
    large.addEventListener('pointerdown', e => {
      large.setPointerCapture(e.pointerId);
      const x = e.clientX, y = e.clientY, angle = yaw.valueAsNumber, tilt = pitch.valueAsNumber;
      const drag = new AbortController();
      large.addEventListener('pointermove', m => {
        yaw.valueAsNumber = ((angle + (m.clientX - x) * 0.65 + 540) % 360) - 180;
        pitch.valueAsNumber = tilt + (m.clientY - y) * 0.45;
        this.refresh();
      }, { signal: drag.signal });
      large.addEventListener('lostpointercapture', () => drag.abort(), { once: true });
    });
    document.getElementById('reset')!.addEventListener('click', () => this.frame('whole'));
    document.getElementById('full')!.addEventListener('click', () => large.requestFullscreen());
    document.getElementById('full')!.hidden = !document.fullscreenEnabled;
  }
  private frame(focus: Focus): void {
    this.focus.value = focus;
    this.yaw.value = focus === 'left' ? '-75' : focus === 'right' ? '75' : this.sitter.human ? '28' : '65';
    this.pitch.value = focus === 'whole' ? '10' : '4';
    this.zoom.value = '100';
    this.refresh();
  }
  private choose(name: string): void {
    this.gallery(false);
    this.model.value = name;
    history.replaceState(null, '', '#' + name);
    this.load();
    this.frame('whole');
  }
  private load(): void {
    const sitter = this.sitter = new Sitter(this.model.value, this.wear.value);
    this.wear.hidden = !sitter.human;
    for (const option of this.focus.options) { option.disabled = option.index >= 2 && !sitter.human; }
    document.getElementById('name')!.textContent = Workshop.label(sitter.id);
    document.querySelector('#hand span')!.textContent = sitter.human ? 'Right hand' : 'From above';
    const parts = document.getElementById('parts')!;
    parts.replaceChildren();
    let count = 0;
    for (const [name, many] of Object.entries(sitter.parts)) {
      const label = document.createElement('span'), number = document.createElement('span');
      label.textContent = Workshop.label(name);
      number.textContent = String(many);
      parts.append(label, number);
      count += many;
    }
    document.getElementById('count')!.textContent = count + ' △';
    document.getElementById('limit')!.textContent = count > sitter.limit ? 'Over budget' : 'Limit ' + sitter.limit;
    document.getElementById('used')!.style.width = Math.min(100, count / sitter.limit * 100) + '%';
    this.refresh();
  }
  private gallery(open: boolean): void {
    this.all.hidden = !open;
    document.getElementById('desk')!.hidden = open;
    document.getElementById('gallery')!.textContent = open ? 'Study' : 'All models';
    if (!open || this.all.childElementCount) { return; }
    for (const [group, names] of Object.entries(Sitter.groups)) {
      const title = document.createElement('h2');
      title.textContent = group;
      this.all.append(title);
      for (const name of names) {
        const button = Workshop.button('all', name, true), sitter = new Sitter(name);
        button.addEventListener('click', () => { this.choose(name); window.scrollTo(0, 0); });
        const view = { yaw: sitter.human ? 0.45 : 1.24, pitch: 0.22, focus: 'whole', mode: 'Lit', zoom: 1 } as const;
        const canvas = button.querySelector('canvas')!;
        canvas.className = 'lit';
        Workshop.draw(canvas, sitter.study('stand', 0.25), view, [340, 280]);
      }
    }
  }
  private static draw(canvas: HTMLCanvasElement, study: Study, view: View, size?: [number, number]): void {
    const dpr = Math.min(2, Math.max(1.25, devicePixelRatio));
    const [w, h] = size ?? [Math.round(canvas.clientWidth * dpr), Math.round(canvas.clientHeight * dpr)];
    if (!w || !h) { return; }
    const { pixels } = new Plate(w, h).draw(study, view);
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d')!.putImageData(new ImageData(pixels, w, h), 0, 0);
  }
  private refresh(): void {
    cancelAnimationFrame(this.request);
    this.request = requestAnimationFrame(() => this.render());
  }
  private render(): void {
    if (!this.all.hidden) { return; }
    const { sitter, mode, large } = this, study = sitter.study(this.pose, this.phase.valueAsNumber / 100);
    const rad = Math.PI / 180, focus = this.focus.value as Focus;
    const view = { yaw: this.yaw.valueAsNumber * rad, pitch: this.pitch.valueAsNumber * rad,
      focus, mode, zoom: this.zoom.valueAsNumber / 100 };
    large.classList.toggle('sil', mode === 'Silhouette');
    Workshop.draw(large, study, view);
    Workshop.draw(document.querySelector('#face canvas')!, study,
      { focus: 'head', yaw: sitter.human ? 0.32 : 0.82, pitch: 0.12, mode: 'Lit', zoom: 1.33 });
    Workshop.draw(document.querySelector('#hand canvas')!, study,
      { focus: sitter.human ? 'right' : 'whole', yaw: 1.35, pitch: sitter.human ? 0.17 : 1.34, mode: 'Lit', zoom: 1 });
    for (const button of document.querySelectorAll<HTMLButtonElement>('#modes button, #poses button')) {
      button.setAttribute('aria-pressed', String(button.value === mode || button.value === this.pose));
      const canvas = button.querySelector('canvas'), pose = button.value as Pose;
      if (!canvas) { continue; }
      Workshop.draw(canvas, sitter.study(pose, this.poses[pose] / 100),
        { ...view, focus: 'whole', zoom: 1, mode: 'Silhouette' });
    }
  }
}

new Workshop();
