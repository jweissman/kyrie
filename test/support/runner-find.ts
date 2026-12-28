import type { Offered, Runner, Said } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';
import { LeavesWalked } from './leaves-walked';
import { TalkWay } from './talk-way';

// An act found by its words as a player finds it: among what is offered, else under the talk of one of the people here
// (turned to, taking no time, or talked to by their own row: the runner holds what is said to someone under their
// talk, CL-07), or under an opener (TB-12), or among the journeys or the pack's acts folded behind their lens (CL-33,
// CL-67).
export class RunnerFind {
  // A snare across a way, looked at closely: whichever the world has drawn there (a rune, a glyph, a wire, a flag, a
  // carved wall, something that hums), never a chest or a book.
  static readonly snare = '^Look closely at the (.+ )?(rune|glyph|wire|flag|wall|thing|object|plate)\\b';
  // What someone of the company fights in or with is never sold by a walk: its sale is asked about first (OR-2660:
  // Thea's battleaxe and scale mail had gone to the store for rope, and she fought the newcomers with her fists).
  static unsold(o?: { label: string; marks?: string[] }): void {
    if (o?.marks?.includes('grave') && /^Sell /.test(o.label)) { throw new Error(`${o.label}: someone would go without it`); }
  }
  static async find(r: Runner, s: Said, label: RegExp): Promise<{ said: Said; o?: Offered }> {
    const all = (x: Said) => RunnerOffer.flat([...x.offer.primary, ...x.offer.rest]);
    const here = all(s).find(x => label.test(x.label));
    if (here) { return { said: s, o: here }; }
    // As the turn stands now (a talk already turned to since s was said): in it, on another page, under its Trade, or
    // at the place once the talk is put by (TalkWay: focus:place, no time).
    const now = await TalkWay.find(r, r.said(), x => label.test(x.label));
    if (now.o) { return { said: now.said, o: now.o }; }
    if (now.said !== s && !TalkWay.talking(now.said)) { s = now.said; }
    // Each person here talked to (talk_to), else turned to (talk:<person>, no time): a talk is their row
    // (<person>#talk, led for something within it or not) or one that talks to them.
    const talks = all(s).filter(x => RunnerFind.whom(x));
    for (const talk of talks) {
      const turned = await RunnerFind.turn(r, RunnerFind.whom(talk)!);
      if ('error' in turned) { continue; }
      const o = RunnerFind.paged(all, turned, label);
      if (o) { return { said: turned, o }; }
      // On another page of their talk (focus:page, the engine's question: OR-1451).
      for (let pages = 0, at: Said | { error: string } = turned; pages < 8 && !('error' in at); pages++) {
        const next = all(at).find(x => x.does?.startsWith('focus:page:'));
        if (!next) { break; }
        at = await r.ask(JSON.stringify({ act: next.does }));
        const found = 'error' in at ? undefined : RunnerFind.paged(all, at, label);
        if (found && !('error' in at)) { return { said: at, o: found }; }
      }
      // Or under their Trade (the engine's question, OR-1451: what is had of them for coin), wherever it stands: a page
      // down where nothing worth trading leads it (TradeUse).
      const trading = await r.ask(JSON.stringify({ act: 'focus:trade:on' }));
      // A long counter a page at a time (TradeQuestion, OR-2551).
      const sold = trading && !('error' in trading) ? await TalkWay.paged(r, trading, x => label.test(x.label))
        : undefined;
      if (sold) { return sold; }
    }
    // A journey folded out of the rest, through the journeys' lens (CL-33), or what is done with a thing carried,
    // through the pack (CL-67), as the turn still stands.
    for (const lens of ['journeys', 'pack']) {
      const lensed = await r.ask(JSON.stringify({ lens })), far = 'error' in lensed ? undefined : all(lensed)
        .find(x => label.test(x.label));
      if (far) { return { said: s, o: far }; }
    }
    return { said: s };
  }
  private static paged(all: (x: Said) => Offered[], s: Said, label: RegExp): Offered | undefined {
    return all(s).find(x => label.test(x.label));
  }
  private static async turn(r: Runner, whom: string): Promise<Said | { error: string }> {
    const talked = await r.ask(JSON.stringify({ act: `talk_to(${whom})` }));
    return 'error' in talked ? r.ask(JSON.stringify({ act: `talk:${whom}` })) : talked;
  }
  static whom(o: Offered): string | undefined {
    return /^(.+)#talk$/.exec(o.id)?.[1] ?? /^talk_to\((.+)\)$/.exec(RunnerOffer.act(o))?.[1];
  }
  static async act(r: Runner, s: Said, label: RegExp): Promise<Said> {
    // (A leave first: looked for among the people here, it would talk to each of them.)
    const offered = TalkWay.rows(r.said()).some(x => label.test(x.label));
    const left = offered ? undefined : await LeavesWalked.of(r, label.source);
    if (left) { return left; }
    const { o } = await RunnerFind.find(r, s, label);
    if (!o) { throw new Error(`no ${label} among ${[...s.offer.primary, ...s.offer.rest].map(x => x.label).join(' | ')}`); }
    const done = await r.ask(JSON.stringify({ act: o.id }));
    if ('error' in done) { throw new Error(done.error); }
    return RunnerFind.heard(r, done);
  }
  // A speaker heard out, as a player who asks them to go on (SpeechOwed, OR-2103: a turn is three sentences): each
  // turn after the first said after it, in the lines of the act that began it; the offer as it stands after the last.
  static async heard(r: Runner, s: Said): Promise<Said> {
    let now = s;
    const lines = [...s.scene.lines], prose = [...s.scene.prose];
    for (let i = 0; i < 12; i++) {
      const on = [...now.offer.primary, ...now.offer.rest].find(x => x.does === 'focus:on' || x.id === 'focus:on');
      if (!on) { break; }
      const next = await r.ask(JSON.stringify({ act: on.id }));
      if ('error' in next) { throw new Error(next.error); }
      lines.push(...next.scene.lines); prose.push(...next.scene.prose);
      now = next;
    }
    return now === s ? s : { ...now, scene: { lines, prose } };
  }
}
