import { useEffect, useSyncExternalStore, type FocusEvent, type MouseEvent, type PointerEvent, type ReactNode }
  from 'react';
import type { ReaderApp } from '../reader-app';
import { RowDepth, type Depth } from '../../../src/frame/row-depth';
import { Typography } from '../../../src/presentation/typography';
import { SecondLooks } from '../second-looks';
import { Considering } from '../considering';
import { KeyLabels } from '../key-labels';
import { Guidance } from '../guidance';

// A row's second look on a touch screen (OR-2270; the owner, 28 November: a tap reads, a long press commits): what a
// hand hovering reads on its words' title (what its title says beyond its intent where that is drawn, and why it bears
// each colour, the colour named in words: RowDepth.look; never its words again), opened in place under the row, within the menu's own column, its words
// plain (the colour grammar: the colour is the row's indicator's alone), nothing drawn over other words. Only where the
// engine says the row has something more (Depth.more) and that is not drawn already. Every row of play is taken at a
// press (OR-185), so that a tap meant to read never does the act its way to its look is a small mark beside it ('beside':
// in the slot its key stands in for the keys, hidden while the hand is a finger, menu.css), whose tap opens the look and
// does nothing else; a second tap, or a tap anywhere else, closes it. A row the engine holds ('press') is read at a press
// as creation's are (Press, OR-1975). The diamond's why (Rail.why) is opened the same way by a tap on the diamond.
// Where it is shown (the Spectrum's lesson for the painted page, OR-2557): in one line of fixed height under the rows,
// two lines and no more, reserved whether or not anything is considered, so that nothing moves when a row is: the look
// a finger opened, else the look of the row a mouse or the keys consider now. Never under the row, which had moved the
// rows under it.
export interface Looked { look?: string; more?: ReactNode }
export class SecondLook {
  static readonly looks = new SecondLooks();
  static readonly considered = new Considering();
  static readonly rail = 'rail';
  // The row whose look stands open on the frame drawn.
  static use(app: ReaderApp): string | undefined {
    const on = app.state.frame;
    return useSyncExternalStore(SecondLook.looks.subscribe, () => SecondLook.looks.open(on), () => undefined);
  }
  // What a row's second look says, and on a touch screen the way to it and the look itself where it stands open: its
  // title's further words where what is drawn is its intent, and each colour's why (gilded: the aim's gold drawn here).
  static parts(open: string | undefined, on: unknown, id: string, row: { depth?: Depth; drawn: string; gilded?: boolean }):
    Looked {
    const { depth, drawn, gilded = true } = row;
    if (!depth?.more) { return {}; }
    const lines = RowDepth.look(depth, drawn, gilded);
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
  // The reserved line under a menu's rows (OR-2557): the look a finger opened (a row's, or the diamond's), else what
  // the row a mouse or the keys consider says; empty, it keeps its height all the same.
  static Line({ app }: { app: ReaderApp }) {
    const on = app.state.frame;
    const open = useSyncExternalStore(SecondLook.looks.subscribe, () => SecondLook.looks.said(on), () => undefined);
    const considered = useSyncExternalStore(SecondLook.considered.subscribe, () => SecondLook.considered.now(on),
      () => undefined);
    const lines = open ?? (considered ? considered.split('\n') : []);
    return <li className="look-line" data-look-line="" aria-live="polite">
      {open ? <SecondLook.Said lines={lines} /> : lines.length > 0 && <p className="look-considered">
        {Typography.curl(SecondLook.sentence(lines))}</p>}</li>;
  }
  // The rows' own events that say which row is considered (spread on the list that holds them): the pointer over a
  // row, or the keys' focus on it. While a press is answered the stage takes no pointer (row.css), so nothing else is
  // attended until the next screen. The pointer gone from the list leaves the line as it
  // was (Considering: attention is kept until it goes elsewhere, OR-7182), and a hand that has not moved since the
  // screen changed considers nothing it rests on (PressGuard: the browser tells of the row that came under it).
  // On the screen drawn, which a new one clears.
  static considering(app: ReaderApp) {
    const on = app.state.frame;
    return {
      onPointerOver: (e: PointerEvent<HTMLElement>) => {
        if (document.documentElement.dataset.still === undefined) { SecondLook.consider(e.target, e.currentTarget, on); }
      },
      onFocus: (e: FocusEvent<HTMLElement>) => { SecondLook.consider(e.target, e.currentTarget, on); },
      onPointerLeave: () => { SecondLook.considered.set(undefined, on); } };
  }
  // A row's look as its words' title holds it (ChoiceRow.Parts); a pointer between rows leaves the line as it was.
  private static consider(target: EventTarget, list: HTMLElement, on: unknown) {
    const row = SecondLook.row(target, list);
    if (!row) { return; }
    SecondLook.considered.set(row.querySelector('.row-label')?.getAttribute('aria-description') ?? '', on, SecondLook.id(row),
      SecondLook.offered(list));
  }
  private static row(target: EventTarget, list: HTMLElement): Element | undefined {
    const row = (target as Element).closest?.('.choice-row');
    return row && list.contains(row) ? row : undefined;
  }
  // A row's identity, the engine's act where it has one, else its words.
  private static id(row: Element): string {
    return row.getAttribute('data-act') ?? row.querySelector('.row-label')?.textContent ?? '';
  }
  private static offered(list: HTMLElement): string[] { return [...list.querySelectorAll('.choice-row')].map(SecondLook.id); }
  // The lines said as one passage, each a sentence.
  static sentence(lines: readonly string[]): string {
    return lines.map(l => (/[.!?…:]$/.test(l) ? l : `${l}.`)).join(' ');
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
      <p>{Typography.curl(SecondLook.sentence(lines))}</p></div>;
  }
}
