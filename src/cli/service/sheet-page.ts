import type { CharacterSheet, Bearing } from '../../presentation/character-sheet';
import type { DoesRow } from '../../presentation/does-rows';
import { Hurt } from '../../presentation/hurt';
import { PlayShares } from './play-shares';
import type { PlaySheets } from './play-sheets';
import { SheetSpells } from './sheet-spells';
import { SheetStyle } from './sheet-style';

export type SheetData = ReturnType<typeof PlaySheets.read>;
// The portrait as it is put in the page: its bytes as a data address, where its face sits, whose painting it is, and,
// of a sitter painted small in the dark, the part of the painting they fill (its left, its top and its side).
export interface SheetFace { src: string; focus?: number; credit?: string;
  part?: { x: number; y: number; side: number } }

const esc = PlayShares.escape;

// The character sheet as a page of its own, for a screen, a phone and paper (the owner, 30 December: "Could we fold
// the portrait into the character sheet pdf? … it was very rough when I last saw it"; OR-14006). Who they are and what
// a table asks for in play first: the portrait, the figures, the qualities, saves and blows; then the spells by their
// level; then the gifts and the gear, which are looked up seldom.
export class SheetPage {
  static signed(n: number): string { return n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0'; }
  static title(name: string): string { return name.charAt(0).toUpperCase() + name.slice(1); }
  static section(title: string, body: string, kind = ''): string {
    return body ? `<section${kind ? ` class="${kind}"` : ''}><h2>${esc(title)}</h2>${body}</section>` : '';
  }
  static list(lines: string[], kind = ''): string {
    return lines.length ? `<ul${kind ? ` class="${kind}"` : ''}>${lines.map(l => `<li>${l}</li>`).join('')}</ul>` : '';
  }
  static entry(name: string, detail?: string, tags: (string | undefined)[] = []): string {
    const extra = tags.filter(Boolean).map(t => esc(t!)).join(' · ');
    return `<strong>${esc(this.title(name))}</strong>${extra ? ` <small>${extra}</small>` : ''}`
      + (detail ? `<div>${esc(detail)}</div>` : '');
  }
  // A name, and its figure at the line's end, as a stat block sets it.
  private static figure(name: string, value: string, about?: string): string {
    return `<b>${esc(this.title(name))}${about ? ` <small>${esc(about)}</small>` : ''}</b><i>${esc(value)}</i>`;
  }

  private static head({ character: c, sheet: s }: SheetData, face?: SheetFace): string {
    const told = s.persona?.told ?? s.persona?.like;
    return `<header>${face ? this.face(c.name, face) : ''}<div class="who"><h1>${esc(c.name)}</h1>`
      + `<p class="line">Level ${esc(c.level)} · ${esc(c.identity)}</p>`
      + `${told ? `<p class="told">${esc(told)}</p>` : ''}${this.vitals(c, s)}</div></header>`;
  }
  private static face(name: string, { src, focus = 30, part }: SheetFace): string {
    const [side, left, top] = part ? [1 / part.side, -part.x / part.side, -part.y / part.side].map(n =>
      `${Math.round(1000 * n) / 10}%`) : [];
    const held = part ? `position:absolute;width:${side};height:${side};left:${left};top:${top}`
      : `object-position:50% ${focus}%`;
    return `<div class="face"><img alt="${esc(name)}" src="${src}" style="${held}"></div>`;
  }
  private static tile(name: string, value: string, more = ''): string {
    return `<div><dt>${name}</dt><dd>${esc(value)}</dd>${more}</div>`;
  }
  private static vitals(c: SheetData['character'], s: CharacterSheet): string {
    const b = s.battle, left = Hurt.left(c);
    const hurt = left === undefined ? '' : `<span class="meter"><span style="width:${Math.round(left)}%"></span></span>`
      + `<small>${esc(Hurt.word(c) ?? '')}</small>`;
    return `<dl class="vitals">${this.tile('Hit points', String(c.maxHp), hurt)}`
      + (b ? this.tile('Armour class', String(b.armour)) + this.tile('Initiative', this.signed(b.first)) : '')
      + (c.maxMana ? this.tile('Power', `${c.mana}/${c.maxMana}`) : '') + this.tile('Coin', String(c.gold))
      + this.tile('Experience', `${c.experience} XP`, c.next === undefined ? '' : `<small>of ${esc(c.next)}</small>`) + '</dl>';
  }
  private static qualities(s: CharacterSheet): string {
    const tiles = s.qualities.map(q => {
      const apart = [q.base === q.score ? '' : `Base ${q.base}`, q.fight === q.check ? '' : `Fight ${this.signed(q.fight)}`];
      return `<li><h3>${esc(q.name)}</h3><b>${this.signed(q.check)}</b><span>${esc(q.score)}</span>`
        + `<em>${esc(q.word)}</em>${apart.filter(Boolean).map(a => `<small>${a}</small>`).join('')}</li>`;
    });
    const noted = s.qualities.some(q => q.base !== q.score || q.fight !== q.check);
    return `<ul class="qualities">${tiles.join('')}</ul>` + (noted
      ? '<p class="key">The large figure is added to a Check. A Fight figure is given where a fight reads another, and '
        + 'the Base score where something worn or cast has changed it.</p>' : '');
  }

  private static fighting(s: CharacterSheet): string {
    // Said already: the hit points above, the load beside the gear.
    const lines = s.fighting.filter((f: Bearing) => !['Hit points', 'Can carry'].includes(f.label));
    return this.section('Fighting', lines.length ? `<dl class="said">${lines.map(f =>
      `<dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd>`).join('')}</dl>` : '');
  }
  private static saves(s: CharacterSheet): string {
    return this.section('Saves', this.list(s.saves.map(v => {
      const { quality, against } = v as Bearing & { quality?: string; against?: string };
      return quality && against ? this.figure(quality, v.value, `against ${against}`) : this.figure(v.label, v.value);
    }), 'figures'));
  }
  private static skills(s: CharacterSheet): string {
    return this.section('Skills', this.list(s.skills.map(x => this.figure(x.name,
      x.sure ? 'never fails' : x.check === undefined ? '' : this.signed(x.check))
      + `<div>${esc(x.text)}</div>`), 'figures'));
  }
  private static effects({ conditions, advances }: SheetData): string {
    return this.section('Upon them now', this.list(conditions.map(x => this.entry(x.name, x.rule, [x.left]))))
      + this.section('Advancement available', this.list(advances.map(x => esc(x))));
  }
  private static actions(s: CharacterSheet): string {
    return this.section('Actions', this.list(s.does.filter(a => a.kind === 'blow' || a.kind === 'ability')
      .map(a => this.act(a)), 'pair'));
  }
  private static act(a: DoesRow): string {
    return this.entry(a.name, SheetSpells.rule(a), [a.average === undefined ? undefined : `average ${a.average}`,
      a.cost, a.needs, a.left === undefined ? undefined : `${a.left} uses left`,
      a.dc === undefined ? undefined : `save DC ${a.dc}`, a.afield ? 'also in the field' : undefined,
      a.yet ? 'not yet available' : undefined]);
  }

  private static gifts({ sheet: s, traits }: SheetData): string {
    return this.section('Gifts and training', this.list([
      ...s.specialty ? [this.entry(s.specialty.name, s.specialty.about)] : [],
      ...s.born ? [this.entry(s.born.sign, s.born.gifts.join(' · '), ['birth sign'])] : [],
      ...s.heart ? [this.entry(s.heart.name, s.heart.line)] : [],
      ...s.apart ? [this.entry(s.apart.name, s.apart.line)] : [],
      ...s.perks?.map(p => this.entry(p.name, p.lets)) ?? [],
      ...traits.map(t => this.entry(t.name, t.description, [t.category]))], 'pair'));
  }
  private static at(i: SheetData['inventory'][number]): string {
    return i.stowed ? 'stowed during transformation' : i.slot ?? (i.equipped ? 'equipped' : 'packed');
  }
  private static gear({ sheet: s, inventory }: SheetData): string {
    const free = s.worn.filter(w => !w.item && !w.flame).map(w => w.cell.replaceAll('_', ' ').replace(/-\d+$/, ''));
    // What is worn first, then what is packed.
    const all = [...inventory].sort((a, b) => Number(b.equipped) - Number(a.equipped));
    const lines = [...all.map(i => this.figure(i.name, this.at(i),
      [i.material, i.charges === undefined ? undefined : `${i.charges} charges`].filter(Boolean).join(' · '))),
    ...s.worn.flatMap(w => w.flame ? [esc(w.flame.said)] : [])];
    return this.section('Equipment', this.list(lines, 'figures pair')
      + `<p class="key">${esc(s.burden.said)}.${free.length ? ` Free slots: ${esc([...new Set(free)].join(', '))}.` : ''}</p>`);
  }
  private static nature(s: CharacterSheet): string {
    return this.section('Character', s.persona?.words.length ? `<dl class="nature">${s.persona.words.map(p =>
      `<div><dt>${esc(p.quarter)}</dt><dd>${esc(p.words.join(', '))}</dd></div>`).join('')}</dl>` : '');
  }

  static html(data: SheetData, revision: number, face?: SheetFace): string {
    const { character: c, sheet: s } = data;
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" '
      + 'content="width=device-width,initial-scale=1">'
      + `<title>${esc(c.name)} · Kyrie character sheet</title><style>${SheetStyle.css()}</style></head><body><main>`
      + this.head(data, face) + this.qualities(s)
      + `<div class="halves">${this.effects(data)}${this.fighting(s)}${this.saves(s)}${this.skills(s)}${
        this.nature(s)}</div>`
      + this.actions(s) + SheetSpells.html(s) + this.gifts(data) + this.gear(data)
      + `<footer>${esc(data.note)}${face?.credit ? ` Portrait: ${esc(face.credit)}.` : ''} Revision ${esc(revision)}.`
      + ' <span>To keep it on paper or as a PDF, print this page.</span></footer></main></body></html>';
  }
}
