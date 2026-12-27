import { Checks, type Odds } from '../../rules/checks';
import type { Creature } from '../../creature';
import type { ItemCatalog } from '../../item-catalog';
import type { Entity } from 'kyr-lang';

// Who a ruling's check is made by and against, and how it stands before it is tried (DR-479): the company's best, or
// one of them by name; with another's help (the SRD's advantage) or against a hindrance (its disadvantage), the two
// cancelling; as hard as one of the four, or as someone here resists it (ten and their best at it, the SRD's passive
// check for a contest); and its odds, as the menu tells them, for the narrator to tell the player.
export interface Named { id: string; name: string }
export interface CheckTerms {
  skill: string; difficulty: string; toBeat: number; edge: number; odds: Odds; by?: Named; help?: Named;
  hindrance?: string; against?: Named & { resists: string };
}
export interface CheckAsk {
  skill?: string | undefined; difficulty?: string | undefined; by?: string | undefined; help?: string | undefined;
  hindrance?: string | undefined; against?: string | undefined; resists?: string | undefined;
}
export interface CheckTable {
  entities: readonly Entity[]; partyIds: readonly string[]; creatures: readonly Creature[]; catalog: ItemCatalog;
  actors: readonly { id: string; members: readonly string[] }[]; host: string;
}

export class RulingCheck {
  static read(ask: CheckAsk, table: CheckTable): CheckTerms | undefined {
    const { skill } = ask;
    if (!skill) {
      if (ask.by || ask.help || ask.hindrance || ask.against || ask.resists || ask.difficulty) {
        throw new Error('Who tries, helps, hinders or resists is said of a check: name its skill');
      }
      return undefined;
    }
    if (!ask.difficulty === !ask.against) { throw new Error('A check is as hard as a difficulty, or as someone resists it: one of the two'); }
    if (ask.resists && !ask.against) { throw new Error('Name who resists (against) with what they resist with'); }
    const by = ask.by === undefined ? undefined : this.member(ask.by, table, 'try');
    const help = ask.help === undefined ? undefined : this.member(ask.help, table, 'help');
    if (by && help && by.id === help.id) { throw new Error('One cannot help themselves: name another to help'); }
    const against = ask.against === undefined ? undefined : this.opponent(ask.against, ask.resists ?? skill, table);
    const toBeat = against ? 10 + against.bonus : Checks.difficulty(ask.difficulty!);
    const edge = (help ? 1 : 0) - (ask.hindrance ? 1 : 0);
    const makers = by ? [this.creature(by.id, table)] : table.creatures.filter(c => table.partyIds.includes(c.id));
    const odds = Checks.odds(table.catalog, makers, skill, { difficulty: toBeat, edge });
    return { skill, difficulty: ask.difficulty ?? 'contest', toBeat, edge, odds, ...by ? { by: by.named } : {},
      ...help ? { help: help.named } : {}, ...ask.hindrance ? { hindrance: ask.hindrance } : {},
      ...against ? { against: { ...against.named, resists: ask.resists ?? skill } } : {} };
  }
  // One of the company, by their member's id (with or without its module's prefix) or the first of their names, who
  // can act: not fallen, and of the company.
  private static member(said: string, table: CheckTable, to: string): { id: string; named: Named } {
    const lower = said.trim().toLowerCase();
    const members = table.entities.filter(e => e.type === 'member' && e.creatureId
      && table.partyIds.includes(e.creatureId));
    const found = members.find(e => e.id === said || e.id.endsWith(`__${said}`) || e.creatureId === said)
      ?? members.find(e => [e.name, this.creature(e.id, table).name].some(n => n.toLowerCase() === lower
        || this.called(n, lower)));
    if (!found) {
      throw new Error(`No one of the company is called "${said}": ${members.map(m => m.name).join(', ')}`);
    }
    const c = this.creature(found.id, table);
    if (c.state.hp <= 0) { throw new Error(`${c.name} cannot ${to}: fallen`); }
    return { id: found.id, named: { id: found.id, name: c.name } };
  }
  // Whether a name is what was said: whole, or before its comma ("Hob Teller"), or its first word ("Hob").
  private static called(name: string, said: string): boolean {
    const n = name.toLowerCase().replace(/^the\s+/, '');
    return [n, n.split(',')[0]!.trim(), n.split(/[ ,]/)[0]].includes(said);
  }
  private static creature(member: string, table: CheckTable): Creature {
    const id = table.entities.find(e => e.id === member)?.creatureId;
    return table.creatures.find(c => c.id === id)!;
  }
  // Someone here who resists: a person of the place's own module, their best able one's bonus at what they resist
  // with; somebody the world has no body for resists as no one does.
  private static opponent(said: string, resists: string, table: CheckTable) {
    const prefix = `${table.host}__`, lower = said.trim().toLowerCase().replace(/^the\s+/, '');
    const own = table.entities.filter(e => e.id.startsWith(prefix) && e.type === 'group');
    const found = own.find(e => e.id === said || e.id === prefix + said)
      ?? own.find(e => this.called(e.name, lower));
    const members = found && table.actors.find(a => a.id === found.id)?.members;
    const able = table.creatures.filter(c => members?.includes(c.id) && c.state.hp > 0);
    if (!found || !able.length) { throw new Error(`No one here called "${said}" can resist it`); }
    const bonus = able.reduce((best, c) => Math.max(best, Checks.total(table.catalog, c, resists)), -Infinity);
    return { named: { id: found.id.slice(prefix.length), name: found.name }, bonus };
  }
}
