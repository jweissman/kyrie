import { Likenesses } from '../../web/arenas/beasts/likenesses';
import type { Face } from '../../web/arenas/figure/inks';
import { Plate } from './plate';
import { Sitter, type Study } from './sitter';

type Key = keyof typeof Likenesses.all;
interface Reference { x: number; y: number; yaw: number; pitch: number; roll: number; note: string }
interface Painting { path: string; sha1: string; image: string }

// Centre of the face in the painting, in percent. Angle estimates are for comparison, never part of the rig.
const refs: Record<Key, Reference> = {
  'sitting-circe': { x: 47, y: 33, yaw: 39, pitch: 10, roll: -4,
    note: 'Follow the raised brow to the cheek. Narrow the jaw below it and draw the hair back off the ear.' },
  'sitting-archer': { x: 63, y: 39, yaw: -38, pitch: -3, roll: 13,
    note: 'Keep space between the eyes. Carry the broad base of the nose into a wide mouth and a forward chin.' },
  'sitting-diotima': { x: 37, y: 30, yaw: 23, pitch: -11, roll: -6,
    note: 'Lift the cheekbones under the eyes. Keep the chin broad and the line of the mouth nearly level.' },
  'sitting-hector': { x: 60, y: 28, yaw: 35, pitch: 7, roll: 9,
    note: 'Set the eyes deep under a low brow. Keep a straight bridge and a square turn at the base of the beard.' },
  'sitting-merlin': { x: 48, y: 33, yaw: 21, pitch: -4, roll: -15,
    note: 'Let the tip of the nose fall below the wings. Hollow the cheeks between the brow and the silver beard.' },
  'sitting-bradamante': { x: 47, y: 30, yaw: -81, pitch: -1, roll: 0,
    note: 'Check the line from the brow down to the tip in profile. Bring the chin out almost as far as the lips.' },
  'sitting-priest': { x: 33, y: 38, yaw: 38, pitch: 21, roll: 5,
    note: 'Follow the dome of the head into the ridge of the brow. Narrow the eyes above the hollow cheeks.' },
  'sitting-smith': { x: 48, y: 25, yaw: 15, pitch: -5, roll: -4,
    note: 'Keep the temples broad. Carry that width down through the cheeks and jaw to the beard.' },
  'sitting-sappho': { x: 30, y: 37, yaw: 29, pitch: -24, roll: -12,
    note: 'Keep the nose short and upper lip full. Leave space between the open eye and the high arch of the brow.' },
};
const controls: Record<keyof Face, string> = {
  temples: 'Temple width', forehead: 'Forehead', brow: 'Brow height', slope: 'Brow tilt', spacing: 'Eye spacing',
  eyes: 'Eye opening', breadth: 'Nose width', bridge: 'Bridge relief',
  nose: 'Nose length', lips: 'Lip fullness', cheeks: 'Cheek fullness', mouth: 'Mouth width', jaw: 'Jaw width',
  chin: 'Chin reach', ears: 'Ear point',
};
const angles = [['−90°', -90, 0], ['−45°', -45, 0], ['Front', 0, 0], ['+45°', 45, 0], ['+90°', 90, 0],
  ['Above', 0, 32], ['Below', 0, -25], ['Back', 180, 0]] as const;

export class Heads {
  private readonly paintings: Record<Key, Painting> = JSON.parse(document.querySelector('#paintings')!.textContent!);
  private readonly portrait = document.querySelector<HTMLImageElement>('#painting')!;
  private readonly canvas = document.querySelector<HTMLCanvasElement>('#bust')!;
  private readonly angles = document.getElementById('angles')!;
  private readonly zoom = document.querySelector<HTMLInputElement>('#scale')!;
  private readonly edits = new Map<string, Face>();
  private readonly inputs = new Map<keyof Face, HTMLInputElement>();
  private id: Key = 'sitting-circe';
  private mode = 'Lit';
  private yaw = 0;
  private pitch = 0;
  private roll = 0;
  private request = 0;
  get current(): string { return this.id; }
  model(id: string, wear?: string): Sitter { return new Sitter(id, wear, this.edits.get(id)); }
  constructor() {
    for (const id of Object.keys(refs) as Key[]) {
      const name = id.slice(8);
      const button = Heads.button('sitters', name[0]!.toUpperCase() + name.slice(1));
      button.value = id;
      button.addEventListener('click', () => this.select(id));
    }
    for (const [title, yaw, pitch] of angles) {
      const button = Heads.button('angles', title);
      button.prepend(document.createElement('canvas'));
      button.addEventListener('click', () => this.turn(yaw, pitch));
    }
    for (const mode of ['Lit', 'Clay', 'Edges', 'Silhouette']) {
      Heads.button('surface', mode).addEventListener('click', () => {
        this.mode = mode;
        this.refresh();
      });
    }
    for (const key of Object.keys(controls) as (keyof Face)[]) { this.control(key); }
    this.zoom.addEventListener('input', () => this.refresh());
    document.getElementById('restore')!.addEventListener('click', () => {
      this.edits.delete(this.id);
      this.sync();
    });
    document.getElementById('neutral')!.addEventListener('click', () => {
      this.edits.set(this.id, {});
      this.sync();
    });
    document.getElementById('export')!.addEventListener('click', () => this.save());
    document.getElementById('match')!.addEventListener('click', () => this.match());
    document.getElementById('source')!.addEventListener('click', () => {
      const full = this.portrait.classList.toggle('entire');
      document.querySelector('#source span')!.textContent = full ? 'Show face' : 'Full painting';
    });
    this.drag();
    new ResizeObserver(() => this.refresh()).observe(this.canvas);
  }
  private static button(group: string, name: string): HTMLButtonElement {
    const button = document.createElement('button');
    button.textContent = name;
    document.getElementById(group)!.append(button);
    return button;
  }
  private control(key: keyof Face): void {
    const label = document.createElement('label'), input = document.createElement('input');
    input.type = 'range';
    input.min = '-1';
    input.max = '1';
    input.step = '0.01';
    input.setAttribute('aria-label', controls[key]);
    label.append(controls[key], input, document.createElement('output'));
    this.inputs.set(key, input);
    input.addEventListener('input', () => {
      this.edits.set(this.id, { ...this.face(), [key]: input.valueAsNumber });
      this.sync();
    });
    document.getElementById('traits')!.append(label);
  }
  private face(): Face { return this.edits.get(this.id) ?? Likenesses.all[this.id].face; }
  private sync(): void {
    const face = this.face();
    for (const [key, input] of this.inputs) {
      input.valueAsNumber = face[key] ?? 0;
      input.nextElementSibling!.textContent = input.valueAsNumber.toFixed(2);
    }
    this.refresh();
  }
  open(name: string): void { this.select(Object.hasOwn(refs, name) ? name as Key : this.id); }
  private select(id: Key): void {
    this.id = id;
    history.replaceState(null, '', '#head/' + id);
    const { x, y, note } = refs[id], painting = this.paintings[id];
    this.portrait.src = painting.image;
    this.portrait.alt = 'Portrait of ' + id.slice(8);
    this.portrait.style.transform = 'translate(-' + x + '%, -' + y + '%)';
    document.getElementById('origin')!.textContent = painting.path;
    document.getElementById('note')!.textContent = note;
    for (const button of document.querySelectorAll<HTMLButtonElement>('#sitters button')) {
      button.setAttribute('aria-pressed', String(button.value === id));
    }
    this.match();
    this.sync();
  }
  private match(): void {
    this.zoom.value = '100';
    const { yaw, pitch, roll } = refs[this.id];
    this.turn(yaw, pitch, roll);
  }
  private turn(yaw: number, pitch: number, roll = 0): void {
    this.roll = roll;
    this.yaw = yaw;
    this.pitch = Math.max(-75, Math.min(75, pitch));
    this.refresh();
  }
  private drag(): void {
    this.canvas.addEventListener('pointerdown', event => {
      const { yaw, pitch, canvas } = this, drag = new AbortController();
      canvas.setPointerCapture(event.pointerId);
      canvas.addEventListener('pointermove', e => {
        const next = yaw + (e.clientX - event.clientX) * 0.6;
        this.turn(next - 360 * Math.round(next / 360), pitch + (e.clientY - event.clientY) * 0.4, this.roll);
      }, { signal: drag.signal });
      canvas.addEventListener('lostpointercapture', () => drag.abort(), { once: true });
    });
  }
  private save(): void {
    const { path, sha1 } = this.paintings[this.id], link = document.createElement('a');
    const data = { source: { path, sha1 }, look: this.model(this.id).look };
    link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    link.download = this.id + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  private refresh(): void {
    cancelAnimationFrame(this.request);
    this.request = requestAnimationFrame(() => { if (this.canvas.clientWidth) { this.render(); } });
  }
  private draw(canvas: HTMLCanvasElement, study: Study, [yaw, pitch]: [number, number], zoom = 1): void {
    const rad = Math.PI / 180;
    canvas.className = this.mode === 'Silhouette' ? 'sil' : 'lit';
    Plate.paint(canvas, study, { focus: 'head', mode: this.mode, yaw: yaw * rad, pitch: pitch * rad,
      zoom, bust: true, roll: canvas === this.canvas ? this.roll * rad : 0 });
  }
  private render(): void {
    const model = this.model(this.id), study = model.bust();
    this.draw(this.canvas, study, [this.yaw, this.pitch], this.zoom.valueAsNumber / 100);
    const angle = Math.round(this.yaw) + '° / ' + Math.round(this.pitch) + '°';
    document.getElementById('degrees')!.textContent = angle + (this.roll ? ' / ' + this.roll + '°' : '');
    document.getElementById('total')!.textContent = Object.values(model.parts).reduce((a, b) => a + b) + ' △ dressed';
    for (const [i, button] of this.angles.querySelectorAll('button').entries()) {
      const [, yaw, pitch] = angles[i]!;
      button.setAttribute('aria-pressed', String(!this.roll && this.yaw === yaw && this.pitch === pitch));
      this.draw(button.querySelector('canvas')!, study, [yaw, pitch]);
    }
    for (const button of document.querySelectorAll('#surface button')) {
      button.setAttribute('aria-pressed', String(button.textContent === this.mode));
    }
  }
}
