import type { CharacterSheet } from '../../presentation/character-sheet';
import type { DoesRow } from '../../presentation/does-rows';
import { PlayShares } from './play-shares';
import { SheetPage } from './sheet-page';

const esc = PlayShares.escape;

// The spells of a sheet by their level, each level headed by its slots, and each spell with a mark for every copy
// prepared, filled while it is ready. A rule is given once, without the sentence its heading has said already.
export class SheetSpells {
  static rule(a: DoesRow): string {
    const text = (a.text || a.does || '')
      .replace(/\s*An? [a-z]+ (?:cantrip|spell)(?:, cast at will| of the [a-z]+ level)\.(?: Takes an? [\w-]+ slot\.)?$/, '');
    const dice = a.dice && !text.includes(a.dice.split(' ')[0]!) ? `${a.dice}.` : '';
    return [dice, text].filter(Boolean).join(' ');
  }
  private static marks(ready: number, spent: number): string {
    return ready + spent ? `<span class="slots" role="img" aria-label="${ready} ready, ${spent} spent">${
      '●'.repeat(ready)}${'○'.repeat(spent)}</span>` : '';
  }
  private static spell(a: DoesRow, s: CharacterSheet): string {
    const held = s.spellcasting?.levels.flatMap(l => l.slots).filter(x => x.id === a.id) ?? [];
    const ready = held.filter(x => x.ready).length, common = s.spellcasting?.dc;
    const tags = [a.average === undefined ? undefined : `average ${a.average}`,
      a.dc === undefined || a.dc === common ? undefined : `save DC ${a.dc}`, a.needs,
      a.left === undefined ? undefined : `${a.left} uses left`, a.afield ? 'also in the field' : undefined];
    return this.marks(ready, held.length - ready) + SheetPage.entry(a.name, this.rule(a), tags);
  }
  private static rows(of: DoesRow[], s: CharacterSheet): string {
    return SheetPage.list(of.map(a => this.spell(a, s)), 'pair');
  }
  static html(s: CharacterSheet): string {
    const spells = s.does.filter(a => a.kind === 'spell' || a.kind === 'cantrip'), now = spells.filter(a => !a.yet);
    const levels = new Map(s.spellcasting?.levels.map(l => [l.level, l]));
    const numbers = [...new Set([...now.filter(a => a.kind === 'spell').map(a => a.level ?? 0), ...levels.keys()])];
    const each = numbers.sort((a, b) => a - b).map(n => {
      const at = levels.get(n), mine = now.filter(a => a.kind === 'spell' && (a.level ?? 0) === n);
      const said = at ? ` <small>${this.marks(at.ready, at.spent)} ${at.ready} ready · ${at.spent} spent</small>` : '';
      const told = new Set(mine.map(a => a.id)), other = [...new Set(at?.slots.filter(x => !told.has(x.id))
        .map(x => `${x.name} (${x.ready ? 'ready' : 'spent'})`))];
      return `<h3>Level ${n}${said}</h3>${other.length ? `<p class="key">Also held: ${esc(other.join(', '))}.</p>` : ''}`
        + this.rows(mine, s);
    });
    const cantrips = now.filter(a => a.kind === 'cantrip'), yet = spells.filter(a => a.yet);
    const listed = new Set(s.does.map(a => a.id)), known = (s.known ?? []).filter(k => !listed.has(k.id));
    const dc = s.spellcasting?.dc;
    return SheetPage.section(dc === undefined ? 'Spells' : `Spells · common save DC ${dc}`,
      (cantrips.length ? `<h3>Cantrips <small>cast at will</small></h3>${this.rows(cantrips, s)}` : '') + each.join('')
      + (known.length ? `<h3>Also known</h3>${SheetPage.list(known.map(k => SheetPage.entry(k.name, k.does)), 'pair')}` : '')
      + (yet.length ? `<h3>For later levels</h3>${SheetPage.list(yet.map(a => SheetPage.entry(a.name, this.rule(a),
        [`level ${a.level}`])), 'pair later')}` : ''), 'spells');
  }
}
