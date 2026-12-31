import '../../src/boot/preload';
import { Battle } from '../../src/battle';
import { Callings } from '../../src/ports/callings';
import { Canon } from '../../src/canon/canon';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import type { Creature } from '../../src/creature';

// Who beats whom, one against one, and the loops in it (the owner, 28 December: "do we have a loop like cleric beats
// thief beats fighter beats cleric? ... can we have longer, ideally 5-node graphs of rps-like loops",
// asks/2026-12-22-sheet-encyclopedia-loops.md). Every pair of contenders fights the same seeds, each side of the field
// half the time, both by the game's own tactics; a draw is half a win. A loop is contenders each of whom beats the next
// more often than not, the last the first; its strength is its weakest link.
//   bun scripts/balance/duels.ts [--of=callings] [--as=warrior] [--only=a,b] [--level=3] [--fights=24]
//     [--least=0.55]
export interface Contender { id: string; asked: Parameters<Content['createCreature']>[2] }
export interface Loop { who: string[]; links: number[] }
export type Won = Map<string, Map<string, number>>;
export class Duels {
  static readonly turns = 60;
  static callings(level: number): Contender[] {
    return Object.entries(Callings.table()).filter(([, c]) => c.playable)
      .map(([classId]) => ({ id: classId, asked: { raceId: 'human', classId, level } }));
  }
  private static items(category: string) {
    return Object.entries(Canon.items).filter(([, i]) => i.category === category);
  }
  // What may be set against itself, one difference at a time: the callings; their paths (a mage's school, a cleric's
  // domain); and, borne by one calling (as), the weapons, the armours, the two together (arms), the peoples and the
  // things worn or carried.
  static contenders(of: string, level: number, as: string): Contender[] {
    const base = { raceId: 'human', classId: as, level };
    switch (of) {
      case 'callings': return this.callings(level);
      case 'paths': return this.callings(level).flatMap(c => {
        const paths = Callings.table()[c.id]!.specializations ?? [];
        return paths.length ? paths.map(id => ({ id, asked: { ...c.asked, traits: [id] } })) : [c];
      });
      case 'weapons': return this.items('weapon').map(([weapon]) => ({ id: weapon, asked: { ...base, weapon } }));
      case 'armours': return this.items('armor').map(([armor]) => ({ id: armor, asked: { ...base, armor } }));
      // A weapon of each kind of wound, in each kind of armour that turns one (Condition.turnedBy).
      case 'arms': return ['heavy_mace', 'rapier', 'longsword'].flatMap(weapon => ['chainmail', 'studded', 'cloth']
        .map(armor => ({ id: `${weapon} in ${armor}`, asked: { ...base, weapon, armor } })));
      case 'peoples': return Object.entries(Canon.ancestries).filter(([, a]) => a.classes.includes(as))
        .map(([raceId]) => ({ id: raceId, asked: { ...base, raceId } }));
      case 'things': return this.items('equipment').map(([id]) => ({ id, asked: { ...base, gear: [id] } }));
      default: throw new Error(`No contenders called ${of}: callings, paths, weapons, armours, arms, peoples or things`);
    }
  }
  // One fight: 1 where the first wins, 0 where the second does, a half where neither has by the turns' end.
  static fought(a: Contender, b: Contender, seed: string, swapped: boolean): number {
    const content = new Content(`duel:${seed}`);
    const [one, two] = [a, b].map((c, i) => content.createCreature(ItemCatalog.canon, `side${i}`, c.asked)) as
      [Creature, Creature];
    const store = new CreatureStore(ItemCatalog.canon, [one, two]), sides = swapped ? [two, one] : [one, two];
    const battle = Battle.encounter(store, sides.map((c, i) => ({ creatureId: c.id,
      team: i ? 'goblins' as const : 'fighters' as const })), { seed, maxTurns: this.turns, rehearsed: true });
    while (battle.legalCommands().length) { battle.step(battle.chosen()); }
    const won = battle.view.outcome;
    return won === 'fighters' ? Number(!swapped) : won === 'goblins' ? Number(swapped) : 0.5;
  }
  // Each contender's share of its fights with each other.
  static table(all: Contender[], fights: number): Won {
    const won = new Map(all.map(c => [c.id, new Map<string, number>()]));
    all.forEach((a, i) => all.slice(i + 1).forEach(b => {
      let n = 0;
      for (let k = 0; k < fights; k++) { n += this.fought(a, b, String(k >> 1), k % 2 === 1); }
      won.get(a.id)!.set(b.id, n / fights);
      won.get(b.id)!.set(a.id, 1 - n / fights);
    }));
    return won;
  }
  // The loops of a length, each told from its first name in order, the strongest first.
  static loops(won: Won, length: number, least: number): Loop[] {
    return [...won.keys()].flatMap(id => this.on(won, { who: [id], links: [] }, length, least))
      .sort((a, b) => Math.min(...b.links) - Math.min(...a.links));
  }
  private static on(won: Won, { who, links }: Loop, length: number, least: number): Loop[] {
    const last = won.get(who.at(-1)!)!, back = last.get(who[0]!);
    if (who.length === length) { return back! >= least ? [{ who, links: [...links, back!] }] : []; }
    return [...last].filter(([next, share]) => share >= least && next > who[0]! && !who.includes(next))
      .flatMap(([next, share]) => this.on(won, { who: [...who, next], links: [...links, share] }, length, least));
  }
  private static pct(n: number): string { return String(Math.round(n * 100)).padStart(3); }
  static mean(won: Won, id: string): number {
    const shares = [...won.get(id)!.values()];
    return shares.reduce((n, x) => n + x, 0) / shares.length;
  }
  static report(all: Contender[], fights: number, least: number): string {
    const won = this.table(all, fights), order = [...won.keys()].sort((a, b) => this.mean(won, b) - this.mean(won, a));
    const wide = Math.max(...order.map(x => x.length));
    const rows = order.map(a => `${a.padEnd(wide)} ${this.pct(this.mean(won, a))} | ${order.map(b => a === b ? '  ·'
      : this.pct(won.get(a)!.get(b)!)).join(' ')}`);
    const loops = [3, 4, 5].flatMap(n => {
      const found = this.loops(won, n, least);
      return [`loops of ${n}: ${found.length}`, ...found.slice(0, 6).map(l => `  ${l.who.map((w, i) =>
        `${w} (${Math.round(l.links[i]! * 100)})`).join(' > ')} > ${l.who[0]}`)];
    });
    return [`${fights} fights a pair, a share of 100 won; the first figure its mean`, ...rows, ...loops].join('\n');
  }
}

if (import.meta.main) {
  const said = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
  const all = Duels.contenders(said.of ?? 'callings', Number(said.level ?? 3), said.as ?? 'warrior')
    .filter(c => !said.only || said.only.split(',').includes(c.id));
  console.log(Duels.report(all, Number(said.fights ?? 24), Number(said.least ?? 0.55)));
}
