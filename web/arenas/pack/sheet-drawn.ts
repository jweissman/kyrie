import type { PackSpell, PackTold } from '../../../src/presentation/pack-told';
import type { Part } from '../../../src/survival/hall-terms';
import { LaneDrawn } from './lane-drawn';
import { PackMarks } from './pack-marks';
import { SheetThreads } from './sheet-threads';

// The sheet of all that they have (OR-14378, DR-740), seen while the run is stopped: a lane for each slot, which is
// the sentence of what stands there, a part of it under each head; what it did in the last minute; and a thread from
// whatever makes a thing to whatever uses it.
export class SheetDrawn {
  private told?: PackTold;
  private threads?: SheetThreads;
  private readonly sized = new ResizeObserver(() => { this.threads?.draws(); });
  constructor(private readonly root: HTMLElement) { this.sized.observe(root); }
  ends(): void { this.sized.disconnect(); }
  hears(told: PackTold, level: number): void {
    this.told = told;
    const { spells, joins, fell } = told, parts = LaneDrawn.parts(spells.map(s => s.words)), { made } = LaneDrawn;
    const lanes = made('div', 'sheet-lanes', this.heads(parts), ...spells.map(s => this.lane(s, parts)));
    lanes.style.setProperty('--parts', parts.map(p => SheetDrawn.wide[p] ?? '1fr').join(' '));
    this.root.replaceChildren(made('header', '', made('h1', '', 'What you cast'),
      made('p', '', `Level ${level}. ${fell}`)), lanes);
    this.threads = new SheetThreads(lanes, joins);
    this.threads.draws();
  }
  // Between what it does and to whom there is a gap of its own, for the threads to go up and down in.
  private static readonly wide: Partial<Record<Part, string>> = { carrier: '.8fr', way: '1.75fr',
    load: '1.5fr var(--gap)' };
  private heads(parts: readonly Part[]): HTMLElement {
    const { made } = LaneDrawn;
    return made('div', 'sheet-heads', made('span', ''), ...parts.flatMap(p => [made('span', '', LaneDrawn.head(p)),
      ...p === 'load' ? [made('span', 'sheet-gap')] : []]), made('span', '', 'In the last minute'));
  }
  private lane(spell: PackSpell, parts: readonly Part[]): HTMLElement {
    const { made } = LaneDrawn, { key, name, label, room, words, says, charms } = spell;
    const empty = !name && !charms.length, more = empty ? 'Empty' : name ?? 'Yourself';
    const lane = made('section', 'sheet-lane', made('div', 'sheet-who', made('em', '', label), made('b', '', more),
      room ? made('small', '', PackMarks.of('room'), room > 1 ? `Room for ${room} charms` : 'Room for a charm') : undefined));
    lane.dataset.lane = key;
    lane.toggleAttribute('data-empty', empty);
    if (empty) {
      lane.append(...words.map(w => made('div', 'sheet-part', LaneDrawn.word(w))), made('p', 'sheet-could', says));
      return lane;
    }
    for (const part of parts) {
      const el = made('div', 'sheet-part', ...words.filter(w => w.part === part).map(w => LaneDrawn.word(w)));
      el.dataset.part = part;
      lane.append(el, ...part === 'load' ? [made('span', 'sheet-gap')] : []);
    }
    lane.append(this.did(spell), this.uses(key));
    return lane;
  }
  private did({ did }: PackSpell): HTMLElement {
    const { made } = LaneDrawn;
    if (!did) { return made('div', 'sheet-did'); }
    const bar = made('i', ''), { most, says, more, part } = did;
    bar.style.width = `${Math.round(Math.min(1, part) * 100)}%`;
    return most === '0' && !more ? made('div', 'sheet-did', made('span', '', 'Nothing yet'))
      : made('div', 'sheet-did', made('b', '', most), made('span', '', says), more ? made('small', '', more) : undefined,
        made('div', 'sheet-bar', bar));
  }
  // Where the page is too narrow for the threads, they are told in lines.
  private uses(key: string): HTMLElement {
    const { made } = LaneDrawn, { joins, spells } = this.told!;
    return made('ul', 'sheet-uses', ...joins.filter(j => j.from === key).map(({ of, to, says }) => {
      const [how, often] = says.split(', '), by = spells.find(s => s.key === to)!.name!;
      const line = made('li', '', PackMarks.of(of === 'heap' ? 'pull' : of), `${how} by ${by}, ${often}`);
      line.dataset.of = of;
      return line;
    }));
  }
}
