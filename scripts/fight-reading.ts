import { readFileSync } from 'node:fs';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import type { CombatEvent } from '../src/model';

// A kept play's fights read (the danger round of 5 December): each fight's rounds, its hit rates both ways, the
// longest run of the company's misses, and the life's lowest hit points as a share of its most, through the play.
//   bun scripts/fight-reading.ts <lines.txt> <world> <as> [--opening <id>] [--earned]
export interface FightRead {
  turn: number; at: string; rounds: number; ours: [number, number]; theirs: [number, number]; streak: number;
  low: number;
}
export class FightReading {
  static async read(lines: string[], args: string[]): Promise<{ fights: FightRead[]; low: number; fell: boolean }> {
    const { journey } = await PlayTool.start(PlayTool.parse(args));
    const s = journey.session, c = s.campaign, r = new Runner(s), fights: FightRead[] = [];
    let low = 1;
    for (const line of lines) {
      const from = c.history.length;
      let said = await r.ask(line);
      while (!('error' in said) && said.moment === 'fight') { said = await r.ask(JSON.stringify({ act: 'fight:through' })); }
      for (const e of c.history.slice(from)) {
        if (!e.combat.some(x => x.type === 'initiative')) { continue; }
        const at = c.world.one('at', 'party') ?? '';
        fights.push(this.fight(e.combat, new Set(c.readout.partyIds), c.history.length, at));
        // Its lowest within the fight, from the blows' own reckoning (healed after it, a second wind, it is gone by
        // the line's end).
        const life = c.readout.creatures.find(k => k.id === c.readout.partyIds[0]);
        const within = this.within(e.combat, life?.id ?? '', life?.base.maxHp ?? 0);
        fights[fights.length - 1]!.low = Math.min(fights[fights.length - 1]!.low, within);
        low = Math.min(low, within);
      }
      const now = this.share(c.readout.creatures.find(k => k.id === c.readout.partyIds[0]));
      if (fights.length) { fights[fights.length - 1]!.low = Math.min(fights[fights.length - 1]!.low, now); }
      low = Math.min(low, now);
    }
    return { fights, low, fell: low === 0 };
  }
  // The life's own hit points, as a share of its most (none: fallen).
  static share(k?: { state: { hp: number }; base: { maxHp: number } }): number {
    return k?.base.maxHp ? Math.max(0, k.state.hp) / k.base.maxHp : 0;
  }
  // The life's lowest share of its most through a fight's blows.
  static within(combat: readonly CombatEvent[], id: string, most: number): number {
    const hps = combat.flatMap(x => x.type === 'damage' && x.target === id ? [x.hp] : []);
    return most && hps.length ? Math.max(0, Math.min(...hps)) / most : 1;
  }
  private static hits(xs: { success: boolean }[]): [number, number] {
    return [xs.filter(a => a.success).length, xs.length];
  }
  static fight(combat: CombatEvent[], party: Set<string>, turn: number, at: string): FightRead {
    const attacks = combat.filter(x => x.type === 'attack') as Extract<CombatEvent, { type: 'attack' }>[];
    const ours = attacks.filter(a => party.has(a.actor)), theirs = attacks.filter(a => !party.has(a.actor));
    let streak = 0, run = 0;
    for (const a of ours) { run = a.success ? 0 : run + 1; streak = Math.max(streak, run); }
    return { turn, at, rounds: combat.filter(x => x.type === 'initiative').length, ours: this.hits(ours),
      theirs: this.hits(theirs), streak, low: 1 };
  }
}

if (import.meta.main) {
  const [file, world, as, ...rest] = process.argv.slice(2);
  const lines = readFileSync(file!, 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'));
  const out = await FightReading.read(lines, ['--world', world!, '--as', as!, ...rest]);
  for (const f of out.fights) { console.log(JSON.stringify({ ...f, low: Math.round(f.low * 100) / 100 })); }
  console.log(JSON.stringify({ fights: out.fights.length, low: Math.round(out.low * 100) / 100, fell: out.fell }));
}
