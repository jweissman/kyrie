// What the lights of a hall are asked to do: to be made ready, and to be put on or off. ready is false where this
// browser cannot have them, and why says what was wrong.
export interface Lit { ready(): Promise<boolean>; on(): boolean; turns(): void; why(): string }

// The lights of the hall, which come on by themselves as soon as they can be drawn, the plain drawing going on till
// then (OR-14295). X puts them off and on. While they come a line says so; and where they cannot be had it says that,
// and why, for a press that is answered by nothing is taken for a key that does nothing.
export class HallLights {
  readonly line = Object.assign(document.createElement('p'), { className: 'hall-lights' });
  private wanted = true;
  private coming = false;
  private until = 0;
  // How long a line is left that says how it went, in milliseconds.
  private static readonly told = { off: 2600, never: 12_000 } as const;
  constructor(private readonly lit: Lit) { this.line.setAttribute('role', 'status'); }
  // Whether the hall is still dark, so long after it was come into. Nothing goes on in it till its lights come on, so
  // that whoever plays is in it from the first that is seen of it, and no foe before them (OR-14311). Where the lights
  // take longer than it may be dark, or there are none to be had, it is drawn without them.
  private static readonly dark = 4000;
  // alone: nothing is to be had without them but the plan of a place, and no fight is begun on that.
  isDark(since: number, alone = false): boolean {
    return this.coming && this.wanted && since < (alone ? HallLights.told.never : HallLights.dark);
  }
  // Put the other way, as X asks; while they come, they are called off, or called again.
  async turned(): Promise<void> {
    this.wanted = this.coming ? !this.wanted : !this.lit.on();
    await this.set();
  }
  async set(): Promise<void> {
    if (this.coming) { this.says(this.wanted ? 'Drawing the lights…' : ''); return; }
    if (this.wanted === this.lit.on()) { return; }
    this.coming = true;
    if (this.wanted) { this.says('Drawing the lights…'); }
    try {
      const ready = !this.wanted || await this.lit.ready();
      if (!ready) { this.never(); return; }
      if (this.wanted !== this.lit.on()) { this.lit.turns(); }
      this.says(this.lit.on() ? '' : 'The lights are off. X puts them on.', HallLights.told.off);
    } catch (e) {
      console.error('The lights of the hall', e);
      this.never();
    } finally { this.coming = false; }
  }
  // They went out as they were drawn: the plain drawing has the floor again.
  failed(): void { this.never(); }
  ends(): void { clearTimeout(this.until); this.line.remove(); }
  private never(): void {
    this.wanted = false;
    this.says(`This browser cannot draw the lights. ${this.lit.why()}`.trim(), HallLights.told.never);
  }
  private says(line: string, lasts = 0): void {
    clearTimeout(this.until);
    this.line.textContent = line;
    if (line && lasts) { this.until = window.setTimeout(() => { this.line.textContent = ''; }, lasts); }
  }
}
