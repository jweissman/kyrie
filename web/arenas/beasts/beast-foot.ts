import type { Does } from './beast-cast';

export type Look = 'black' | 'wires';
// What is asked for at the foot of the page.
export interface Asked { does(does: Does): void; looks(look: Look): void; holds(): void; moment(part: number): void;
  another(): void }

// What they may be made to do, how they are seen, and the moment that they are held at.
export class BeastFoot {
  static readonly does: readonly (readonly [Does, string])[] = [['stand', 'Stand'], ['walk', 'Walk'], ['run', 'Run'],
    ['strike', 'Strike'], ['hurt', 'Hurt'], ['fall', 'Fall']];
  readonly panel = Object.assign(document.createElement('div'), { className: 'beasts-foot' });
  private readonly moment = Object.assign(document.createElement('input'), { type: 'range', min: '0', max: '1',
    step: 'any', value: '0' });
  private readonly does: Record<string, HTMLButtonElement>;
  private readonly looks: Record<Look, HTMLButtonElement>;
  private readonly held: HTMLButtonElement;
  private readonly other: HTMLButtonElement;
  constructor(asked: Asked) {
    this.does = Object.fromEntries(BeastFoot.does.map(([d, name]) => [d,
      BeastFoot.button(name, () => { asked.does(d); })]));
    this.looks = { black: BeastFoot.button('Outline', () => { asked.looks('black'); }),
      wires: BeastFoot.button('Wires', () => { asked.looks('wires'); }) };
    this.held = BeastFoot.button('Hold', () => { asked.holds(); });
    this.other = BeastFoot.button('Another', () => { asked.another(); });
    this.moment.setAttribute('aria-label', 'The moment of it');
    this.moment.addEventListener('input', () => { asked.moment(Number(this.moment.value)); });
    this.panel.append(...Object.values(this.does), this.held, this.moment, this.looks.black, this.looks.wires,
      this.other);
  }
  static button(label: string, press: () => void): HTMLButtonElement {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label });
    b.addEventListener('click', press);
    return b;
  }
  // people: who is shown is a person, of whom there are others.
  say(now: { does: Does; still: boolean; black: boolean; wires: boolean; people: boolean }): void {
    for (const [d, b] of Object.entries(this.does)) { b.setAttribute('aria-pressed', String(d === now.does)); }
    for (const look of ['black', 'wires'] as const) { this.looks[look].setAttribute('aria-pressed',
      String(now[look])); }
    this.held.textContent = now.still ? 'Go on' : 'Hold';
    this.other.hidden = !now.people;
  }
  at(part: number): void { this.moment.value = String(part); }
  owns(target: EventTarget | null): boolean { return target === this.moment; }
}
