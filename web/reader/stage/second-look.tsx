import { useEffect, useRef, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import type { ReaderApp } from '../reader-app';
import { RowDepth, type Depth } from '../../../src/frame/row-depth';
import { Typography } from '../../../src/presentation/typography';
import { SecondLooks } from '../second-looks';
import { KeyLabels } from '../key-labels';
import { Guidance } from '../guidance';

// A row's second look on a touch screen (OR-2270; the owner, 28 November: a tap reads, a long press commits): what a
// hand hovering reads on its words' title (its title in full where its intent is drawn, and why it bears each colour,
// the colour named in words: RowDepth.look), opened in place under the row, within the menu's own column, its words
// plain (the colour grammar: the colour is the row's indicator's alone), nothing drawn over other words. Only where the
// engine says the row has something more (Depth.more) and that is not drawn already. Every row of play is taken at a
// press (OR-185), so that a tap meant to read never does the act its way to its look is a small mark beside it ('beside':
// in the slot its key stands in for the keys, hidden while the hand is a finger, menu.css), whose tap opens the look and
// does nothing else; a second tap, or a tap anywhere else, closes it. A row the engine holds ('press') is read at a press
// as creation's are (Press, OR-1975). The diamond's why (Rail.why) is opened the same way by a tap on the diamond, at the
// menu's foot, just above it.
export interface Looked { look?: string; more?: ReactNode; said?: ReactNode }
export class SecondLook {
  static readonly looks = new SecondLooks();
  static readonly rail = 'rail';
  // The row whose look stands open on the frame drawn.
  static use(app: ReaderApp): string | undefined {
    const on = app.state.frame;
    return useSyncExternalStore(SecondLook.looks.subscribe, () => SecondLook.looks.open(on), () => undefined);
  }
  // What a row's second look says, and on a touch screen the way to it and the look itself where it stands open: its
  // title where what is drawn is not its title, and each colour's why (gilded: the aim's gold drawn here).
  static parts(open: string | undefined, on: unknown, id: string, row: { depth?: Depth; drawn: string; gilded?: boolean }):
    Looked {
    const { depth, drawn, gilded = true } = row;
    if (!depth?.more) { return {}; }
    const title = drawn !== depth.title ? depth.title : undefined;
    const why = RowDepth.look({ why: depth.why ?? [] }, undefined, gilded), lines = [...title ? [title] : [], ...why];
    if (!lines.length) { return {}; }
    const look = lines.join('\n');
    if (depth.more !== 'beside') { return { look }; }
    return { look, more: <SecondLook.Mark id={id} on={on} open={open === id} />,
      said: open === id ? <SecondLook.Said {...title ? { title } : {}} why={why} /> : undefined };
  }
  // Whether the hand now is a finger (KeyLabels: the last input's).
  static touching(): boolean {
    return typeof document !== 'undefined' && document.documentElement.dataset[KeyLabels.attribute] !== undefined;
  }
  // The diamond's why, in the grounds' words (Rail.why), the aim's gold only where the way is shown.
  static railWhy(app: ReaderApp): string[] {
    return RowDepth.look({ why: app.state.frame?.leaf.glance?.rail?.why ?? [] }, undefined, Guidance.shown(app));
  }
  // The diamond's look at the menu's foot, where a tap on it opened it.
  static Rail({ app, open }: { app: ReaderApp; open: string | undefined }) {
    const why = open === SecondLook.rail ? SecondLook.railWhy(app) : [];
    return why.length ? <li className="rail-look"><SecondLook.Said why={why} /></li> : null;
  }
  // The way to a row's look: a mark in the row, in its key's slot, whose tap opens or closes the look and is kept from
  // the row (whose press would take it). Hidden from a reader of the page, who has its words' title.
  static Mark({ id, on, open }: { id: string; on: unknown; open: boolean }) {
    const tapped = (e: MouseEvent) => {
      e.stopPropagation(); e.preventDefault();
      SecondLook.looks.toggle(id, on);
    };
    return <span className="row-more" data-look-for={id} aria-hidden="true" {...open ? { 'data-open': true } : {}}
      onClick={tapped}>
      <svg viewBox="0 0 16 16" focusable="false"><circle cx="3" cy="8" r="1.3" /><circle cx="8" cy="8" r="1.3" />
        <circle cx="13" cy="8" r="1.3" /></svg></span>;
  }
  // The look opened: its title, then each colour's why, in plain words. A tap anywhere but on what opened it closes it,
  // at its click, not as the finger comes down: closed at once, the rows under it had moved up under the finger, and
  // the tap that closed it had taken the row that came there.
  static Said({ title, why }: { title?: string; why: string[] }) {
    useEffect(() => {
      const away = (e: Event) => {
        if (!(e.target as Element | null)?.closest?.('[data-look-for]')) { SecondLook.looks.elsewhere(); }
      };
      window.addEventListener('click', away, true);
      return () => { window.removeEventListener('click', away, true); };
    }, []);
    // Brought into the menu's view where the column scrolls, as little as it must be.
    const shown = useRef<HTMLDivElement>(null);
    useEffect(() => { shown.current?.scrollIntoView?.({ block: 'nearest' }); }, []);
    return <div ref={shown} className="second-look" role="note" data-second-look="">
      {title && <p className="look-title">{Typography.curl(title)}</p>}
      {why.map(w => <p key={w} className="look-why">{Typography.curl(w)}</p>)}
    </div>;
  }
}
