import type { ReaderApp } from '../reader-app';
import type { Choice } from '../../../src/presentation/choice-list';
import { ChoicePrice } from '../../../src/presentation/choice-price';
import { Words } from '../../../src/presentation/words';
import type { ZxLine, ZxParts } from './zx-screen';
import type { ZxRow, Depths } from './zx-rows';
import type { Frame } from '../../../src/creation/protocol';
import { ZxPages } from './zx-pages';
import { ZxPlay } from './zx-play';
import { ZxPainting } from './zx-painting';

// Trade in the Spectrum's template of its own (the owner, 29 November: "Trade broke the ZX spectrum view pretty badly"):
// the engine's trade question (TalkQuestion, trading; TradeQuestion, OR-2551: one side of it at a time, buying first,
// its entries the list the engine hints, then the turn to the other side), the list turned by the screen's
// frame four rows at a time, every row as the engine gives it and taken as it is; each ware's row with its price at the
// right, how many are left under it, and quiet where the purse will not reach it (the purse said once, beside the
// heading); a sale's row with what it fetches; all read from the row's own price (Choice.priced), never from its words.
// Over them, what was said last, and what the trader buys.
export class ZxTrade {
  static readonly heard = 3;
  // How few left before it is said under the ware.
  static readonly few = 3;
  static parts(app: ReaderApp): ZxParts {
    const s = app.state, frame = s.frame!, t = frame.question!.talk!, who = t.talk.subject, purse = frame.screen.purse;
    const depths = (t as { depths?: Depths }).depths;
    const rows = t.rows.map(c => ZxTrade.row(ZxPlay.row(app, c, { marks: t.marks, depths }), c));
    const heard = ZxPlay.said(t.lines, ZxTrade.heard, frame.screen);
    // A side of the trade the engine hints a list (TalkAsked.list, doc/design/menu-items.md rule 10) is longer than the
    // Spectrum's screen holds: its frame turns it, as any list is turned there (ZxScreen.paged); else the rows as they are.
    // The rows beside the list (the turn to the other side) stand under every page of it: the list one item
    // among the page's four, as rule 10 asks (OR-9020), its entries turned within it.
    const fixed = t.list ? rows.length - t.list.rows.length : 0;
    return { kind: 'trade', paged: !t.list, ...fixed ? { fixed, keeps: `trade:${who.id}:${t.page.at}` } : {},
      // Its first page, where to buy or to sell is asked, a screen apart from the side come to: each lights its own row.
      id: `trade:${who.id}:${frame.screen.elapsed}:${t.lines.length}:${t.page.at}:${t.list?.id ?? ''}`,
      diamond: ZxPlay.diamond(app, frame), head: [ZxTrade.purse(purse)], title: ZxPages.plain(who.name),
      ...ZxPlay.toast(frame), ...ZxPlay.asked(frame),
      ...who.portrait ? { picture: ZxPainting.sitter(ZxPainting.sitting(who.id, who.portrait.large, s.seed), who.portrait) }
        : ZxPlay.picture(frame),
      lines: [...t.refused ? heard.map(ZxTrade.before) : heard, ...ZxTrade.said(t.buys, t.refused)], rows, lit: 0, back: app.back, ...ZxPlay.away(app),
      ...s.pending ? { busy: ZxPlay.busy(s.pending.said) } : {} };
  }
  // The purse, beside the heading at a counter and at a table where it is staked.
  static purse(p: Frame['screen']['purse']): string { return p.uncounted ? 'purse not counted' : `${p.coin} ${p.currency ?? 'coin'}`; }
  // A row of the trade: a ware's words, how few are left, its price; a sale's words and what it fetches; quiet and
  // shut where the purse will not reach, shut with why where it cannot be had.
  static row(base: ZxRow, c: Choice): ZxRow {
    const p = c.priced;
    if (!p) { return base; }
    const rest = ZxTrade.unsaid(base), price = p.fetches ? `+${p.coin}` : String(p.coin);
    // What follows from buying it (a lamp, and no oil for it) stands on its row whether lit or not: taken by its number,
    // its line under the rows is never read (careful-reader-v3-17).
    const left = !p.fetches && !c.disabled && c.follows ? { aside: c.follows }
      : p.left !== undefined && p.left <= ZxTrade.few ? { aside: p.left > 0 ? `${p.left} left` : 'none left' }
      : c.disabled && !p.dear ? { aside: base.shut! } : {};
    // How it compares with what its buyer has on (OR-11908), else what it is for, in the line under the rows.
    const of = ChoicePrice.beside(c);
    return { ...rest, ...of && !rest.say ? { say: ZxPages.plain(Words.upper(of)) } : {}, price,
      ...p.dear ? { dear: true } : {}, ...left };
  }
  // A row without its second look: what it costs is at its right, not said again under the rows. One that asks to be
  // chosen again still says so.
  static unsaid(row: ZxRow): ZxRow {
    const out = { ...row };
    delete out.more;
    if (out.say !== ZxPlay.again) { delete out.say; }
    return out;
  }
  // A line told before the answer, no part of it.
  private static before(this: void, line: ZxLine): ZxLine {
    const out = { ...line };
    delete out.now;
    return out;
  }
  // What the trader buys, or why they will not deal: said, as the question carries it, not drawn as rows. Why not is the
  // answer the box holds whole (ZxTold), since it is said nowhere else: at 1280 it had stood under the box's foot.
  static said(buys: { name: string; price: number }[], refused?: string): ZxLine[] {
    if (refused) { return [{ text: ZxPages.plain(refused), kind: 'buys', now: true }]; }
    return buys.length ? [{ text: ChoicePrice.buys(buys), kind: 'buys' }] : [];
  }
}
