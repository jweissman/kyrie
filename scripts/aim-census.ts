#!/usr/bin/env bun
// The aim's frontiers counted (OR-10378): every turn of a life followed by the page's leads alone (HonestPlayer) whose
// followed aim is not led on from where the company stands, with the aim, the place, what the lead read (AimLead) and
// what the page said, and the company's state then (dark, weary); grouped by what was said, the generic line first.
//   bun scripts/aim-census.ts [--lives 0,1,2 (of GoldRounds.sample)] [--seeds iscoed,talirawe] [--moves 80] [--turns]
import '../src/boot/preload';
import { GoldRounds, type Life } from '../test/support/gold-rounds';
import { HonestPlayer } from '../test/support/honest-player';
import { AimLeading } from '../src/presentation/aim-lead';
import { Undertakings } from '../src/presentation/undertakings';
import { AimAside } from '../src/presentation/aim-aside';

interface Turn { move: number; at: string; aim: string; lead: string; said: string; state: string; next: string }

export class AimCensus {
  static async life(life: Life, moves: number): Promise<{ turns: Turn[]; walked: number; end: string }> {
    const { host } = await GoldRounds.begun(life), s = host.played!, c = s.campaign, h = new HonestPlayer(s);
    const turns: Turn[] = [];
    let move = 0, end = 'walked';
    for (; move < moves && c.running; move++) {
      const { glance, screen } = h.glanced, k = glance.continuance, def = Undertakings.followed(c);
      if (def && k?.kind === 'frontier') {
        const lead = AimLeading.at(c, screen), night = screen.expedition.daylight === 'night';
        const state = [...night ? ['dark'] : [], ...screen.expedition.weary ? ['weary'] : []];
        turns.push({ move, at: screen.place.id, aim: def.id, lead: `${lead?.source} ${lead?.next.join(',')}`,
          said: k.said, state: state.join('+'), next: glance.acts[0]?.label ?? '(nothing)' });
      }
      try { if (!await h.step()) { end = `stopped at ${screen.place.id}`; break; } }
      catch (e) { end = (e as Error).message.slice(0, 600); break; }
    }
    return { turns, walked: move, end };
  }
  static option(argv: string[], name: string): string | undefined {
    const at = argv.indexOf(name);
    return at < 0 ? undefined : argv[at + 1];
  }
  static async main(argv: string[]): Promise<void> {
    const moves = Number(this.option(argv, '--moves') ?? 80), seeds = this.option(argv, '--seeds');
    const lives: Life[] = [...(this.option(argv, '--lives') ?? '').split(',').filter(Boolean)
      .flatMap(n => GoldRounds.sample[Number(n)] ?? []),
      ...(seeds ?? '').split(',').filter(Boolean).map(seed => ({ seed, standing: 'hero', calling: 'warrior' }))];
    const all: Turn[] = [];
    let walked = 0;
    for (const life of lives) {
      const r = await this.life(life, moves);
      all.push(...r.turns); walked += r.walked;
      console.log(`${JSON.stringify(life)}: ${r.walked} moves, ${r.turns.length} at a frontier; ${r.end}`);
      if (argv.includes('--turns')) {
        for (const t of r.turns) { console.log(`  ${t.move} @${t.at} [${t.state}] ${t.aim} <${t.lead}> ${t.said} -> ${t.next}`); }
      }
    }
    const generic = all.filter(t => t.said === AimAside.unfound).length, by = new Map<string, number>();
    for (const t of all) { by.set(`${t.aim}: ${t.said}`, (by.get(`${t.aim}: ${t.said}`) ?? 0) + 1); }
    console.log(`${walked} turns, ${all.length} at a frontier, ${generic} saying the generic line`);
    for (const [k, n] of [...by].toSorted((a, b) => b[1] - a[1])) { console.log(`${n}\t${k}`); }
  }
}

if (import.meta.main) { await AimCensus.main(process.argv.slice(2)); process.exit(0); }
