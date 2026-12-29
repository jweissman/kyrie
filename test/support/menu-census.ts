import { AskedRows } from './asked-rows';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Frame } from '../../src/creation/protocol';
import { QuestionMenu } from '../../src/frame/question-menu';
import { DangerRows } from '../../src/frame/danger-rows';
import { PlaceQuestion } from '../../src/frame/place-question';
import { PlaceRest } from '../../src/frame/place-rest';
import { OnwardRows } from '../../src/frame/onward-rows';
import { GatheredRow } from '../../src/frame/gathered-row';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Campaign } from '../../src/campaign/campaign';
import type { Operator } from 'kyr-lang';
import { Crossing } from '../../src/campaign/crossing';
import { HexBoundary } from '../../src/hex-boundary';
import { PlayerView } from '../../src/presentation/player-view';
import { DoableJourneys } from '../../src/presentation/doable-journeys';
import { Attending } from '../../src/presentation/attending';
import { SceneModel } from '../../src/presentation/scene';
import { ChoiceList, type Choice } from '../../src/presentation/choice-list';
import type { AppState, ReaderApp } from '../../web/reader/reader-app';
import { WorldStage } from '../../web/reader/stage/world-stage';
import places from '../menu-places.json';

// The resting page counted as a player meets it (the owner's playtest of 27 November: "many pages showed several
// menus, and items looked unintegrated, drawn from several sources"): the page drawn whole from a frame, as the page
// draws it (WorldStage), and in it how many menus there are, which rows stand in each, and where each row comes from.
// A menu is an element PageFrame made one (data-menu), or any other element holding a row of acts of its own (an act
// drawn outside every menu: a second menu in all but name). A likeness on the painting (a glyph) is no row. A row's
// source: the engine's four (data-promoted), the place's question (data-question, its pages and Something else…), or
// anything else drawn as a row (the page's own block of ways, looks and waits: "opener").
export interface Counted {
  holders: string[]; menus: number; rows: number; promoted: number; sources: Record<string, number>; rail: boolean;
}
export class MenuCensus {
  // A page's own app over a frame: its state, and its menu as the page builds it.
  static app(frame: Frame, patch: Partial<AppState> = {}): ReaderApp {
    const state = { frame, view: 'here', open: [], cursor: 0, member: '', keyed: false, ...patch } as unknown as AppState;
    const page = { state, props: { query: new URLSearchParams() }, choose: (_: Choice) => undefined,
      setState(p: Partial<AppState>) { page.state = { ...page.state, ...p }; },
      get menu() { return QuestionMenu.drawn(page.state.frame, 'here', page.state.open); } };
    return page as unknown as ReaderApp;
  }
  static html(frame: Frame, patch: Partial<AppState> = {}): string {
    return renderToStaticMarkup(createElement(WorldStage.View, { app: MenuCensus.app(frame, patch) }));
  }
  // The page's menus and rows, read from its markup: each element opened is pushed with whether it is a menu, and each
  // act (a button with data-act, not a glyph) is counted in the menu it stands in, or in the element holding it.
  static count(html: string): Counted {
    const stack: { menu: boolean; id: number; promoted: boolean; question: boolean; tag: string }[] = [];
    const named = new Map<number, string>();
    const holders = new Set<number>(), sources: Record<string, number> = {};
    let n = 0, rows = 0, promoted = 0;
    const voids = /^(img|br|hr|input|meta|link|source|area|wbr|col|embed|track)$/;
    for (const m of html.matchAll(/<(\/?)([a-zA-Z0-9]+)([^>]*?)(\/?)>/g)) {
      const [, close, tag, attrs = '', self] = m;
      if (close) { stack.pop(); continue; }
      const menu = /\sdata-menu="true"/.test(attrs), inMenu = stack.findLast(s => s.menu);
      const at = { menu, id: n++, promoted: /\sdata-promoted="/.test(attrs) || !!stack.at(-1)?.promoted,
        question: /\sdata-question="/.test(attrs) || !!stack.at(-1)?.question,
        tag: `${tag}${/class="([^"]*)"/.exec(attrs)?.[1]?.replace(/^/, '.') ?? ''}` };
      named.set(at.id, at.tag);
      if (menu && !inMenu) { holders.add(at.id); }
      if (tag === 'button' && /\sdata-act="/.test(attrs) && !/\bact-glyph\b/.test(attrs)) {
        rows++;
        const source = at.promoted ? 'offer' : at.question ? 'question' : 'opener';
        if (at.promoted) { promoted++; }
        sources[source] = (sources[source] ?? 0) + 1;
        holders.add(inMenu?.id ?? stack.at(-1)?.id ?? -1);
      }
      if (!self && !voids.test(tag!)) { stack.push(at); }
    }
    return { holders: [...holders].map(h => named.get(h) ?? '?'), menus: holders.size, rows, promoted, sources,
      // Something earned on the rail: a lens or the map folded behind the diamond. The diamond, the compass and the
      // book are the character's own from the start (the owner, 27 November, late, OR-1880), no rail earned.
      rail: /<button\b/.test(/<div[^>]*class="lenses-fold"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '') };
  }
  // What the lenses gave (each act of every lens: its four, its rest, and what is within its openers) that the place's
  // one menu does not reach (OR-1491: the lenses are not earned, so nothing they gave may be out of reach): an act is
  // reached where it is a row of one of the question's pages, or within the page of a row there (someone talked to,
  // a thing looked at, a way's own acts), by the row that opens it.
  static unreached(frame: Frame): string[] {
    const first = frame.question?.place;
    if (!first) { return []; }
    const own = Array.from({ length: first.page.of }, (_, n) =>
      MenuTree.question(frame, { kind: 'place', page: n }).place?.rows ?? []).flat();
    const rows = [...AskedRows.whole(frame, own), ...AskedRows.marked(frame, own)];
    // The way back is its way's own row (WayBack), and stands for the tries at that way as the way does
    // (PlaceRest.gone).
    const back = frame.leaf.glance?.back;
    const ids = new Set(rows.flatMap(r => [r.id, r.command ?? '', ...r.id === PlaceQuestion.wayCame && back ? [back] : []]));
    const lenses = Object.values(frame.leaf.glance?.lenses ?? {});
    const acts = lenses.flatMap(l => [...l.promoted, ...l.rest, ...Object.values(l.leaves ?? {}).flat(),
      ...l.kept ?? []]);
    // A way into another hex is the map's, earned by a map found (the owner, 25 November): not the menu's to reach.
    // Nor is a journey set out on across it (travel:, DoableJourneys.beyond), which the map's own rows hold.
    // Nor what is spent here, off the pages until it is renewed (OR-8098), but a way, which is always there.
    const spent = new Set((frame.leaf.glance?.spent ?? []).filter(x => !/^(exit|travel):/.test(x)));
    // Nor a walk to a place of the town further than a step that no aim names: no place's way (OR-7989), reached by
    // the ways between, as PlaceRest.far keeps it off every client's rows.
    const far = PlaceRest.far(frame);
    return [...new Set(acts.filter(a => !DoableJourneys.beyond(frame.screen, { command: a.command, exit: a.choice })
      && !far.has(a.command ?? a.choice)
      && !spent.has(a.choice) && !(a.command && spent.has(a.command))
      && !far.has(a.choice) && !MenuCensus.reached(ids, a) && !MenuCensus.prepared(frame, a))
      .map(a => `${a.choice} (${a.label})`))];
  }
  // The spells to prepare are the caster's own page's and no row of the place's (OR-12934): reached where that page,
  // one press away by the book, has the row that opens them.
  private static prepared(frame: Frame, a: { choice: string }): boolean {
    const member = /^prepare:([^/]+)\//.exec(a.choice)?.[1];
    return !!member && ChoiceList.all(QuestionMenu.drawn(frame, 'company', [], { member }).sections)
      .some(c => c.label === 'Prepare another spell');
  }
  // How many presses each act of the place's question is from its first page, by the rows and the turns the page itself
  // draws (never the turn to the lenses' rest, PlaceAsked.lens, which it does not); by command.
  static presses(frame: Frame): Map<string, number> {
    const out = new Map<string, number>(), queue = [{ page: 0, n: 1 }], been = new Set([0]);
    for (let at = queue.shift(); at; at = queue.shift()) {
      const q = MenuTree.question(frame, { kind: 'place', page: at.page }).place;
      for (const r of [...q?.rows ?? [], ...q?.controls ?? []]) {
        if (r.command && !out.has(r.command)) { out.set(r.command, at.n); }
        for (const { row, presses } of AskedRows.behind(frame, r)) {
          if (!out.has(row.command!)) { out.set(row.command!, at.n + presses); }
        }
        const to = Number(/^focus:page:(\d+)$/.exec(r.command ?? '')?.[1] ?? 0);
        if (!been.has(to)) { been.add(to); queue.push({ page: to, n: at.n + 1 }); }
      }
    }
    return out;
  }
  // What can be done about someone here who means the company harm that the page leaves further off than it may be
  // (OR-10935: a man with a black candle whom no row fought): the blow more than two presses from the first page, or
  // any other act more than three, that being where the last of five stands with a light led first. Talking to them and
  // taking leave open nothing, each question to them being a row itself.
  static unfaced(frame: Frame): string[] {
    if (!frame.question?.place) { return []; }
    const presses = MenuCensus.presses(frame), spent = new Set(frame.leaf.glance?.spent ?? []);
    return DangerRows.here(SceneModel.build(frame.screen).subjects).flatMap(x => Attending.all(x.choices))
      .filter(c => !!c.command && !c.disabled && !Attending.talking(c) && !Attending.leaving(c) && !spent.has(c.id)
        && !spent.has(c.command) && (presses.get(c.command) ?? Infinity) > (c.does === 'attack' ? 2 : 3))
      .map(c => `${c.id} (${presses.get(c.command!) ?? 'no'} presses)`);
  }
  // The other way about (doc/design/menu-items.md rule 4: the default view has no More…, the rest a lens away): each
  // row of the place's question past its first page, the person lens's own apart (on the rail, OR-8198), that no lens
  // reaches (by its act, or what its act is done to), nor a likeness on the painting (whoever is here, talked to by
  // their face), nor the compass (a journey, the map's). None where the first page holds every row.
  static unlensed(frame: Frame): string[] {
    const first = frame.question?.place;
    if (!first) { return []; }
    const lenses = Object.values(frame.leaf.glance?.lenses ?? {});
    const ids = new Set([...lenses.flatMap(l => [...l.promoted, ...l.rest, ...Object.values(l.leaves ?? {}).flat(),
      ...l.kept ?? []]).flatMap(a => [a.choice, a.command ?? '', a.subject ?? '']),
    ...frame.screen.people.map(p => p.id)]);
    const chain = first.page.own ?? first.page.of;
    return [...new Set(Array.from({ length: Math.max(0, chain - 1) }, (_, n) =>
      MenuTree.question(frame, { kind: 'place', page: n + 1 }).place).flatMap(q => AskedRows.whole(frame, q?.rows ?? [])
      .filter(r => r.id !== q?.back?.id && !/^travel:/.test(r.command ?? '') && !ids.has(r.id)
        && !ids.has(r.command ?? '') && !ids.has(/^(.+?)[#/]/.exec(r.id)?.[1] ?? ''))
      .map(r => `${r.id} (${r.label})`)))];
  }
  // In the pitch dark no lens is drawn (Surfaces.rail), so none holds what the first page has not room for: each act of
  // the place's question there that no row of the page leads to, the person lens's own apart (OR-10904).
  static undrawn(frame: Frame): string[] {
    const first = frame.question?.place;
    if (!first || frame.leaf.glance?.rail?.lenses.length !== 0) { return []; }
    const presses = MenuCensus.presses(frame);
    return Array.from({ length: first.page.own ?? first.page.of }, (_, n) =>
      MenuTree.question(frame, { kind: 'place', page: n }).place).flatMap(q => q?.rows ?? [])
      .filter(r => !!r.command && !presses.has(r.command)).map(r => `${r.id} (${r.label})`);
  }
  // Each selectable row of every page of the place's question whose words are empty or end unfinished, naming nothing
  // ("Make much of": OR-8081; AGENTS.md: every selectable row has a nonempty, intelligible label).
  static unnamed(frame: Frame): string[] {
    const first = frame.question?.place;
    if (!first) { return []; }
    const rows = Array.from({ length: first.page.of }, (_, n) => {
      const q = MenuTree.question(frame, { kind: 'place', page: n }).place;
      return q ? [...q.rows, ...q.controls].map(r => ({ id: r.id, words: q.depths?.[r.id]?.title ?? r.label })) : [];
    }).flat();
    return [...new Set(rows.filter(r => !r.words.trim() || MenuCensus.dangling.test(r.words.trim()))
      .map(r => `${r.id} ("${r.words}")`))];
  }
  private static readonly dangling = /\b(of|a|an|the|some|with|to|for|from|on|in|at|into|about|by)$/i;
  // Each page of the place's question that shows more than four selectable rows, or a row that turns or leaves the
  // page rather than doing something (a Back, a Leave, Something else, More: OR-8098, "we should _never_ show more than
  // four items, even including 'Back' or 'something else...'"), which are the frame's controls, never rows; the way
  // back the one turning row there is, and only as the last (OR-8724).
  static crowded(frame: Frame): string[] {
    const first = frame.question?.place;
    if (!first) { return []; }
    const dark = frame.leaf.glance?.rail?.lenses.length === 0, presses = MenuCensus.presses(frame);
    return Array.from({ length: first.page.of }, (_, n) => MenuTree.question(frame, { kind: 'place', page: n }).place)
      .flatMap((q, n) => {
        if (!q) { return []; }
        // The way back is a row, the last of them, where it is a way or nothing else can be pressed (rule 3, WayOut).
        // On the company's own pages the turn on is one too, More…, after the page's acts (rule 2).
        const own = q.page.own !== undefined && n >= q.page.own, led = presses.has(`focus:page:${n}`);
        // And on the first page a counted row turns to the ways it names (OnwardRows), to what can be done about a
        // danger here, or in the pitch dark, where no lens is drawn to hold it, to the rest; a page so turned to turns
        // on by one as well (DangerRows). What there is to do here is asked for from whichever page has room for its
        // row (GatheredRow), as how long to wait is; and so are the ways, where every row of the first page keeps its
        // place (Gathering.after).
        const turns = q.rows.slice(-2).find(r => r.id === PlaceQuestion.more);
        const turning = q.rows.filter((r, i) => !(r.id === q.back?.id && i === q.rows.length - 1)
          && !(!n && ([DangerRows.id, OnwardRows.id].includes(r.id) || dark && r.id === PlaceQuestion.more))
          && !(GatheredRow.is(r.id) && r.command === `focus:ask:${r.id}`)
          && !(n && r === turns && (own || led))
          && (/^(Back|Something else|More)\b/.test(r.label) || /^focus:page:/.test(r.command ?? '')
            // An act of the world that begins with the word is no way off the page (Leave an offering, at a shrine;
            // Leave the riddle for another day, which hangs the chalk back on its string): only the leave taken of
            // someone is.
            || /^Leave\b/.test(r.label) && !/^(?!take_leave\()\w+\(/.test(r.command ?? '')));
        const items = q.rows.length + (n && led ? q.controls.length : 0);
        return [...items > 4 ? [`page ${n}: ${items} rows`] : [],
          ...turning.map(r => `page ${n}: a row "${r.label}"`)];
      });
  }
  private static reached(ids: Set<string>, a: { choice: string; command?: string; subject?: string }): boolean {
    if (ids.has(a.choice) || (a.command && ids.has(a.command))) { return true; }
    const of = [a.subject, /^(.+?)[#/]/.exec(a.choice)?.[1]].filter((x): x is string => !!x);
    return of.some(x => ids.has(x) || ids.has(`${x}#talk`) || ids.has(`${x}#look`)
      || [...ids].some(id => id.startsWith(`${x}/`)));
  }
  // Each act the place's one menu offers, on any page of its question, that would put the company in another hex than
  // the one it stands in when chosen (OR-652, the owner's crossing: one act in a fresh life's first town had carried
  // the company to a site more than a hex off, the map never opened): a way gone by whose destination is another hex
  // (Crossing.whither), an act whose own changes put it there (Crossing.carried), or a journey set out on to a place in
  // another hex (travel:). The map's own rows (view:map, an aim's way that leads to the map) and the session's
  // (focus:) are the map's and the page's, never a crossing.
  static crossing(campaign: Campaign, frame: Frame): string[] {
    const first = frame.question?.place, actor = campaign.playerActor, here = actor && campaign.world.one('at', actor);
    if (!first || !here) { return []; }
    const rows = Array.from({ length: first.page.of }, (_, n) =>
      MenuTree.question(frame, { kind: 'place', page: n }).place?.rows ?? []).flat();
    const acts = new Map(PlayerView.choices(campaign).map(r => [r.choice.id, r.action]));
    return [...new Set(rows.flatMap(r => {
      const c = r.command, to = c && !/^(focus|view):/.test(c) ? MenuCensus.whither(campaign, c, acts) : undefined;
      return to && HexBoundary.crosses(campaign.module, here, to) ? [`${c} (${r.label}) to ${to}`] : [];
    }))];
  }
  // The acts the world holds open here that would cross (the ways into the next hexes, which the map alone goes by):
  // what the menu keeps off itself, counted so that the census is seen to have met them.
  static across(campaign: Campaign): string[] {
    const actor = campaign.playerActor, here = actor && campaign.world.one('at', actor);
    const acts = new Map(PlayerView.choices(campaign).map(r => [r.choice.id, r.action]));
    return here ? [...acts.keys()].filter(c => {
      const to = MenuCensus.whither(campaign, c, acts);
      return !!to && HexBoundary.crosses(campaign.module, here, to);
    }) : [];
  }
  // Where a command would put the company: a journey's end, a way's destination, or where its own changes put it.
  private static whither(campaign: Campaign, c: string, acts: Map<string, Operator>): string | undefined {
    const op = acts.get(c), at = { module: campaign.module, world: campaign.world, playerActor: campaign.playerActor };
    return /^travel:(.+)$/.exec(c)?.[1] ?? (op && (Crossing.whither(op) ?? Crossing.carried(at, op)?.to));
  }
  // The pages a place's menu runs to, over a walk: each place once, by the mean of the pages it was seen to have. By
  // the turn, a walk that stays longer in a town read as a menu grown, the town's rows the same (OR-8125: 7.5 to 8.4).
  static perPlace(seen: readonly { at: string; of: number }[]): { mean: string; by: Map<string, number> } {
    const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
    const by = new Map([...new Set(seen.map(p => p.at))]
      .map(at => [at, mean(seen.filter(p => p.at === at).map(p => p.of))] as const));
    return { mean: mean([...by.values()]).toFixed(1), by };
  }
  // The same of a walk that goes where the page leads it, like with like: the places kept (test/menu-places.json), each
  // by the pages it had when first come to; one the walk no longer comes to, by those kept. By the mean of every place
  // it went to, a lead that went on into the undercroft (8.5 pages) and not up to the old stones (5.8) read as a menu
  // grown; and by all it saw of a place, so did one come back to later in the life, with more hands and more held.
  static readonly places: Readonly<Record<string, number>> = places;
  static alike(seen: readonly { at: string; of: number }[]): { mean: string; grown: string[]; unkept: string[] } {
    const first = new Map(seen.toReversed().map(p => [p.at, p.of] as const)), kept = Object.entries(this.places);
    return { mean: (kept.reduce((n, [at, of]) => n + (first.get(at) ?? of), 0) / kept.length).toFixed(1),
      grown: kept.filter(([at, of]) => (first.get(at) ?? 0) > of).map(([at, of]) => `${at} ${of} to ${first.get(at)}`),
      unkept: [...first].filter(([at]) => !(at in this.places)).map(([at, of]) => `${at} ${of}`) };
  }
}
