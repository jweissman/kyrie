import { CombatPresenter } from './combat-presenter';
import type { Telling } from './combat-telling';

// An exchange as told, and what made it a plain blow, where it was one: the blows of one act at one fighter and
// nothing else besides that fighter's falling (who was struck at, the harm of each blow that landed, how many missed).
export interface Volleyed {
  telling: Telling; plain?: { target: string; hits: number[]; misses: number; fell?: string };
}

// The other side's blows in a round told as one line, not a sentence a blow (the combat builder's pacing, 29 November:
// "The zombies claw at Naivara: two miss, one hits for 3."): a run of the foes' plain blows, one after another in a
// round, all at one of the company, said "The spirits set on Mildred: one misses, one hits, for 3." and what fell
// after it. Each blow's own sentence, with its dice, is kept in the line's detail, for whoever looks closer. A blow
// that did anything else (laid a condition, was stepped into, was spoken over) is told as it is, and ends the run;
// the company's own blows are each told, as the player chose them.
export class FoeVolley {
  // foe: whether the one acting is of the other side; named: what each is called in the fight.
  static batched(told: readonly Volleyed[], foe: (id: string) => boolean, named: (id: string) => string): Telling[] {
    const out: Telling[] = [];
    for (let i = 0; i < told.length;) {
      const run = FoeVolley.run(told, i, foe);
      out.push(run.length > 1 ? FoeVolley.one(run, named) : told[i]!.telling);
      i += Math.max(1, run.length);
    }
    return out;
  }
  // The run of the foes' plain blows from i: in one round, at one fighter, ending where that fighter falls.
  private static run(told: readonly Volleyed[], i: number, foe: (id: string) => boolean): Volleyed[] {
    const first = told[i]!, run: Volleyed[] = [];
    for (let j = i; j < told.length; j++) {
      const t = told[j]!;
      if (!t.plain || !t.telling.actor || !foe(t.telling.actor) || t.telling.round !== first.telling.round
        || t.plain.target !== first.plain?.target) { break; }
      run.push(t);
      if (t.plain.fell) { break; }
    }
    return run;
  }
  private static one(run: Volleyed[], named: (id: string) => string): Telling {
    const first = run[0]!.telling, target = named(run[0]!.plain!.target);
    const hits = run.flatMap(r => r.plain!.hits), misses = run.reduce((n, r) => n + r.plain!.misses, 0);
    const cause = CombatPresenter.volley([...new Set(run.map(r => r.telling.actor!))].map(named), target,
      { hits, misses });
    const effect = run.at(-1)!.plain!.fell ? `${target.charAt(0).toUpperCase()}${target.slice(1)} falls.` : '';
    const struck = new Map<string, { id: string; amount: number; hp: number }>();
    for (const s of run.flatMap(r => r.telling.struck ?? [])) {
      struck.set(s.id, { id: s.id, amount: (struck.get(s.id)?.amount ?? 0) + s.amount, hp: s.hp });
    }
    return { text: [cause, effect].filter(Boolean).join(' '), cause, ...effect ? { effect } : {},
      detail: run.map(r => [r.telling.cause ?? r.telling.text, r.telling.detail].filter(Boolean).join(' ')).join(' '),
      round: first.round, actor: first.actor!, ...struck.size ? { struck: [...struck.values()] } : {} };
  }
}
