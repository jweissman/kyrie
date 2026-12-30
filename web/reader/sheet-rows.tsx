import { useRef, type ReactNode } from 'react';
import type { Choice } from '../../src/presentation/choice-list';
import type { SheetPage } from '../../src/frame/sheet-menu';
import type { ReaderApp } from './reader-app';
import { SheetMenu } from '../../src/frame/sheet-menu';
import { Hurt } from '../../src/presentation/hurt';
import { Notebook } from '../../src/frame/notebook';
import { Typography } from '../../src/presentation/typography';
import { Act } from './stage/act';
import { ChoiceRow } from './stage/choice-row';
import { InventoryPage } from './inventory-page';
import { CardWhole } from './card-whole';
import { Together } from './together';
import { PageFrame } from './page-frame';
import { Scrolled } from './stage/scrolled';

// A sheet's own rows, drawn by the frame beside what is read (OR-8545; the owner, 13 December: "Menu rows are the
// frame's alone"): the engine's page of them (SheetMenu, Menu.page), its heading and what it says over its rows, a
// list the engine hints scrolled within the menu's place with its way back under it; and the company by their faces,
// the page's rail. Nothing else on a sheet is pressed. Which page is shown is the client's alone (AppState.sheet).
export class SheetRows {
  // over: the page's list held up as something else than rows (the notes' cards).
  static View({ app, over }: { app: ReaderApp; over?: ReactNode }) {
    const page = app.menu.page, list = useRef<HTMLOListElement>(null);
    // A list longer than its room says so at its foot, as what is read does (OR-9801).
    Scrolled.useCue(list, `${app.state.member}:${page?.id}`);
    if (!page) { return null; }
    const at = page.list ?? 0, pack = page.inventory && !page.inventory.item;
    return <div className="sheet-menu" {...PageFrame.slot('menu')} data-sheet-page={page.id}>
      {pack ? <InventoryPage.Board app={app} page={page} /> : over}
      {(page.id !== '' || page.says.length > 0) && !page.inventory && !page.rehearsal && app.state.view === 'company'
        && <SheetRows.Asked page={page} />}
      {!pack && !over && at > 0 && <ol ref={list} className="led sheet-list" data-list aria-label={page.ask}>{page.rows.slice(0, at).map(c =>
        <SheetRows.Row key={c.id} app={app} choice={c} />)}</ol>}
      <ol className="led" aria-label="What can be done">{page.rows.slice(at).map(c =>
        <SheetRows.Row key={c.id} app={app} choice={c} />)}</ol>
    </div>;
  }
  // What the page is about: its heading, and what the engine says of it. The first page is headed by the sheet itself.
  private static Asked({ page }: { page: SheetPage }) {
    return <div className="sheet-asked" aria-live="polite">
      {page.id !== '' && <h2 className="asked">{Typography.curl(page.ask)}</h2>}
      {page.says.map(s => <p key={s}>{Typography.curl(s)}</p>)}
      {page.asked && <h3>{Notebook.titles.asked}</h3>}
      {(page.asked ?? []).map(s => <p key={s}>{Typography.curl(s)}</p>)}
      {page.floors && <h3>{Notebook.titles.floor}</h3>}
      {[...page.floors ?? [], ...page.ended ?? []].map(s => <p key={s}>{Typography.curl(s)}</p>)}
    </div>;
  }
  private static Row({ app, choice: c }: { app: ReaderApp; choice: Choice }) {
    return <li><ChoiceRow.Act choice={c} draw={Act.draw(app)} plain="neutral" label={Typography.curl(c.label)}
      {...c.note ? { aside: Typography.curl(c.note) } : {}} /></li>;
  }
  // Who of the company the page is of, chosen where they stand (OR-308, the owner's playtests of 23-24 November: the
  // roster had taken some 40% of the page to choose among four; DR-487): the company together over the page, whoever is
  // shown forward of the others, each with their name and, hurt, the meter of it. It is the page's rail, always in view:
  // it had scrolled away with the sheet.
  static Roster({ app }: { app: ReaderApp }) {
    const rail = app.menu.page?.rail ?? [], party = app.state.frame?.screen.party ?? [];
    if (!rail.length) { return null; }
    const here = party.find(p => p.id === app.state.member) ?? party[0], draw = Act.draw(app);
    const company = rail.map(c => {
      const x = party.find(p => p.id === c.id);
      return { c, stands: { id: c.id, name: c.label, face: x?.face, src: x?.likeness?.src, ...x ? { hp: x.hp, maxHp: x.maxHp } : {} },
        said: [c.label, c.note, x && Hurt.word(x)].filter(Boolean).join(', ') };
    });
    return <nav {...PageFrame.slot('rail')} className="members roster" aria-label="The company">
      <Together.View company={company.map(x => x.stands)} here={here?.id} pick={id => {
        const x = company.find(y => y.c.id === id)!;
        return <Act.View choice={x.c} draw={draw} variant="glyph" className="member" said={x.said}><span aria-hidden="true" /></Act.View>;
      }} /></nav>;
  }
  // What a row of a sheet does that is the client's own to do: a page of the sheet turned to, an entry of the
  // encyclopedia opened over it, a card's whole picture. Whether it was one of these.
  static take(app: ReaderApp, c: Choice): boolean {
    const page = SheetMenu.turned(c.command), [, kind, at = ''] = /^(read|whole):(.+)$/.exec(c.command ?? '') ?? [];
    if (page !== undefined) { SheetRows.turn(app, page); }
    else if (kind === 'read') { app.setState({ entry: at }); }
    else if (kind === 'whole') { SheetRows.whole(app, at); }
    else { return false; }
    return true;
  }
  // Put the item back in the player's hand when the inventory board comes back into view.
  static turn(app: ReaderApp, sheet: string) {
    const from = app.menu.page, item = from?.back === sheet && from.inventory?.item === from.of ? from.of : undefined;
    app.setState({ view: app.state.view, sheet, cursor: 0 }, () => {
      if (!item || app.state.sheet !== sheet) { return; }
      const cursor = app.menu.choices.findIndex(c => c.id === item);
      const tile = document.querySelector<HTMLElement>(`.pack-scroll [data-choice="${CSS.escape(item)}"]`);
      if (cursor >= 0 && tile) {
        app.setState({ cursor }); tile.focus({ preventScroll: true }); tile.scrollIntoView({ block: 'nearest' });
      }
    });
  }
  // A card carried, its picture over the whole screen (OR-8188).
  private static whole(app: ReaderApp, id: string) {
    const item = app.state.frame?.screen.items.find(i => i.id === id);
    if (item?.plate?.card) { CardWhole.open(item.plate.card, item.name); }
  }
}
