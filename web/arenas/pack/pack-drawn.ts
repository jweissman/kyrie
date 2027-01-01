import type { PackNumber, PackThing, PackTold, PackWould } from '../../../src/presentation/pack-told';

type Parts = readonly (Node | string | undefined)[];
// The page of the pack as it stands, in the page's own elements (OR-14294). What a hand lights and lifts is the
// page's (PackPage); nothing here is worked out, and nothing is kept but what was told.
export class PackDrawn {
  private static made(tag: string, by: Record<string, string | undefined>, parts: Parts = []): HTMLElement {
    const el = document.createElement(tag);
    for (const [name, value] of Object.entries(by)) { if (value !== undefined) { el.setAttribute(name, value); } }
    el.append(...parts.filter(p => p !== undefined));
    return el;
  }
  static page(told: PackTold): HTMLElement[] {
    return [this.numbers(told), this.body(told), this.pack(told), ...told.spells.length ? [this.spells(told)] : []];
  }
  private static numbers({ numbers, load }: PackTold): HTMLElement {
    return this.made('section', { class: 'pack-numbers', 'aria-label': 'The numbers' }, [
      ...numbers.map(n => this.number(n)), this.made('p', { class: 'pack-load' }, [load]),
      this.made('div', { class: 'pack-says', role: 'status' })]);
  }
  private static number({ id, label, value, note, made }: PackNumber): HTMLElement {
    return this.made('button', { type: 'button', class: 'pack-number', 'data-number': id, 'data-nav': '',
      'aria-label': made }, [
      this.made('span', { class: 'l' }, [label]), this.made('b', {}, [value]), this.made('i', { class: 'would' }),
      this.made('span', { class: 'n' }, [note])]);
  }
  private static picture({ picture, mark }: PackThing): HTMLElement | undefined {
    const src = picture ?? mark;
    return src ? this.made('img', { src: `../${src}`, alt: '', draggable: 'false', ...!picture && { class: 'mark' } })
      : undefined;
  }
  // Of what has no picture, what it is.
  private static kind({ at }: PackThing): string { return at ? 'Spell' : ''; }
  private static body({ cells, things }: PackTold): HTMLElement {
    return this.made('section', { class: 'pack-body', 'aria-label': 'Worn' },
      cells.map(({ cell, slot, label, thing }) => {
      const of = thing ? things[thing] : undefined;
      return this.made('button', { type: 'button', class: 'pack-cell', style: `grid-area:${cell}`, 'data-cell': cell,
        'data-slot': slot, 'data-thing': thing, 'data-nav': '', 'aria-label': `${label}: ${of?.name ?? 'nothing'}` },
      [of && this.picture(of), ...of?.picture ?? of?.mark ? [] : [this.made('span', {}, [of?.name ?? label])]]);
    }));
  }
  private static pack({ pack, things }: PackTold): HTMLElement {
    const empty = Array.from({ length: Math.max(0, 20 - pack.length) },
      () => this.made('span', { class: 'pack-none' }));
    return this.made('section', { class: 'pack-kept', 'aria-label': 'In the pack' }, [...pack.map(id => {
      const of = things[id]!;
      return this.made('button', { type: 'button', class: 'pack-tile', 'data-thing': id, 'data-nav': '',
        ...of.not && { 'data-not': '' } }, [this.made('span', { class: 'plate' },
          [this.picture(of) ?? this.made('em', {}, [PackDrawn.kind(of)])]),
        this.made('span', { class: 'n' }, [of.name])]);
    }), ...empty]);
  }
  // A spell's slot is two places: the whole of it for the spell, and the socket at its corner for the charm.
  private static spells({ spells, things }: PackTold): HTMLElement {
    return this.made('section', { class: 'pack-spells', 'aria-label': 'Spells' }, spells.map(of => {
      const { cell, socket, name, does, thing, charm, signature } = of, set = charm ? things[charm] : undefined;
      return this.made('div', { class: 'pack-spell', ...!name && { 'data-empty': '' } }, [
        this.made('button', { type: 'button', class: 'pack-stands', 'data-cell': cell, 'data-thing': thing,
          'data-nav': '' }, [
          this.made('b', {}, [name ?? 'No spell']), signature && this.made('small', {}, ['Signature']),
          this.made('span', {}, [does])]),
        this.made('button', { type: 'button', class: 'pack-socket', 'data-cell': socket, 'data-thing': charm,
          'data-nav': '',
          'aria-label': `The socket of ${name ?? 'an empty slot'}: ${set?.name ?? 'no charm'}` },
            [set && this.picture(set)])]);
    }));
  }
  // What is said of a thing: what it is and does, and what a press of it again would do, or why it does nothing.
  // changes: the numbers as they would be, said here too where the page is too narrow to have both in sight.
  static says(of: PackThing, then: string, changes: readonly string[]): HTMLElement[] {
    return [this.made('h2', {}, [of.name]), ...changes.map(c => this.made('p', { class: 'changes' }, [c])),
      ...[of.does, of.says].filter(Boolean).map(p => this.made('p', {}, [p])),
      this.made('p', { class: 'then' }, [of.not ?? then])];
  }
  static line(text: string): HTMLElement { return this.made('p', {}, [text]); }
  // Each number with what it would be beside it, where that is another.
  static would(root: HTMLElement, would: PackWould = {}): void {
    for (const el of root.querySelectorAll<HTMLElement>('.pack-number')) {
      const then = would[el.dataset.number as keyof PackWould];
      el.querySelector('.would')!.textContent = then ? `→ ${then}` : '';
      el.toggleAttribute('data-would', !!then);
    }
  }
}
