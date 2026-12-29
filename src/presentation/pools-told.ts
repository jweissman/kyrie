import type { Modifiers } from '../rules/modifiers';
import { Pools, type Kept } from '../rules/pools';

// What stands before anyone's hit points (Pools), in words: what each pool took of a blow, for the chronicle's dice,
// and what a condition that lays one does, for its card.
export class PoolsTold {
  private static readonly took = { barrier: 'on the barrier', absorption: 'absorbed', temporary: 'off temporary hit points' };
  // In the order the harm met them.
  static kept(kept: Kept | undefined): string[] {
    return Pools.order.flatMap(kind => kept?.[kind] ? [`${kept[kind]} ${this.took[kind]}`] : []);
  }
  // How a formula grows, where nobody is named to work it out for (the books).
  private static readonly grows: [RegExp, string][] = [
    [/^(\d+) \+ floor\(#level \/ (\d+)\) \+ #shield$/, '$1 (1 more every $2 levels, and what a shield is worth)'],
    [/^min\((\d+), (\d+) \* #castingLevel\)$/, '$2 a caster level (to $1)']];
  // A cap on the casting level, in words: one a level to so many, or one every so many.
  static capped(formula: string): string {
    const dice = formula.match(/^roll\(max\(1, floor\(cappedLevel\((\d+)\) \/ (\d+)\)\), (\d+)\)$/);
    if (dice) {
      const [, cap, step, sides] = dice, most = Math.max(1, Math.floor(Number(cap) / Number(step)));
      return `1d${sides} per ${step} caster levels, at least 1d${sides}, to ${most}d${sides}`;
    }
    const odd = formula.match(/^roll\(floor\(\(cappedLevel\((\d+)\) \+ 1\) \/ 2\), (\d+)\)$/);
    if (odd) {
      return `1d${odd[2]} at first level, another every two levels, to ${Math.ceil(Number(odd[1]) / 2)}d${odd[2]}`;
    }
    return formula.replace(/floor\(cappedLevel\((\d+)\) \/ (\d+)\)/g, (_, most: string, by: string) =>
      `1 per ${by} caster levels, to ${Math.floor(Number(most) / Number(by))}`)
      .replace(/cappedLevel\((\d+)\)/g, '1 per caster level, to $1');
  }
  private static grown(formula: string): string | undefined {
    const [way, words] = this.grows.find(([to]) => to.test(formula)) ?? [];
    return way && formula.replace(way, words!);
  }
  private static pool(amount: (formula: string) => string, named: boolean, text: string): string {
    return Number.isFinite(Number(text)) ? text : (named ? undefined : this.grown(text)) ?? amount(text);
  }
  // What becomes of a spell aimed at them alone (SpellTurning), and of one they resist (SpellSaves).
  static turned(m: Modifiers): string[] {
    return [m.turnOnSave ? 'throws twice and keeps the better to resist a spell aimed at them alone, and on a natural '
      + '20 turns back one of the seventh level or lower' : '',
    m.reflectSpellChance ? `turns back ${Math.round(100 * m.reflectSpellChance)} in a hundred spells aimed at them alone` : '',
    m.spellSaveDamage ? `a foe’s spell they resist harms whoever cast it (${m.spellSaveDamage})` : ''];
  }
  // Each pool by what its formula comes to for whoever is named, else by how it grows; and a reduction laid beside
  // them, by what passes it.
  static laid(m: Modifiers, amount: (formula: string) => string, named: boolean): string[] {
    const pool = this.pool.bind(this, amount, named);
    return [...m.barrier ? [`a guard that takes the first ${pool(m.barrier)} harm`] : [],
      ...Object.entries(m.absorbs ?? {}).map(([type, text]) => `the next ${pool(text)} ${type} harm kept off`),
      ...m.tempHp ? [`${pool(String(m.tempHp))} more hit points (spent first)`] : [],
      ...m.reduces ? [this.reduced(m.reduces, ' from each blow of a weapon')] : []];
  }
  static reduced({ amount, unless }: NonNullable<Modifiers['reduces']>, from = ''): string {
    return `${amount} less harm${from}${unless?.length ? `, but from ${unless.join(' or ')}` : ''}`;
  }
}
