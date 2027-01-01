import type { Offered, Runner, Said } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';

// A row found as a player of the page finds it, a talk open (OR-1451: what is offered in a talk is the talk's question,
// what is said to them, as on the page): on another page of the talk, under its Trade, else at the place once the
// talk is put by (focus:place, which takes no time and changes nothing of the world, so a walk kept comes where it
// came). Undefined where none of these has it. stay: within the talk alone (its pages and its Trade), the talk kept.
export class TalkWay {
  static rows(s: Said): Offered[] {
    return RunnerOffer.flat([...s.offer?.primary ?? [], ...s.offer?.rest ?? [],
      ...Object.values(s.offer?.lenses ?? {}).flat()] as Offered[]);
  }
  static talking(s: Said): boolean {
    return TalkWay.rows(s).some(o => /^(take_leave\(|focus:place$|focus:trade:)/.test(o.does ?? ''));
  }
  // A row that leaves the talk: the turn to the place's own rows, or the leave of somebody who waits on an answer.
  static leaves(o: Offered): boolean { return /^(take_leave\(|focus:place$)/.test(o.does ?? o.id); }
  // A row by its words, as a player finds it: what it is called, or, of a way out that takes an aim up as it is gone by
  // ("Set out to look for your father": To the bridge-foot; HeldWay), where it goes. What a talk's row is led for
  // ("Falkor: what is at the grain") is found in the talk as well, by the same words ("Ask Falkor about what is…").
  static called(words: RegExp): (o: { id: string; label: string; note?: string }) => boolean {
    return o => words.test(o.label) || (o.id.startsWith('exit:') && words.test(o.note ?? ''))
      || words.test(o.label.replace(/^Ask (.+?) about /, '$1: '));
  }
  // A way gone by on a walk that follows nothing and means the way and no more: the aim its row took up is let go.
  static async gone(r: Runner, s: Said, way: Offered | undefined, before: unknown): Promise<Said> {
    if (before || !way?.id.startsWith('exit:') || !r.session.campaign.following) { return s; }
    await r.ask(JSON.stringify({ follow: null }));
    return { ...r.said('look'), scene: s.scene };
  }
  static async find(r: Runner, s: Said, match: (o: Offered) => boolean,
    { depth = 0, stay = false }: { depth?: number; stay?: boolean } = {}):
    Promise<{ said: Said; o?: Offered }> {
    const here = TalkWay.rows(s).find(match);
    if (here) { return { said: s, o: here }; }
    if (!TalkWay.talking(s)) { return stay ? { said: s } : TalkWay.turned(r, s, match, depth); }
    for (let at: Said = s, n = 0; n < 8; n++) {
      const next = TalkWay.rows(at).find(o => o.does?.startsWith('focus:page:'));
      if (!next) { break; }
      const page = await r.ask(JSON.stringify({ act: next.does }));
      if ('error' in page) { break; }
      at = page;
      const found = TalkWay.rows(at).find(match);
      if (found) { return { said: at, o: found }; }
    }
    // (Trade may stand on another page of the talk: it is opened by its command wherever it stands; a long counter is
    // paged by the engine, TradeQuestion, its More… turning its pages.)
    {
      const trading = await r.ask(JSON.stringify({ act: 'focus:trade:on' }));
      const found = 'error' in trading ? undefined : await TalkWay.paged(r, trading, match);
      if (found) { return found; }
    }
    if (stay) { return { said: s }; }
    const placed = await r.ask(JSON.stringify({ act: 'focus:place' }));
    if ('error' in placed) { return { said: s }; }
    const there = TalkWay.rows(placed).find(match);
    return there || depth ? { said: placed, o: there } : TalkWay.turned(r, placed, match, depth);
  }
  // A row on a page of what is shown, or of the pages its More… turns to (a trade's, a talk's), as found.
  static async paged(r: Runner, s: Said, match: (o: Offered) => boolean):
    Promise<{ said: Said; o: Offered } | undefined> {
    // A store's counter, one side a list (TradeQuestion: buying, then selling), turned through to its last.
    for (let at: Said = s, n = 0; n < 30; n++) {
      const found = TalkWay.rows(at).find(match);
      if (found) { return { said: at, o: found }; }
      const asked = await TalkWay.whom(r, at, match);
      if (asked) { return asked; }
      const next = TalkWay.rows(at).find(o => o.does?.startsWith('focus:page:'));
      const page = next && await r.ask(JSON.stringify({ act: next.does }));
      if (!page || 'error' in page) { return undefined; }
      at = page;
    }
    return undefined;
  }
  // A ware that more than one of the company could have is one row ("A club…"), which asks whom it is for (OR-13999):
  // meant by "Buy a club", it is had for the first of them.
  private static async whom(r: Runner, s: Said, match: (o: Offered) => boolean):
    Promise<{ said: Said; o: Offered } | undefined> {
    const ware = TalkWay.rows(s).find(o => o.does?.startsWith('focus:ask:trade:')
      && match({ ...o, label: `Buy ${o.label.charAt(0).toLowerCase()}${o.label.slice(1).replace(/…$/, '')}` }));
    const asked = ware && await r.ask(JSON.stringify({ act: ware.does }));
    const o = asked && !('error' in asked) ? TalkWay.rows(asked).find(x => x.does?.startsWith('buy_')) : undefined;
    return o && asked && !('error' in asked) ? { said: asked, o } : undefined;
  }
  // Not at the place: in the talk of someone here, as the page's player turns to
  // them to find what they have (a trader's wares are within their talk).
  private static async turned(r: Runner, s: Said, match: (o: Offered) => boolean, depth: number):
    Promise<{ said: Said; o?: Offered }> {
    if (depth) { return { said: s }; }
    const people = [...new Set(TalkWay.rows(s).flatMap(o => /^(.+)#talk$/.exec(o.id)?.[1]
      ?? /^talk_to\((.+)\)$/.exec(o.does ?? '')?.[1] ?? []))];
    // By "Talk to …", greeting them where the world has a greeting (as the page's row does), else turned to.
    for (const p of people) {
      const greeted = await r.ask(JSON.stringify({ act: `talk_to(${p})` }));
      const turned = 'error' in greeted ? await r.ask(JSON.stringify({ act: `talk:${p}` })) : greeted;
      if ('error' in turned) { continue; }
      const found = await TalkWay.find(r, turned, match, { depth: depth + 1 });
      if (found.o) { return found; }
    }
    const placed = people.length ? await r.ask(JSON.stringify({ act: 'focus:place' })) : s;
    return { said: 'error' in placed ? s : placed };
  }
}
