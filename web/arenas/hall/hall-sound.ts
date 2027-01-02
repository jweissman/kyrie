import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';
import type { Face } from '../../../src/survival/hall-waves';
import type { HallRats } from './hall-rats';

// A noise through a narrow window of pitch: where that begins and ends, how narrow it is, how loud, and how many
// seconds after now it begins and how long it goes on.
interface Hiss { from: number; to: number; narrow: number; loud: number; after?: number; long: number }
// A note that falls, or rises: where it begins and ends, in turns a second; and so many seconds after now.
interface Note { from: number; to: number; loud: number; long: number; shape?: OscillatorType; after?: number }

// What is heard of whoever shoots (OR-14334): the creak of a bow as it is drawn and the beat of its string, the wind of
// a sling, and an arrow as it comes home in the floor, a wall or somebody. Made, and not recorded, and quiet; from the
// side that it is on, and the further off the less. It is off until it is asked for, by M or from the
// things of whoever plays, and that is remembered.
export class HallSound {
  private static readonly kept = 'kyrie-hall-sound';
  private on?: AudioContext;
  private noise?: AudioBuffer;
  private static readonly heard: ReadonlySet<Happening['kind']> = new Set(['draws', 'whirls', 'throws', 'breaks',
    'strokes', 'heaves', 'circled', 'parries', 'leaps', 'treads', 'tells', 'calls']);
  isOn = HallSound.was();
  // Whoever shows whether it is on.
  shown?: () => void;
  private static was(): boolean {
    try { return localStorage.getItem(HallSound.kept) === '1'; } catch { return false; }
  }
  turned(): void {
    this.isOn = !this.isOn;
    try { localStorage.setItem(HallSound.kept, this.isOn ? '1' : '0'); } catch { /* Then it is not remembered. */ }
    this.shown?.();
  }
  // A browser has only so many of these to give, and each run has one.
  ends(): void { void this.on?.close(); }
  // A page may not sound before whoever reads it has pressed anything in it.
  private context(): AudioContext | undefined {
    if (!this.isOn || typeof AudioContext === 'undefined' || !navigator.userActivation.hasBeenActive) {
      return undefined;
    }
    const on = this.on ??= new AudioContext();
    if (on.state === 'suspended') { void on.resume(); }
    if (!this.noise) {
      this.noise = on.createBuffer(1, on.sampleRate, on.sampleRate);
      const all = this.noise.getChannelData(0);
      for (let i = 0; i < all.length; i++) { all[i] = Math.random() * 2 - 1; }
    }
    return on;
  }
  told(r: Happening, rats: HallRats, you: Point): void {
    const at = 'at' in r ? r.at : 'who' in r && r.who ? rats.stands(r.who) : undefined;
    if (!at || !HallSound.heard.has(r.kind)) { return; }
    const on = this.context(), to = on && HallSound.from(on, at, you);
    if (!on || !to) { return; }
    if (r.kind === 'draws') { this.creaks(on, to); }
    if (r.kind === 'whirls') {
      for (const after of [0, 0.34]) {
        this.hiss(on, to, { from: 260, to: 620, narrow: 3, loud: 0.1, after, long: 0.3 });
      }
    }
    if (r.kind === 'throws' && r.what === 'arrow') { this.looses(on, to); }
    if (r.kind === 'throws' && r.what === 'stone') {
      this.hiss(on, to, { from: 1500, to: 500, narrow: 2, loud: 0.12, long: 0.16 });
    }
    if (r.kind === 'breaks') { this.comes(on, to, r.in); }
    if (r.kind === 'strokes') { this.cuts(on, to, r.beat > 1 || r.hard > 0.5, r.met); }
    if (r.kind === 'circled') { this.cuts(on, to, true, r.met); }
    if (r.kind === 'parries') { this.rings(on, to); }
    if (r.kind === 'leaps') { this.hiss(on, to, { from: 300, to: 900, narrow: 1.3, loud: 0.22, long: r.lasts }); }
    if (r.kind === 'treads') {
      HallSound.note(on, to, { from: 82, to: 34, loud: 0.7, long: 0.3 });
      this.hiss(on, to, { from: 700, to: 140, narrow: 0.8, loud: 0.4, long: 0.24 });
    }
    if (r.kind === 'heaves') { this.hiss(on, to, { from: 420, to: 190, narrow: 1.4, loud: 0.3, long: 0.3 }); }
    if (r.kind === 'calls') { for (const after of [0, 0.22, 0.44]) { this.knocks(on, to, { after, loud: 0.5 }); } }
    if (r.kind === 'tells') { for (const face of r.faces) { this.tells(on, HallSound.by(on, at, you), face); } }
  }
  // The wind of a blade, the lower of the greatest of three; and a dull beat under it where it has met anybody.
  private cuts(on: AudioContext, to: AudioNode, great: boolean, met: number): void {
    const [from, down] = great ? [1500, 380] : [2300, 700];
    this.hiss(on, to, { from, to: down, narrow: 1.2, loud: great ? 0.3 : 0.18, long: great ? 0.26 : 0.17 });
    if (!met) { return; }
    HallSound.note(on, to, { from: great ? 105 : 140, to: 48, loud: great ? 0.5 : 0.3, long: 0.16 });
    this.hiss(on, to, { from: 900, to: 260, narrow: 1, loud: Math.min(0.4, 0.14 + 0.05 * met), long: 0.09 });
  }
  // Steel upon steel: notes that no one string would give together, and are soon gone.
  private rings(on: AudioContext, to: AudioNode): void {
    for (const [i, from] of [1870, 2790, 4130].entries()) {
      HallSound.note(on, to, { from, to: from * 0.985, loud: 0.16 / (i + 1), long: 0.34 - i * 0.08, shape: 'triangle' });
    }
    this.hiss(on, to, { from: 5200, to: 2400, narrow: 1.2, loud: 0.2, long: 0.05 });
  }
  // As near as a door across the hall, whatever lies between: it is meant to be heard.
  private static by(on: AudioContext, [x, y]: Point, [ax, ay]: Point): AudioNode {
    const far = Math.hypot(x - ax, y - ay) || 1, near = Math.min(5, far) / far;
    return HallSound.from(on, [ax + (x - ax) * near, ay + (y - ay) * near], [ax, ay]);
  }
  private knocks(on: AudioContext, to: AudioNode, { after, loud, pitch = 110 }: { after: number; loud: number;
    pitch?: number }): void {
    HallSound.note(on, to, { from: pitch, to: pitch * 0.5, loud, long: 0.16, after });
    this.hiss(on, to, { from: 900, to: 300, narrow: 1, loud: loud * 0.3, after, long: 0.05 });
  }
  // Who comes next, as they are heard behind the doors.
  private tells(on: AudioContext, to: AudioNode, face: Face): void {
    if (face === 'pack') {
      for (const [from, after] of [[330, 0], [392, 0.5], [294, 1.1]] as const) {
        HallSound.note(on, to, { from, to: from * 1.5, loud: 0.16, long: 0.7, shape: 'triangle', after });
        HallSound.note(on, to, { from: from * 1.5, to: from * 1.1, loud: 0.14, long: 1, shape: 'triangle', after: after + 0.6 });
      }
    }
    if (face === 'swarm') {
      for (let i = 0; i < 14; i++) {
        this.hiss(on, to, { from: 3200 + i % 3 * 500, to: 2400, narrow: 5, loud: 0.1, after: i * 0.11, long: 0.06 });
      }
    }
    if (face === 'slings') {
      for (const after of [0, 0.4, 0.8, 1.2]) {
        this.hiss(on, to, { from: 260, to: 620, narrow: 3, loud: 0.14, after, long: 0.34 });
      }
    }
    // Feet: many in step, one pair, or the dead.
    const feet = ({ file: [0.5, 5, 0.34], spear: [0.62, 4, 0.3], dead: [1.1, 3, 0.6] } as
      Partial<Record<Face, readonly [number, number, number]>>)[face];
    for (let i = 0; feet && i < feet[1]; i++) {
      this.knocks(on, to, { after: i * feet[0], loud: feet[2], pitch: face === 'spear' ? 240 : 80 });
    }
    if (face === 'circle') {
      for (const [from, loud] of [[98, 0.16], [147, 0.1], [196, 0.06]] as const) {
        HallSound.note(on, to, { from, to: from * 0.98, loud, long: 2.4, shape: 'triangle' });
      }
    }
  }
  // Fainter with its distance, and on its own side.
  private static from(on: AudioContext, [x, y]: Point, [ax, ay]: Point): AudioNode {
    const loud = on.createGain(), side = on.createStereoPanner(), far = Math.hypot(x - ax, y - ay);
    loud.gain.value = 1 / (1 + (far / 6) ** 2);
    side.pan.value = Math.max(-0.8, Math.min(0.8, (x - ax) / 9));
    loud.connect(side).connect(on.destination);
    return loud;
  }
  // Wood and gut, in a few short creaks that go up as it bends.
  private creaks(on: AudioContext, to: AudioNode): void {
    for (const [i, after] of [0.3, 0.4, 0.49, 0.57, 0.63].entries()) {
      this.hiss(on, to, { from: 520 + i * 90, to: 640 + i * 90, narrow: 14, loud: 0.34, after, long: 0.07 });
    }
  }
  private looses(on: AudioContext, to: AudioNode): void {
    HallSound.note(on, to, { from: 196, to: 150, loud: 0.2, long: 0.22, shape: 'triangle' });
    HallSound.note(on, to, { from: 590, to: 460, loud: 0.06, long: 0.1, shape: 'triangle' });
    this.hiss(on, to, { from: 2600, to: 1100, narrow: 1.5, loud: 0.09, after: 0.02, long: 0.24 });
  }
  private comes(on: AudioContext, to: AudioNode, where: 'floor' | 'wall' | 'body'): void {
    const [pitch, loud] = ({ floor: [150, 0.2], wall: [230, 0.24], body: [88, 0.4] } as const)[where];
    HallSound.note(on, to, { from: pitch, to: pitch * 0.55, loud, long: 0.11 });
    this.hiss(on, to, { from: where === 'body' ? 500 : 1700, to: 400, narrow: 1, loud: 0.13, long: 0.045 });
  }
  private hiss(on: AudioContext, to: AudioNode, { from, to: end, narrow, loud, after = 0, long }: Hiss): void {
    const source = on.createBufferSource(), window = on.createBiquadFilter(), at = on.currentTime + after;
    source.buffer = this.noise!;
    Object.assign(window, { type: 'bandpass' });
    window.Q.value = narrow;
    window.frequency.setValueAtTime(from, at);
    window.frequency.exponentialRampToValueAtTime(end, at + long);
    source.connect(window).connect(HallSound.swells(on, to, [at, long, loud]));
    source.start(at, Math.random() * 0.5, long + 0.02);
  }
  private static note(on: AudioContext, to: AudioNode, { from, to: end, loud, long, shape = 'sine', after = 0 }: Note): void {
    const one = on.createOscillator(), at = on.currentTime + after;
    one.type = shape;
    one.frequency.setValueAtTime(from, at);
    one.frequency.exponentialRampToValueAtTime(end, at + long);
    one.connect(HallSound.swells(on, to, [at, long, loud]));
    one.start(at);
    one.stop(at + long + 0.02);
  }
  // Up at once and then away.
  private static swells(on: AudioContext, to: AudioNode,
    [at, long, loud]: readonly [number, number, number]): AudioNode {
    const level = on.createGain();
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(loud, at + Math.min(0.02, long * 0.25));
    level.gain.exponentialRampToValueAtTime(0.0001, at + long);
    level.connect(to);
    return level;
  }
}
