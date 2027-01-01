import overlays from '../../data/catalog/item-variations.json';
import type { ItemKind } from '../rules/catalog-schema';
import { Breaking } from '../rules/breaking';
import type { Modifiers } from '../rules/modifiers';

// One way a thing differs from its kind, on one axis (data/catalog/item-variations.json): its word, what is seen of it,
// what it can be laid on, and what it does (see the file's about).
export interface ItemOverlay {
  axis: string; word: string; says: string; kinds: string[];
  steps?: number; toHit?: number; plus?: number; armor?: number; material?: string; magic?: boolean; rare?: boolean;
  modifiers?: Modifiers; value?: { times?: number; plus?: number }; plates?: Record<string, string>;
  source?: { orsino?: string; fidelity?: 'faithful' | 'adapted' };
}

// A thing as its base kind with what varies it laid over it (the owner, 29 November, night: a fine dagger and a +1
// great dagger are a dagger with different effects, never kinds of their own), named by its path as a creature is
// (dagger/great/ironglass: Canon.creature's base/overlay shape). Composed from the base's record and the overlays',
// never written again.
export class ItemOverlays {
  static readonly axes: readonly string[] = overlays.axes;
  static readonly overlays = overlays.variations as Record<string, ItemOverlay>;
  // The SRD 3.5's damage of a weapon by size (srd35-westernesse-v1): each die one step up its row as the weapon is a
  // size larger, the d10 its own row, a d12 and two d4 joining the d6's row where the SRD's table has them.
  private static readonly rows = [['1d2', '1d3', '1d4', '1d6', '1d8', '2d6', '3d6', '4d6', '6d6', '8d6', '12d6'],
    ['1d10', '2d8', '3d8', '4d8', '6d8', '8d8', '12d8']];
  private static readonly joins: Record<string, string> = { '1d12': '3d6', '2d4': '2d6', '2d10': '4d8', '2d12': '6d6' };
  private static readonly lesser: Record<string, string> = { '2d6': '1d10', '1d12': '1d10', '2d4': '1d6', '1d10': '1d8' };
  // A weapon's damage so many sizes larger, its bonus kept ("1d8+2", great: "2d6+2").
  static stepped(damage: string, steps: number): string {
    const m = /^(\d+d\d+)(.*)$/.exec(damage.replace(/\s/g, ''));
    if (!m || !steps) { return damage; }
    let die = m[1]!;
    for (let n = 0; n < Math.abs(steps); n++) { die = steps > 0 ? this.up(die) : this.down(die); }
    return `${die}${m[2]}`;
  }
  private static up(die: string): string {
    const row = this.rows.find(r => r.includes(die));
    return row ? row[Math.min(row.length - 1, row.indexOf(die) + 1)]! : this.joins[die] ?? die;
  }
  // A size smaller (the SRD's Small weapons): a step down its row, a greatsword's 2d6 and a d12 to a d10.
  private static down(die: string): string {
    const row = this.rows.find(r => r.includes(die));
    return this.lesser[die] ?? (row ? row[Math.max(0, row.indexOf(die) - 1)]! : die);
  }
  // Whether an id is a base and overlays laid over it.
  static composed(id: string): boolean { return id.includes('/'); }
  // Why a base cannot take these overlays (one unknown, one not for its kind, two of an axis), else nothing.
  static refused(base: ItemKind, ids: string[]): string | undefined {
    const unknown = ids.find(id => !this.overlays[id]);
    if (unknown) { return `no item variation ${unknown}`; }
    const kind = base.weapon && !base.weapon.natural ? 'weapon' : base.armor || base.slot === 'shield' ? 'armor' : '';
    const unfit = ids.find(id => !this.overlays[id]!.kinds.includes(kind));
    if (unfit) { return `${this.overlays[unfit]!.word} is not for ${base.name}`; }
    const axes = ids.map(id => this.overlays[id]!.axis), twice = axes.find((a, i) => axes.indexOf(a) !== i);
    return twice ? `two variations of its ${twice}` : undefined;
  }
  // The thing a path names, from its base's record (got by id) and its overlays': undefined if the base is no kind or
  // the overlays do not fit it.
  static compose(id: string, base: (id: string) => ItemKind | undefined): ItemKind | undefined {
    const [baseId, ...ids] = id.split('/'), b = base(baseId!);
    if (!b || this.composed(baseId!) || this.refused(b, ids)) { return undefined; }
    const over = [...ids].sort((x, y) => this.axes.indexOf(this.overlays[x]!.axis)
      - this.axes.indexOf(this.overlays[y]!.axis)).map(o => [o, this.overlays[o]!] as const);
    const steps = this.sum(over, 'steps'), plus = this.sum(over, 'plus'), toHit = this.sum(over, 'toHit');
    const borne = b.slot === 'shield' ? plus + this.sum(over, 'armor') : 0;
    const modifiers = this.modifiers(b.modifiers, over.map(([, o]) => o), { toHit: b.weapon ? toHit : 0, borne });
    // Its price: the base's, times what makes it dearer, and what is worked into it besides.
    const value = over.reduce((v, [, o]) => v * (o.value?.times ?? 1), b.value ?? 0)
      + over.reduce((v, [, o]) => v + (o.value?.plus ?? 0), 0);
    const material = over.map(([, o]) => o.material).filter(Boolean).at(-1);
    const plate = over.map(([, o]) => o.plates?.[baseId!]).filter(Boolean).at(-1);
    const magic = over.some(([, o]) => o.magic);
    return { ...b, name: `${over.map(([, o]) => o.word).join(' ')} ${b.name.toLowerCase()}`,
      description: `${b.description} This one is ${over.map(([, o]) => o.says).join(', and ')}.`,
      value: Math.max(0, Math.round(value)), ...b.mass !== undefined ? { mass: b.mass * 2 ** steps } : {},
      ...modifiers ? { modifiers } : {},
      ...b.weapon ? { weapon: { ...b.weapon, damage: this.bonus(this.stepped(b.weapon.damage, steps), plus),
        ...magic ? { tags: [...new Set([...b.weapon.tags ?? [], 'magic'])] } : {} } } : {},
      ...b.breaks ? { breaks: Breaking.enchanted(b.breaks, plus) } : {},
      ...b.armor ? { armor: { ...b.armor, ac: b.armor.ac + plus + this.sum(over, 'armor') } } : {},
      ...material ? { material } : {}, ...plate ? { portrait: plate } : {},
      source: { kyr: true, notes: `${baseId} with ${ids.join(', ')} laid over it (data/catalog/item-variations.json).` } };
  }
  private static sum(over: (readonly [string, ItemOverlay])[], k: 'steps' | 'toHit' | 'plus' | 'armor'): number {
    return over.reduce((n, [, o]) => n + (o[k] ?? 0), 0);
  }
  // Whether a dealer in rare things buys it: one of its overlays is rare.
  static rare(id: string): boolean {
    return this.composed(id) && id.split('/').slice(1).some(o => this.overlays[o]?.rare);
  }
  // A shield's own guard is its modifier (armour class is better when lower): what is laid over it takes it down.
  private static modifiers(own: Modifiers | undefined, over: ItemOverlay[],
    more: { toHit: number; borne: number }): Modifiers | undefined {
    const parts = [own ?? {}, ...over.map(o => o.modifiers ?? {})];
    const out: Modifiers = Object.assign({}, ...parts) as Modifiers;
    const dice = parts.map(p => p.bonusDamage).filter(d => d !== undefined);
    if (dice.length) { out.bonusDamage = dice.length === 1 ? dice[0]! : dice.map(String).join(' + '); }
    const hit = (own?.toHit ?? 0) + more.toHit + over.reduce((n, o) => n + (o.modifiers?.toHit ?? 0), 0);
    if (hit) { out.toHit = hit; }
    if (more.borne) { out.ac = (own?.ac ?? 0) - more.borne; }
    return Object.keys(out).length ? out : undefined;
  }
  // A damage with a bonus more (or less): "1d6" +1 is "1d6+1", "1d8+2" +1 is "1d8+3".
  private static bonus(damage: string, plus: number): string {
    if (!plus) { return damage; }
    const m = /^(\d+d\d+)([+-]\d+)?$/.exec(damage.replace(/\s/g, ''));
    if (!m) { return `${damage}${plus > 0 ? '+' : ''}${plus}`; }
    const n = Number(m[2] ?? 0) + plus;
    return n ? `${m[1]}${n > 0 ? '+' : ''}${n}` : m[1]!;
  }
}
