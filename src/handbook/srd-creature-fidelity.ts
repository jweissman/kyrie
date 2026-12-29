import srd from '../../data/sources/srd35/monsters.json';
import concordance from '../../data/sources/srd35/concordance.json';
import { BookOpposition } from '../canon/book-opposition';
import { Content } from '../content';
import { Effects } from '../effects';
import { Fighting } from '../rules/fighting';
import { KindDefenses } from '../kind-defenses';
import type { Fighter } from '../model';
export type Grade = 'pass' | 'fail' | 'unsupported' | 'unassessed' | 'proved';
export interface Grades { structural: Grade; resolution: Grade; identity: Grade }

// A catalog creature (a species or a composed body: ghoul/barrow) against its Revised 3.5 SRD stat block, field by
// field, as a fighter made of it at as many levels as it has Hit Dice (one if it grows as Orsino's do): its Hit Dice
// as written, maximum hit points and printed ability scores, armour class (21 less the SRD's), routine, each blow's
// hit chance and noncritical damage; its defences (reduction and what
// passes it, flat resistances, energy immunities, regeneration, spell resistance: SpellResistance); its special
// attacks, as the concordance records which a conversion carries; and its saves, as Westernesse rolls them (the score
// and the level) against the SRD's three. Each exact, differs, orsino (no SRD value taken: Orsino's own), or engine
// (the SRD's needs what Westernesse lacks).
export type CreatureVerdict = 'exact' | 'converted' | 'differs' | 'orsino' | 'engine' | 'n/a';
interface SrdMonster {
  name: string; hitDice: string; hp: number; ac: number;
  attacks: { name: string; count: number; dice: string; bonus: number; plus: number;
    extra?: { dice: string; type: string } }[];
  specialAttacks: string[]; specialQualities: string[]; saves: Record<string, number>;
  reduction: { amount: number; unless: string[]; all?: true }[];
  scores: Record<string, number | null>;
  resistance: Record<string, number>; immunity: string[]; sr?: number; regeneration?: number; cr: string;
  fastHealing?: number;
}
// `own`: a defence the game gives the kind that its block has not, by name (a rat's weakness to poison: every kind of
// harm has a use in the first dungeons, the owner's word of 25 December), shown beside the block's as converted.
interface Entry { srd: string; carries?: Record<string, string>; own?: string[]; notes?: string }
export interface Cell { verdict: CreatureVerdict; ours: string; theirs: string }
export const creatureFields = ['hitDice', 'hp', 'scores', 'armour', 'attacks', 'bonus', 'hit', 'damage', 'energy', 'defences',
  'specials', 'saves'] as const;
export type CreatureRow = { id: string; srd: string; grades: Grades } & Record<typeof creatureFields[number], Cell>;
export class CreatureFidelity {
  static readonly monsters = srd.monsters as unknown as Record<string, SrdMonster>;
  static readonly map = concordance.creatures as unknown as Record<string, Entry>;
  static rows(): CreatureRow[] {
    return Object.keys(this.map).filter(id => BookOpposition.listed(id)).map(id => this.row(id));
  }
  static readonly identities = (concordance as { identities?: Record<string, string> }).identities ?? {};
  static readonly structural = ['hitDice', 'hp', 'scores', 'armour'] as const;
  static readonly resolution = ['attacks', 'bonus', 'hit', 'damage', 'energy', 'defences', 'saves'] as const;
  // Faithful in structure and resolution both (play identity, its specials and a focused test, reported beside).
  static faithful(row: CreatureRow): boolean { return row.grades.structural === 'pass' && row.grades.resolution === 'pass'; }
  private static passes(row: Record<string, Cell>, keys: readonly string[]): boolean {
    return keys.every(k => ['exact', 'converted', 'n/a'].includes(row[k]!.verdict));
  }
  static row(id: string, fighter?: Fighter): CreatureRow {
    const entry = this.map[id]!, m = this.monsters[entry.srd]!, kind = BookOpposition.species(id);
    const dice = kind.statistics?.hitDice, level = dice ? Number(dice.split('d')[0]) || 1 : 1;
    const f = fighter ?? new Content(`srd:${id}`).creature(id, 'srd', 'goblins', level);
    const cells = {
      hitDice: dice ? this.cell(dice.replace(/\s+/g, ''), this.fraction(m.hitDice)) : { verdict: 'orsino' as const, ours: 'grows',
        theirs: m.hitDice },
      hp: this.cell(String(f.maxHp), String(m.hp)), scores: this.scores(f, m),
      armour: this.cell(String(Fighting.armorClass(Effects.combatant(f))), String(21 - m.ac)),
      attacks: this.cell(this.blows(f), m.attacks.flatMap(a => Array(a.count).fill(a.dice)).sort().join(' ')),
      bonus: this.bonus(f, m), hit: this.hit(f, m), damage: this.damage(f, m), energy: this.extra(f, m),
      defences: this.defences(f, m, entry.own),
      specials: this.specials(f, entry, m),
      saves: this.saves(f, m) };
    return { id, srd: entry.srd, ...cells, grades: { structural: this.passes(cells, this.structural) ? 'pass' : 'fail',
      resolution: this.passes(cells, this.resolution) ? 'pass' : 'fail',
      identity: this.identities[id] && this.passes(cells, ['specials']) ? 'proved' : 'unassessed' } };
  }
  // Compare every printed numeric score. A missing ability is a different rule, reported separately.
  private static scores(f: Fighter, m: SrdMonster): Cell {
    const scores = Effects.scores(f) as Record<string, number>;
    const fields = Object.keys(m.scores).filter(k => m.scores[k] !== null);
    return this.cell(fields.map(k => scores[k]).join('/'), fields.map(k => m.scores[k]).join('/'));
  }
  // An easy mark cannot distinguish two high bonuses once both hit on a natural two.
  private static bonus(f: Fighter, m: SrdMonster): Cell {
    const attacker = Effects.combatant(f);
    const ours = (f.equipment.routine ?? [f.equipment.weapon]).map(weapon =>
      Fighting.toHit({ ...attacker, weapon }) + 20 - Fighting.thac0(attacker.level));
    const theirs = m.attacks.flatMap(a => Array.from({ length: a.count }, () => a.bonus));
    return this.cell(ours.join(' / '), theirs.join(' / '));
  }
  // Every blow's chance to hit the census's mark, a person at SRD AC 15 (Westernesse 5), in the source's order.
  private static chance(need: number): number { return Math.min(19, Math.max(1, 21 - need)) / 20; }
  private static chances(values: number[]): string { return values.map(v => `${Math.round(v * 100)}%`).join(' / '); }
  static hit(f: Fighter, m: SrdMonster): Cell {
    const combatant = Effects.combatant(f);
    const mark = { ...combatant, armorAc: 5, hide: 0, dexterity: 10, modifiers: {}, fixedToHit: undefined };
    const ours = (f.equipment.routine ?? [f.equipment.weapon])
      .map(weapon => Fighting.chance({ ...combatant, weapon }, mark));
    const theirs = m.attacks.flatMap(a => Array.from({ length: a.count }, () => this.chance(15 - a.bonus)));
    if (!theirs.length) { return { verdict: 'n/a', ours: this.chances(ours), theirs: '' }; }
    return { verdict: ours.length === theirs.length && ours.every((v, i) => Math.abs(v - theirs[i]!) < 0.000001)
      ? 'exact' : 'differs', ours: this.chances(ours), theirs: this.chances(theirs) };
  }
  // Noncritical weapon damage before other bonuses or defenses, for each strike in order.
  static damage(f: Fighter, m: SrdMonster): Cell {
    const attacker = Effects.combatant(f);
    const theirs = m.attacks.flatMap(a => Array.from({ length: a.count }, () => this.blow(a.dice, a.plus)));
    const ours = (f.equipment.routine ?? [f.equipment.weapon]).map(w => {
      if (/^\d+$/.test(w.damage) && w.damageBonus === 0) { return w.damage; }
      const match = /^(\d+)d(\d+)([+-]\d+)?$/.exec(w.damage.replace(/\s+/g, ''));
      if (!match) { return undefined; }
      const stat = w.missile ? attacker.dexterity : attacker.strength;
      const bonus = w.damageBonus ?? (w.lesser ? 0 : Math.max(0, Fighting.statMod(stat)));
      const total = Number(match[3] ?? 0) + bonus;
      return this.blow(`${match[1]}d${match[2]}`, total)
        + (w.damageBonus === undefined && Number(match[1]) + total < 1 ? ' (no minimum)' : '');
    });
    const said = ours.map(x => x ?? '?').join(' / '), expected = theirs.join(' / ');
    if (!theirs.length) { return { verdict: 'n/a', ours: said, theirs: '' }; }
    if (ours.some(x => x === undefined)) { return { verdict: 'engine', ours: said, theirs: expected }; }
    return this.cell(said, expected);
  }
  private static blow(dice: string, bonus: number): string {
    return `${dice}${bonus > 0 ? `+${bonus}` : bonus < 0 ? String(bonus) : ''}`;
  }
  // The SRD's fraction of a die (a rat's 1/4 d8, one hit point) as Westernesse writes it: 1d8/4.
  private static fraction(hd: string): string { return hd.replace(/^(\d+)\/(\d+)d(\d+)$/, '$1d$3/$2'); }
  // What every fighter can do, which is no special attack of a kind's: standing on guard, running away.
  static readonly common = ['defend', 'flee', 'wait'];
  private static cell(ours: string, theirs: string): Cell {
    return { verdict: !ours && !theirs ? 'n/a' : ours === theirs ? 'exact' : 'differs', ours, theirs };
  }
  private static blows(f: Fighter): string {
    return (f.equipment.routine ?? [f.equipment.weapon]).map(w => w.damage.replace(/[+-]\d+$/, '')).sort().join(' ');
  }
  static readonly energies: Record<string, string> = { electricity: 'lightning', sonic: 'sonic' };
  private static energy(k: string): string { return this.energies[k] ?? k; }
  // Extra energy on a particular strike, independently of its physical damage.
  private static extra(f: Fighter, m: SrdMonster): Cell {
    const ours = (f.equipment.routine ?? [f.equipment.weapon]).flatMap((w, i) =>
      (w.onHit ?? []).flatMap(e => e.kind === 'damage' && e.amount.kind === 'deem'
        ? [`#${i + 1} ${e.amount.expression} ${e.damageType}`] : []));
    const theirs = m.attacks.flatMap(a => Array.from({ length: a.count }, () => a.extra))
      .flatMap((x, i) => x ? [`#${i + 1} ${x.dice} ${this.energy(x.type)}`] : []);
    return this.cell(ours.join(', '), theirs.join(', '));
  }
  // Its defences as one line each side: reduction n/what passes, resistance kind n, immunity kind, regeneration n.
  private static defences(f: Fighter, m: SrdMonster, own: string[] = []): Cell {
    const ours = KindDefenses.of(f), resistances = Effects.modifiers(f).resistances ?? {};
    const damage = BookOpposition.rules.damageTypes;
    const theirs = [...m.reduction.map(r => `reduction ${r.amount}/${r.unless.map(u => u.replace(' ', '_')).sort()
      .join(r.all ? '+' : ' or ') || '-'}`), ...Object.entries(m.resistance).map(([k, n]) => `resistance ${this.energy(k)} ${n}`),
      ...m.immunity.map(k => this.energy(k)).filter(k => damage.includes(k)).map(k => `immunity ${k}`),
      ...m.specialQualities.filter(q => /^vulnerability to /i.test(q)).map(q => q.toLowerCase()),
      ...m.fastHealing ? [`fast healing ${m.fastHealing}`] : [],
      ...m.regeneration ? [`regeneration ${m.regeneration}`] : [], ...m.sr ? [`SR ${m.sr}`] : []].sort();
    const said = ours.flatMap(d => d.kind === 'reduction'
      ? [`reduction ${d.amount}/${[...d.unless ?? []].sort().join(d.all ? '+' : ' or ') || '-'}`]
      : d.kind === 'resistance' ? d.to.map(t => d.mode === 'flat' ? `resistance ${String(t)} ${d.amount}` : `fraction ${String(t)} ${d.amount}`)
        : d.kind === 'immunity' ? d.to.map(t => `immunity ${String(t)}`)
          : d.kind === 'fastHealing' ? [`fast healing ${d.amount}`]
          : d.kind === 'spellResistance' ? [`SR ${d.amount}`] : [`regeneration ${d.amount}`])
      .filter(x => !/resistance electric /.test(x) || !theirs.includes(x.replace('electric', 'lightning'))).sort();
    for (const [type, amount] of Object.entries(resistances)) {
      if (amount === -0.5) { said.push('vulnerability to ' + type); }
    }
    const all = [...new Set(said)].sort(), cell = this.cell(all.filter(x => !own.includes(x)).join(', '), theirs.join(', '));
    return !all.some(x => own.includes(x)) ? cell
      : { ...cell, ours: all.join(', '), verdict: cell.verdict === 'differs' ? 'differs' : 'converted' };
  }
  // Its special attacks: each the SRD gives it carried by the conversion (the concordance says how), and no ability of
  // Orsino's beside them.
  private static specials(f: Fighter, entry: Entry, m: SrdMonster): Cell {
    const weapons = f.equipment.routine ?? [f.equipment.weapon];
    const effects = weapons.flatMap(w => w.onHit ?? []);
    const rends = weapons.flatMap(w => w.rend ? [w.rend] : []);
    const carried = Object.entries(entry.carries ?? {}).filter(([, id]) => id.startsWith('rider:')
      ? effects.some(e => e.kind === 'apply' && e.status === id.slice(6)) : f.abilities.includes(id)).map(([k]) => k);
    if (rends.length >= 2 && rends.every(d => d === rends[0])) { carried.push('rend ' + rends[0]); }
    const theirs = m.specialAttacks.map(s => s.toLowerCase());
    const own = f.abilities.filter(a => !Object.values(entry.carries ?? {}).includes(a) && !this.common.includes(a));
    const ours = [...carried.map(s => s.toLowerCase()), ...own.map(a => `orsino:${a}`)].sort().join(', ');
    if (!carried.length && own.length) { return { verdict: 'orsino', ours, theirs: theirs.join(', ') }; }
    return this.cell(ours, [...theirs].sort().join(', '));
  }
  // Westernesse's save of each name: d20 + the score's modifier + the level + its bonuses, read as the SRD's bonus.
  private static saves(f: Fighter, m: SrdMonster): Cell {
    const scores = Effects.scores(f as never) as Record<string, number>, kinds = ['fortitude', 'reflex', 'will'];
    const ours = kinds.map(k => Fighting.statMod(scores[BookOpposition.rules.saveKinds[k]!]!) + f.level
      + Effects.saveModifier(f, k));
    return this.cell(ours.map(n => (n >= 0 ? `+${n}` : String(n))).join('/'),
      kinds.map(k => m.saves[k]!).map(n => (n >= 0 ? `+${n}` : String(n))).join('/'));
  }
}
