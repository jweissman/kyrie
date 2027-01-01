import { Callings, type Dressed } from './callings';
import { Wardrobe } from './wardrobe';

interface Named { id: string; name: string }
// What the catalogue has, as the site is built (scripts/arenas/arena-gear.ts): the callings, and the sheet's places
// with whatever is worn in each.
interface Listed { callings: readonly Named[]; places: readonly (Named & { things: readonly Named[] })[] }

// Who the figure is and what they have on, chosen from short lists: the calling, and a thing for each of the sheet's
// places. What has no drawing yet is named all the same, and says so.
export class FigureGear {
  readonly panel = Object.assign(document.createElement('div'), { className: 'figure-gear' });
  private readonly who = document.createElement('select');
  private readonly rows = document.createElement('div');
  private listed: Listed = { callings: [{ id: 'commoner', name: 'Commoner' }, { id: 'mage', name: 'Mage' }],
    places: [] };
  private on: Record<string, string | undefined> = {};
  constructor(private readonly changed: (dressed: Dressed) => void) {
    this.panel.append(this.line('Calling', this.who), this.rows);
    this.who.addEventListener('change', () => { this.become(this.who.value); });
    void this.read();
  }
  get calling(): string { return this.who.value; }
  private async read(): Promise<void> {
    const got = await fetch('gear.json').catch(() => undefined);
        if (got?.ok) { this.listed = FigureGear.with(await got.json() as Listed); }
    this.filled(this.who, this.listed.callings, id => id in Callings.drawn);
    this.become('commoner');
  }
    // The catalogue's things, and in their places those that a calling has and it does not.
  private static with({ callings, places }: Listed): Listed {
    const own = Object.entries(Wardrobe.own);
    return { callings, places: places.map(p => ({ ...p, things: [...p.things, ...own.filter(([, t]) => t.place === p.id)
      .map(([id, t]) => ({ id, name: t.own }))] })) };
  }
  // The next of those there is a drawing for.
  next(): void {
    const all = this.listed.callings.filter(c => c.id in Callings.drawn),
      at = all.findIndex(c => c.id === this.calling);
    this.become(all[(at + 1) % all.length]!.id);
  }
  private become(calling: string): void {
    this.who.value = calling;
    this.on = { ...Callings.drawn[calling]?.wears };
    const drawn = this.listed.places.filter(p => p.things.some(t => FigureGear.drawn(t.id)));
    const rest = this.listed.places.filter(p => !drawn.includes(p)).map(p => p.name.toLowerCase());
    this.rows.replaceChildren(...drawn.map(place => this.place(place)));
    if (rest.length) {
      this.rows.append(Object.assign(document.createElement('p'),
        { textContent: `No drawing yet: ${rest.join(', ')}.` }));
    }
    this.told();
  }
  private told(): void { this.changed(Callings.dressed(this.calling, this.on)); }
  private static drawn(thing: string): boolean { return thing === 'cloth' || !!Wardrobe.of(thing); }
  private place({ id, name, things }: Listed['places'][number]): HTMLElement {
            const select = document.createElement('select');
    this.filled(select, things, id => FigureGear.drawn(id), 'Nothing');
    select.value = this.on[id] ?? '';
    select.addEventListener('change', () => { this.on[id] = select.value || undefined; this.told(); });
    return this.line(name, select);
  }
  // Those there is a drawing for, and the rest under them, which cannot be chosen.
  private filled(select: HTMLSelectElement, all: readonly Named[], drawn: (id: string) => boolean,
    none?: string): void {
        const rest = all.filter(a => !drawn(a.id));
    const waiting = Object.assign(document.createElement('optgroup'), { label: 'No drawing yet', disabled: true });
    waiting.append(...rest.map(({ id, name }) => new Option(name, id)));
    select.replaceChildren(...none ? [new Option(none, '')] : [],
      ...all.filter(a => drawn(a.id)).map(({ id, name }) => new Option(name, id)),
      ...rest.length ? [waiting] : []);
  }
  private line(name: string, of: HTMLElement): HTMLElement {
    const line = document.createElement('label'), said = Object.assign(document.createElement('span'),
      { textContent: name });
    line.append(said, of);
    return line;
  }
}
