import { Counted } from '../counted';
import { BandNames } from '../narrative/band-names';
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
    const of = hits.length + misses;
    const parts = [...misses ? [`${FoeVolley.count(misses, of)} ${misses === 1 ? 'misses' : 'miss'}`] : [],
      ...hits.length ? [FoeVolley.landed(hits, of)] : []];
    const who = FoeVolley.who(run.map(r => r.telling.actor!), named);
    const cause = `${who.said} ${who.many ? 'set' : 'sets'} on ${target}: ${parts.join(', ')}.`;
    const effect = run.at(-1)!.plain!.fell ? `${target.charAt(0).toUpperCase()}${target.slice(1)} falls.` : '';
    const struck = new Map<string, { id: string; amount: number; hp: number }>();
    for (const s of run.flatMap(r => r.telling.struck ?? [])) {
      struck.set(s.id, { id: s.id, amount: (struck.get(s.id)?.amount ?? 0) + s.amount, hp: s.hp });
    }
    return { text: [cause, effect].filter(Boolean).join(' '), cause, ...effect ? { effect } : {},
      detail: run.map(r => [r.telling.cause ?? r.telling.text, r.telling.detail].filter(Boolean).join(' ')).join(' '),
      round: first.round, actor: first.actor!, ...struck.size ? { struck: [...struck.values()] } : {} };
  }
  // "one misses", "two miss", "both miss", "all three hit".
  private static count(n: number, of: number): string {
    if (n === of && n > 1) { return n === 2 ? 'both' : `all ${Counted.words[n] ?? n}`; }
    return Counted.words[n] ?? String(n);
  }
  // "one hits, for 3"; "two hit, for 7"; "one hits, to no harm".
  private static landed(hits: number[], of: number): string {
    const sum = hits.reduce((a, b) => a + b, 0), n = hits.length;
    return `${FoeVolley.count(n, of)} ${n === 1 ? 'hits' : 'hit'}${sum ? `, for ${sum}` : ', to no harm'}`;
  }
  // Who set on them: the members of one band of one kind by the kind ("the spirits", of "the first spirit" and "the
  // second spirit"; "the agile bone hounds", of "the second of the agile bone hounds"), anyone else by name.
  private static who(actors: string[], named: (id: string) => string): { said: string; many: boolean } {
    const names = [...new Set(actors)].map(named);
    const nth = new RegExp(`^the (?:${BandNames.ordinals.join('|')}|last) (of )?`, 'i');
    const kinds = new Set(names.map(n => n.replace(nth, (_, of?: string) => of ? '' : 'the ')));
    const [kind] = kinds, banded = names.length > 1 && kinds.size === 1 && names.every(n => nth.test(n));
    const said = banded ? names.every(n => / of /i.test(n)) ? kind! : `the ${Counted.plural(kind!.replace(/^the /, ''))}`
      : names.length === 1 ? names[0]! : `${names.slice(0, -1).join(', ')} and ${names.at(-1)!}`;
    return { said: said.charAt(0).toUpperCase() + said.slice(1), many: names.length > 1 };
  }
}
