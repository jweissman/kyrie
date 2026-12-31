import { useEffect, useRef, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import type { ReaderApp } from '../reader-app';
import { RowDepth, type Depth } from '../../../src/frame/row-depth';
import { Words } from '../../../src/presentation/words';
import { Typography } from '../../../src/presentation/typography';
import { SecondLooks } from '../second-looks';
import { KeyLabels } from '../key-labels';
import { Guidance } from '../guidance';
import { SaidRoom } from '../said-room';
import { RowDepths } from './row-depths';

// A row's second look on a touch screen (OR-2270; the owner, 28 November: a tap reads, a long press commits): what a
// hand hovering reads on its words' title (what its title says beyond its intent where that is drawn, and why it bears
// each colour, the colour named in words: RowDepth.look; never its words again), opened in place under the row, within the menu's own column, its words
// plain (the colour grammar: the colour is the row's indicator's alone), nothing drawn over other words. Only where the
// engine says the row has something more (Depth.more) and that is not drawn already. Every row of play is taken at a
// press (OR-185), so that a tap meant to read never does the act its way to its look is a small mark beside it ('beside':
// in the slot its key stands in for the keys, hidden while the hand is a finger, menu.css), whose tap opens the look and
// does nothing else; a second tap, or a tap anywhere else, closes it. A row the engine holds ('press') is read at a press
// as creation's are (Press, OR-1975). The diamond's why (Rail.why) stands over its lenses in the menu (SceneRail.Why).
// Where it is shown (the Spectrum's lesson for the painted page, OR-2557): in one line of fixed height under the rows,
// two lines or what the page's rows cost and risk takes at its tallest (SaidRoom), reserved whether or not anything is
// open, so that nothing moves when a look is. Only what a
// finger opened is drawn there, on the rows' own glass: what the row under a mouse is for had stood there unasked, bare
// on the painting, and on the aim's row said the aim again (the owner, 24 December, OR-11251). A reader of the page has
// it in the row's own description. Never under the row, which had moved the rows under it.
export interface Looked { look?: string; more?: ReactNode }
export class SecondLook {
  static readonly looks = new SecondLooks();
  // The row whose look stands open on the frame drawn.
  static use(app: ReaderApp): string | undefined {
    const on = app.state.frame;
    return useSyncExternalStore(SecondLook.looks.subscribe, () => SecondLook.looks.open(on), () => undefined);
  }
  // What a row's second look says, and on a touch screen the way to it and the look itself where it stands open: its
  // title's further words where what is drawn is its intent, and each colour's why (gilded: the aim's gold drawn here).
  static parts(open: string | undefined, on: unknown, id: string, row: { depth?: Depth; drawn: string; gilded?: boolean; note?: string }):
    Looked {
    const { depth, drawn, gilded = true } = row, note = depth && RowDepth.further(depth, drawn, row.note);
    if (!depth?.more) { return {}; }
    const { costs, rest } = RowDepth.weighed(depth, drawn, { gilded }), further = RowDepth.weighed(depth, drawn, { gilded, ...note ? { note } : {} });
    const lines = [...costs, ...rest, ...further.costs.filter(l => !costs.includes(l))];
    if (!lines.length) { return {}; }
    const look = lines.join('\n');
    if (depth.more !== 'beside') { return { look }; }
    return { look, more: <SecondLook.Mark id={id} on={on} open={open === id} lines={lines} /> };
  }
  // Whether the hand now is a finger (KeyLabels: the last input's).
  static touching(): boolean {
    return typeof document !== 'undefined' && document.documentElement.dataset[KeyLabels.attribute] !== undefined;
  }
  // The diamond's why, in the grounds' words (Rail.why), the aim's gold only where the way is shown.
  static railWhy(app: ReaderApp): string[] {
    return RowDepth.look({ why: app.state.frame?.leaf.glance?.rail?.why ?? [] }, undefined, Guidance.shown(app));
  }
  // The reserved line under a menu's rows (OR-2557): the look a finger opened (a row's); empty, it
  // keeps its height all the same: two lines, or what the place's or the talk's rows cost and risk takes at its tallest,
  // which is never cut (SaidRoom, OR-11206).
  static Line({ app }: { app: ReaderApp }) {
    const on = app.state.frame, at = useRef<HTMLLIElement>(null);
    SaidRoom.useLines(at);
    const open = useSyncExternalStore(SecondLook.looks.subscribe, () => SecondLook.looks.said(on), () => undefined);
    return <li className="look-line" data-look-line="" aria-live="polite" ref={at}>
      <SaidRoom.View said={SecondLook.room(app)} className="look-room" />
      {open && <SecondLook.Said lines={open} />}</li>;
  }
  // What the rows of the question asked cost and risk, each as its look says it, first.
  static room(app: ReaderApp): string[] {
    const q = app.state.frame?.question, asked = q?.talk ?? q?.place, gilded = Guidance.shown(app);
    const costs = (asked?.rows ?? []).flatMap(c => {
      const d = asked?.depths?.[c.id];
      return d ? [RowDepth.weighed(d, RowDepths.words(d, () => d.title), { gilded }).costs] : [];
    });
    return [...new Set(costs.filter(c => c.length).map(c => Typography.curl(Words.passage(c))))];
  }
  // The way to a row's look: a mark in the row, in its key's slot, whose tap opens or closes the look and is kept from
  // the row (whose press would take it). Hidden from a reader of the page, who has its words' title.
  static Mark({ id, on, open, lines }: { id: string; on: unknown; open: boolean; lines: readonly string[] }) {
    const tapped = (e: MouseEvent) => {
      e.stopPropagation(); e.preventDefault();
      SecondLook.looks.toggle(id, on, lines);
    };
    return <span className="row-more" data-look-for={id} aria-hidden="true" {...open ? { 'data-open': true } : {}}
      onClick={tapped}>
      <svg viewBox="0 0 16 16" focusable="false"><circle cx="3" cy="8" r="1.3" /><circle cx="8" cy="8" r="1.3" />
        <circle cx="13" cy="8" r="1.3" /></svg></span>;
  }
  // The look opened: its title, then each colour's why, in plain words. A tap anywhere but on what opened it closes it,
  // at its click, not as the finger comes down: closed at once, the rows under it had moved up under the finger, and
  // the tap that closed it had taken the row that came there.
  static Said({ lines }: { lines: readonly string[] }) {
    useEffect(() => {
      const away = (e: Event) => {
        if (!(e.target as Element | null)?.closest?.('[data-look-for]')) { SecondLook.looks.elsewhere(); }
      };
      window.addEventListener('click', away, true);
      return () => { window.removeEventListener('click', away, true); };
    }, []);
    return <div className="second-look" role="note" data-second-look="">
      <p>{Typography.curl(Words.passage(lines))}</p></div>;
  }
}
