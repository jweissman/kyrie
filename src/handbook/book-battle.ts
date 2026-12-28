import { Battle } from '../battle';
import { BookOpposition } from '../canon/book-opposition';
import { CreatureFidelity, creatureFields } from './srd-creature-fidelity';
import { Content, type CreatureGenerationContext } from '../content';
import { CreatureStore } from '../creature-store';
import { ItemCatalog } from '../item-catalog';
import type { Fighter } from '../model';
import { Muster } from '../muster';
import { CombatTelling } from '../ui/combat-telling';

type Body = CreatureGenerationContext;
interface Match { level: number; opponents: Body[]; reference: string }

// A book's trial: a fight by the one engine (Battle), both sides by the game's own tactics, read and not played: a
// rehearsal is a fight the player fights, on the fight's own page (DR-482; OR-12920). It cannot reach a campaign.
// Repeated trials keep the same generated bodies and change only the battle seed, so a bad die and a change to the
// opposition can be distinguished.
export class BookBattle {
  static supports(entry: string) {
    const id = entry.slice('species:'.length);
    return BookOpposition.supports(entry) || entry.startsWith('species:') && id.includes('/')
      && !!CreatureFidelity.map[id] && BookOpposition.listed(id) && !!BookOpposition.species(id).statistics;
  }
  static variants(entry: string) {
    if (!entry.startsWith('species:')) { return []; }
    return Object.keys(CreatureFidelity.map).filter(id => ('species:' + id).startsWith(entry + '/')
      && this.supports('species:' + id)).map(id => ({ id: 'species:' + id, title: BookOpposition.species(id).name }));
  }
  private static beast(id: string): Match {
    const rule = CreatureFidelity.map[id], source = rule && CreatureFidelity.monsters[rule.srd];
    const stats = BookOpposition.species(id).statistics!;
    const cr = source?.cr, rating = cr?.split('/').map(Number);
    const ratio = rating && rating[0]! / (rating[1] ?? 1);
    const level = Math.max(1, Math.min(20, Math.ceil(ratio || stats.level || 1)));
    const hd = Number(stats.hitDice?.split('d')[0]) || stats.level || level;
    const opponents = [{ raceId: id, level: hd, name: BookOpposition.species(id).name }];
    if (!source) { return { level, opponents, reference: 'Local creature. No matching SRD challenge rating.' }; }
    return { level, opponents, reference: 'SRD ' + source.name + ', CR ' + cr + '.' };
  }
  private static comparison(entry: string, foe: Fighter) {
    const id = entry.slice('species:'.length);
    if (!entry.startsWith('species:') || !CreatureFidelity.map[id]) { return []; }
    const row = CreatureFidelity.row(id, foe);
    const names = { hitDice: 'Hit dice', hp: 'Hit points', scores: 'Printed ability scores', armour: 'Armour',
      attacks: 'Attack dice', bonus: 'Attack bonus', hit: 'Hit chance', damage: 'Damage', energy: 'Extra energy',
      defences: 'Defences', specials: 'Special attacks', saves: 'Saves' };
    return creatureFields.map(key => ({ name: names[key], ...row[key] }));
  }
  static match(entry: string) {
    if (!this.supports(entry)) { throw new Error('No trial for this entry'); }
    const [kind, id] = entry.split(':') as [string, string];
    return kind === 'species' ? this.beast(id) : BookOpposition.band(kind, id);
  }
  static open(entry: string, trial = 1, match = this.match(entry)) {
    const content = new Content('book:' + entry), catalog = ItemCatalog.canon;
    const party = new Content('book:company:' + match.level);
    const heroes = BookOpposition.heroes().map(body => party.createCreature(catalog, 'hero_' + body.classId,
      { level: match.level, prepared: true, ...body }));
    const foes = match.opponents.map((f, i) => content.createCreature(catalog, 'foe_' + i,
      { level: match.level, prepared: true, ...f }));
    const store = new CreatureStore(catalog, [...heroes, ...foes]);
    return Battle.encounter(store, Muster.opposed(heroes, foes),
      { seed: 'book:' + entry + ':' + trial, rehearsed: true, activeTime: true, maxTurns: 96 });
  }
  static run(entry: string, trial = 1) {
    const match = this.match(entry), battle = this.open(entry, trial, match);
    try {
      const comparison = this.comparison(entry, battle.state.combatants.find(f => f.team === 'goblins')!);
      while (battle.acting) { battle.step(battle.chosen()); }
      const end = battle.state, heroes = end.combatants.filter(f => f.team === 'fighters' && !f.summoner);
      const down = heroes.filter(f => f.hp <= 0).length;
      const result = end.outcome === 'fighters' ? 'Heroes won'
        : end.outcome === 'goblins' ? 'Opposition won' : 'No victor';
      const lines = CombatTelling.exchanges(battle.events, end).map(t => t.text);
      return { trial, comparison, outcome: end.outcome, result, down, level: match.level,
        reference: match.reference, lines,
        roster: end.combatants.filter(f => !f.summoner)
          .map(f => ({ name: f.name, team: f.team, hp: f.hp, max: f.maxHp })) };
    } finally { battle.close(); }
  }
}
