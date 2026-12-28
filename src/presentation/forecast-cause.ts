import type { Creature } from '../creature';
import { LevelDrain } from '../rules/level-drain';
import { Conditions } from '../ports/conditions';

// What a band's forecast stands on, in the world's terms (OR-10211, the owner's family 2 of 26 December): the light
// the company would fight by, who of it stands, how hurt and under what (lit by a torch, poisoned), how seasoned and
// how armed, and who of the band stands. The parts of its key (ForecastKey) a player can see change.
// down: those of the company down, who stand in no fight.
export interface ForecastFacts { dark: boolean; ours: [string, number, string[]][]; foes: [string, number][];
  level: number; kit: string; terms: string; down: string[] }
// Who is meant by an id, as the cause says them: you (the one who plays), or by name.
export type Named = (id: string) => { name: string; you: boolean };
// A clause of a cause, and which way what it tells moves a fight for the company: better, worse, or either.
type Way = 1 | 0 | -1; type Clause = readonly [string, Way];
// A forecast as last reckoned for one band and one question (the company attacking it, or it falling on the company):
// its danger, the facts it stood on, and why it changed there; and the reading its danger last changed from.
export interface Memo { danger: string; facts: string; was: ForecastFacts; cause?: string;
  from?: { danger: string; was: ForecastFacts };
  // The names of whoever has stood in it for the company, one of whom may have left since.
  called?: Record<string, string> }

// Why a forecast changed, said where the estimate is made, from the change in what it stands on (never from its
// words). The impatient presser's second run (impatient-presser-v3-2): the goblins went from "a hard fight" to
// "beyond you" (Tam hurt, Wenna down) to "should be won" (Laucian hired, all mended), and a blasting charge from "you
// could fall" to "easily won" one press later (a candle lit), each with no word why. Now a changed forecast says what
// changed: "Now that you go by candlelight, it is no match for you."
// Kept with the game's forecasts (DangerSense's scope), by band and question: what was last reckoned of it.
export class ForecastCause {
  static facts(ours: readonly Creature[], foes: readonly Creature[], at: { dark?: unknown; terms?: object },
    down: string[] = []): ForecastFacts {
    const kit = JSON.stringify(ours.map(c => (c.state.inventory ?? []).filter(i => i.equipped).map(i => i.definition)
      .sort()));
    return { dark: !!at.dark, ours: ours.map(c => [c.id, c.state.hp, c.state.conditions.map(s => s.id).sort()]),
      foes: foes.map(c => [c.id, c.state.hp]), level: ours.reduce((n, c) => n + LevelDrain.level(c), 0), kit,
      terms: JSON.stringify(at.terms ?? {}), down };
  }
  // A reckoning of a band (DangerSense: by band and question) with the cause of its change told, where it changed:
  // the company whole (party: the one who plays first, those down among it).
  static on<R extends { danger: string; text: string }>(memos: Map<string, Memo>, band: string,
    set: { ours: readonly Creature[]; foes: readonly Creature[]; place: { dark?: unknown; terms?: object } },
    told: { reckoning: R; party: readonly Creature[] }): R & { cause?: string } {
    const { reckoning, party } = told, you = party[0]?.id;
    const down = party.filter(c => !set.ours.some(o => o.id === c.id)).map(c => c.id);
    const facts = this.facts(set.ours, set.foes, set.place, down);
    const called = { ...memos.get(band)?.called,
      ...Object.fromEntries([...party, ...set.ours].map(c => [c.id, c.name])) };
    const cause = this.of(memos, band, { danger: reckoning.danger, facts },
      id => ({ name: called[id] ?? id, you: id === you }));
    memos.get(band)!.called = called;
    return cause ? { ...reckoning, cause, text: this.told(reckoning.text, cause) } : reckoning;
  }
  // The cause to tell with this reckoning, where its danger differs from the one reckoned before it, told again while
  // the danger stands and what changed it does: none where nothing changed it, or where it was never reckoned before.
  // It is not known here which reading a page showed: the gold's look ahead reckons a band rooms off, and had the
  // change to itself, so that the page the company came to it on gave the new forecast with no word why (the goblins'
  // stope, once mended: a mage on talirawe; OR-11681).
  static of(memos: Map<string, Memo>, band: string, now: { danger: string; facts: ForecastFacts }, names: Named):
    string | undefined {
    const memo = memos.get(band), facts = JSON.stringify(now.facts);
    if (memo?.facts === facts && memo.danger === now.danger) { return memo.cause; }
    const turned = !!memo && memo.danger !== now.danger;
    const from = turned ? { danger: memo.danger, was: memo.was } : memo?.from;
    const cause = from && (this.said(from.was, now.facts, names, this.way(from.danger, now.danger))
      ?? (turned ? this.otherwise : undefined));
    memos.set(band, { danger: now.danger, facts, was: now.facts, ...cause ? { cause } : {}, ...from ? { from } : {} });
    return cause;
  }
  // Said where nothing the player can see changed, but the forecast did (what a fighter has made ready, the band's
  // own kit): still a cause, never silence.
  static readonly otherwise = 'things stand otherwise';
  // What changed from before to now, as at most two clauses ("you are hurt and Wenna Hale is down"): of a fight that
  // came to look better or worse (toward), nothing that would have made it look the other way ("Now that Wenna Hale is
  // hurt, they are no match for you").
  static said(before: ForecastFacts, now: ForecastFacts, names: Named, toward: Way = 0): string | undefined {
    const all: Clause[] = [...before.dark === now.dark ? []
      : [now.dark ? ['you are in the dark', -1] as const : ['you have a light', 1] as const],
      ...this.company(before, now, names), ...this.under(before, now, names),
      ...now.level > before.level ? [['you are more seasoned', 1] as const] : [],
      // (Of the same company: one who left had taken their arms with them, and "you" were said to be armed otherwise.)
      ...now.kit === before.kit || this.who(now) !== this.who(before) ? []
        : [['you are armed otherwise', 0] as const], ...this.band(before, now),
      ...now.terms === before.terms ? [] : [['the terms of it are other', 0] as const]];
    const why = all.filter(([, way]) => way === 0 || toward === 0 || way === toward).map(([text]) => text);
    return why.length ? [...new Set(why)].slice(0, 2).join(' and ') : undefined;
  }
  private static who({ ours }: ForecastFacts): string { return ours.map(([id]) => id).join(); }
  // Which way a danger went: 1 to a better fight for the company, -1 to a worse.
  private static way(from: string, to: string): Way {
    return Math.sign(this.order.indexOf(from) - this.order.indexOf(to)) as Way;
  }
  static readonly order: readonly string[] = ['slight', 'fair', 'hard', 'grave', 'deadly'];
  // The text a reckoning says with its cause: "Now that you have a light, it is no match for you." (A failed word's row
  // says its own words before it: ChoiceFight.)
  static told(text: string, cause: string): string {
    const [first, ...rest] = text.split(' ');
    const lower = /^(You|It|They|By|There|What|A)$/.test(first ?? '') ? first!.toLowerCase() : first;
    return `Now that ${cause}, ${[lower, ...rest].join(' ')}`;
  }
  // Who of the company joined, fell, came back up, left, was hurt or mended.
  private static company(before: ForecastFacts, now: ForecastFacts, names: Named): Clause[] {
    const was = new Map(before.ours.map(([id, hp]) => [id, hp])), is = new Set(now.ours.map(([id]) => id));
    const out: [string, string, string, Way][] = [];
    for (const [id] of now.ours) {
      if (!was.has(id)) { out.push(before.down.includes(id) ? [id, 'are up again', 'is up again', 1] : [id, 'are here', 'is beside you', 1]); }
    }
    for (const [id] of before.ours) {
      if (!is.has(id)) { out.push(now.down.includes(id) ? [id, 'are down', 'is down', -1] : [id, 'are alone', 'is gone', -1]); }
    }
    for (const [id, hp] of now.ours) {
      const then = was.get(id);
      if (then !== undefined && hp !== then) {
        out.push(hp < then ? [id, 'are hurt', 'is hurt', -1] : [id, 'are mended', 'is mended', 1]);
      }
    }
    return out.map(([id, you, they, way]) => {
      const n = names(id); return [n.you ? `you ${you}` : `${n.name} ${they}`, way] as const;
    });
  }
  // What the company is under that it was not (a light carried, a poison), by its name, or is no longer.
  private static under(before: ForecastFacts, now: ForecastFacts, names: Named): Clause[] {
    const was = new Map(before.ours.map(([id, , c]) => [id, new Set(c)])), out: Clause[] = [];
    for (const [id, , conditions] of now.ours) {
      const then = was.get(id);
      if (!then) { continue; }
      const n = names(id), who = n.you ? 'you' : n.name, be = `${who} ${n.you ? 'are' : 'is'}`;
      const lit = conditions.find(c => !then.has(c) && /lit$/.test(c));
      if (lit) { out.push([`${who} ${n.you ? 'go' : 'goes'} by ${lit.replace(/lit$/, '')}light`, 1]); continue; }
      const come = conditions.find(c => !then.has(c)), gone = [...then].find(c => !conditions.includes(c));
      if (come) { out.push([`${be} ${this.state(come)}`, this.tones[Conditions.tone(come)]]); } else if (gone) {
        out.push([`${be} no longer ${this.state(gone)}`, -this.tones[Conditions.tone(gone)] as Way]);
      }
    }
    return out;
  }
  private static readonly tones = { help: 1, hurt: -1, neutral: 0 } as const;
  // A condition as one is in it: "poisoned", but "under Owl's Wisdom" where its name is a spell's, not a state's.
  private static state(id: string): string {
    const name = Conditions.name(id);
    return Conditions.spell(id) ? `under ${name}` : name.toLowerCase();
  }
  // Who of the band stands, and how hurt.
  private static band(before: ForecastFacts, now: ForecastFacts): Clause[] {
    const was = new Map(before.foes);
    if (now.foes.length < before.foes.length) { return [['fewer of them stand', 1]]; }
    if (now.foes.length > before.foes.length) { return [['more of them have come', -1]]; }
    return now.foes.some(([id, hp]) => hp < (was.get(id) ?? hp)) ? [['they are hurt', 1]] : [];
  }
}
