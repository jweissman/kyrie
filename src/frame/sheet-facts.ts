import type { Act, MemberRow } from '../presentation/screen-types';
import type { Bearing, CharacterSheet, DevelopmentOption, SkillRow } from '../presentation/character-sheet';
import type { DoesRow } from '../presentation/does-rows';
import { Hurt } from '../presentation/hurt';
import { Words } from '../presentation/words';

// A character's sheet in words, worked out once from its own fields for every dress that tells it (OR-11909: the
// painted page sets each out as a figure of its own, and the Spectrum, which has lines and rows, had drawn the
// qualities, the skills and one number, so that nobody there could read their armour class, how many spells were left,
// what their perks and their sign let them do, or what a development would change).
// head: the words a dress may set apart ("Born under the Fox.").
export type FactKind = 'told' | 'background' | 'armour' | 'skills' | 'means' | 'saves' | 'fighting' | 'dc'
  | 'slots' | 'yet' | 'perk' | 'specialty' | 'born' | 'apart' | 'heart';
export interface SheetFact { kind: FactKind; head: string; text: string }
export class SheetFacts {
  // How they are now, after what they are: what holds them, what helps them; and, fallen, what follows for them.
  static stands(m: Pick<MemberRow, 'line' | 'hp' | 'maxHp' | 'conditions' | 'boons' | 'fallen'>): string {
    const hurt = m.fallen ? undefined : Hurt.word(m);
    return [m.line, ...hurt ? [hurt] : [], ...m.conditions, ...m.boons ?? [], ...m.fallen ? [m.fallen] : []].join(', ');
  }
  // What is to be read of them besides the acts and the qualities that are rows of the same page: what a choice rests
  // on first, who they are last, the box of a page having room for the half of it.
  static read(m: Pick<MemberRow, 'name' | 'sheet' | 'background'>): SheetFact[] {
    const s = m.sheet;
    if (!s) { return []; }
    const skills = s.skills.filter(k => !k.means), held = s.skills.filter(k => k.means), b = s.battle;
    return [...this.said('armour', 'Armour class', b && `${b.armour}, ${b.worn ?? 'none worn'}. Lower is harder to hit.`),
      ...this.said('skills', 'Knows', skills.length > 0 && `${skills.map(k => this.skill(k)).join(', ')}.`),
      ...this.said('means', 'Holds', held.length > 0 && `${held.map(k => k.name.toLowerCase()).join(', ')}.`),
      ...this.said('saves', 'Saves:', s.saves.length > 0 && `${s.saves.map(x => this.save(x)).join('; ')}.`),
      ...this.fighting(s).map(x => ({ kind: 'fighting' as const, head: `${x.label}:`, text: `${x.value}.` })),
      ...this.spells(s), ...(s.perks ?? []).map(p => ({ kind: 'perk' as const, head: `${p.name}.`, text: p.lets })),
      ...[this.specialty(m.name, s), this.born(s), this.apart(s), this.heart(s)].filter(f => !!f),
      ...this.said('background', '', this.background(m)), ...this.said('told', '', s.persona?.told)];
  }
  private static said(kind: FactKind, head: string, text?: string | false): SheetFact[] {
    return text ? [{ kind, head, text }] : [];
  }
  static background({ background: b }: Pick<MemberRow, 'background'>): string | undefined {
    return b && `Once ${Words.article(b.toLowerCase())}.`;
  }
  private static skill(k: SkillRow): string {
    return `${k.name.toLowerCase()}${k.sure ? ' (never fails)' : k.check === undefined ? '' : ` ${this.signed(k.check)}`}`;
  }
  private static save(b: Bearing): string { return `${b.line ?? b.label}${b.against ? `, against ${b.against}` : ''}`; }
  // How they fight and are fought, as the rules read them, besides what the blow, the armour and the load say already.
  static readonly banded: ReadonlySet<string> = new Set(['Hit points', 'Strikes with', 'To land a blow', 'To act first',
    'Armour', 'Can carry']);
  static fighting(s: Pick<CharacterSheet, 'fighting'>): Bearing[] { return s.fighting.filter(b => !this.banded.has(b.label)); }
  // The difficulty their spells are resisted at; each level's slots, how many are ready and the spell in each; and the
  // spells known of a level with no slot yet.
  private static spells({ spellcasting: c, does }: Pick<CharacterSheet, 'spellcasting' | 'does'>): SheetFact[] {
    const yet = does.filter(d => d.yet).map(d => `${d.name} (${this.ordinal(d.level ?? 0)} level)`);
    return [...c?.dc !== undefined ? [{ kind: 'dc' as const, head: 'Spells', text: `resisted at DC ${c.dc}.` }] : [],
      ...(c?.levels ?? []).map(l => ({ kind: 'slots' as const, head: `${Words.upper(this.ordinal(l.level))} level:`,
        text: `${l.ready} of ${l.ready + l.spent} ready${l.slots.length ? `: ${l.slots.map(x =>
          `${x.name}${x.ready ? '' : ', spent'}`).join('; ')}` : ''}.` })),
      ...yet.length ? [{ kind: 'yet' as const, head: 'Not yet:', text: `${yet.join(', ')}.` }] : []];
  }
  // What they are sworn or schooled to, and so what their first spells are of: "Deathspeaker. You are a herald of
  // death and the afterlife. Aldith's first prayers are of death."
  static specialty(who: string, { specialty: s }: Pick<CharacterSheet, 'specialty'>): SheetFact | undefined {
    return s && { kind: 'specialty', head: `${s.name}.`,
      text: `${s.about} ${who}'s first ${s.prayers ? 'prayers' : 'spells'} are of ${s.of}.` };
  }
  // The sign they were born under and all its gifts: "Born under the Fox. Hard to pin: … Sly: …" (OR-117).
  static born({ born: b }: Pick<CharacterSheet, 'born'>): SheetFact | undefined {
    return b && { kind: 'born', head: `Born under ${b.sign.replace(/^The /, 'the ')}.`, text: b.gifts.join(' ') };
  }
  // The perk their life began with, and what it says: told nowhere else once they have set out (OR-13511).
  static apart({ apart: a }: Pick<CharacterSheet, 'apart'>): SheetFact | undefined {
    return a && { kind: 'apart', head: `${a.name}.`, text: a.line };
  }
  // What they are at heart, and what it lets them do, of whoever's page it is: "A provider at heart. Can find …".
  static heart({ heart: h }: Pick<CharacterSheet, 'heart'>): SheetFact | undefined {
    return h && { kind: 'heart', head: `${Words.upper(Words.article(h.name))} at heart.`,
      text: (h.line ?? '').replace(/^You can /, 'Can ') };
  }
  // Each spell they could cast at their level that is not offered now (acts: what is), and why not: kept for a fight,
  // nobody the better for it, or no slot left before a rest. A cleric made with three prayers by heart read "What
  // Gytha can do now", two she had not been told of and none of the three (careful-reader-v3-15, P34; OR-13159).
  static waiting({ sheet: s, acts }: Pick<MemberRow, 'sheet' | 'acts'>): string[] {
    const levels = s?.spellcasting?.levels ?? [], offered = this.cast(acts);
    const held = levels.length ? s!.does.filter(d => d.kind === 'spell' && !d.yet && !offered.has(d.id)) : [];
    const most = levels.reduce((n, l) => (l.ready ? Math.max(n, l.level) : n), 0);
    const left = held.filter(d => d.level! <= most), spent = held.filter(d => d.level! > most);
    return [this.names(left.filter(d => !d.afield), 'and', n => `For a fight: ${n}.`),
      this.names(left.filter(d => d.afield), 'or', n => `Nobody needs ${n} now.`),
      this.names(spent, 'or', n => `No slot is left for ${n} until a rest.`)].flatMap(x => x ?? []);
  }
  private static cast(acts: readonly Act[]): Set<string> {
    return new Set(acts.flatMap(a => [...a.binds?.technique ? [a.binds.technique] : [],
      ...this.cast(a.children ?? [])]));
  }
  private static names(of: readonly DoesRow[], by: 'and' | 'or', said: (names: string) => string): string | undefined {
    const most = of.length > this.named ? this.named - 1 : of.length, more = of.length - most;
    const names = [...of.slice(0, most).map(d => d.name), ...more ? [`${more} others`] : []];
    return names.length ? said(Words.listed(names, by)) : undefined;
  }
  private static readonly named = 6;
  // An act's figures, on the page of its rule, which says already what it does and what the die must show: what it
  // throws, its average, its own difficulty where it is not their spells' (dc), what it spends and has left, and what
  // it waits on.
  static act(d: DoesRow, dc?: number): string {
    return [d.dice, d.average !== undefined && `${d.average} on average`, d.dc !== undefined && d.dc !== dc && `DC ${d.dc}`,
      d.cost, d.left !== undefined && `${d.left} left today`, d.needs].filter(Boolean).join(', ');
  }
  // One way to spend a development: what it is, what it would change and what it would open, for the row it is
  // spent by.
  static develops(o: Pick<DevelopmentOption, 'text' | 'changes' | 'opens'>): string {
    return Words.passage([o.text ?? '', ...o.changes, ...(o.opens ?? []).map(w => this.opens(w))].filter(Boolean));
  }
  static opens(what: string): string { return `Opens ${what}`; }
  static line({ head, text }: SheetFact): string { return [head, text].filter(Boolean).join(' '); }
  static signed(n: number): string { return n >= 0 ? `+${n}` : `−${-n}`; }
  static ordinal(n: number): string { return Words.ordinals[n - 1] ?? `${n}th`; }
}
