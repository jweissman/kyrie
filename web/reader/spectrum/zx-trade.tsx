import type { ReaderApp } from '../reader-app';
import type { Choice } from '../../../src/ui/choice-list';
import type { Ware } from '../../../src/frame/wares';
import { Words } from '../../../src/presentation/words';
import type { ZxLine, ZxParts } from './zx-screen';
import type { ZxRow, Depths } from './zx-rows';
import { ZxPages } from './zx-pages';
import { ZxPlay } from './zx-play';

// Trade in the Spectrum's template of its own (the owner, 29 November: "Trade broke the ZX spectrum view pretty badly"):
// the engine's trade question (TalkQuestion, trading: what they would buy of the company's, each ware that can be
// bought, the rest of their services, Back), every row as the engine gives it and taken as it is, a page at a time (O
// and P, or More…); each ware's row with its price at the right, how many are left under it, and quiet where the purse
// will not reach it (the purse said once, in the status line); a sale's row with what it fetches. Over them, what was
// said last, and what the trader buys. What the question does not carry is drawn plainly from what it does, and is a
// separation finding (OR-2551): a row carries no price of its own (a ware's is matched to its row by the question's
// own wares, as the painted page matches it; a sale's is read from its words), and what cannot be bought or sold today
// (the wares with no way to buy them, what they would buy and cannot pay for) is no row of the question, so it is said
// in a line, not drawn as a row of the page's own.
export class ZxTrade {
  static readonly heard = 3;
  // How few left before it is said under the ware.
  static readonly few = 3;
  static parts(app: ReaderApp): ZxParts {
    const s = app.state, frame = s.frame!, t = frame.question!.talk!, who = t.talk.subject, purse = frame.screen.purse;
    const depths = (t as { depths?: Depths }).depths, of = ZxTrade.wares(t.wares);
    const sales = new Set(t.sales.map(c => c.id));
    const rows = t.rows.map(c => ZxTrade.row(ZxPlay.row(app, c, { marks: t.marks, depths }), c,
      { ware: of.get(c.id), sale: sales.has(c.id) }));
    const heard: ZxLine[] = t.lines.slice(-ZxTrade.heard).map(l => ({ text: ZxPages.plain(l.kind === 'you' ? `> ${l.text}` : l.text),
      kind: l.kind }));
    return { kind: 'trade', id: `trade:${who.id}:${frame.screen.elapsed}:${t.lines.length}`,
      diamond: ZxPlay.head(app, frame).diamond, head: ['TRADE', ZxPages.plain(Words.upper(frame.screen.place.name))],
      status: `${purse.coin} ${(purse.currency ?? 'coin').toUpperCase()}`, title: ZxPages.plain(who.name),
      ...who.portrait ? { picture: { src: who.portrait.large, focus: who.portrait.focus } } : ZxPlay.picture(frame),
      lines: [...heard, ...ZxTrade.said(t.buys, t.short, t.wares)], rows, lit: 0, back: app.back,
      ...s.pending ? { busy: ZxPlay.busy(s.pending.said) } : {} };
  }
  // Each row's ware, by the ids of the choices that buy it (one for each of the company, where it is bought for one).
  static wares(wares: Ware[]): Map<string, Ware> {
    const out = new Map<string, Ware>();
    for (const w of wares) { for (const k of w.buy?.children?.length ? w.buy.children : w.buy ? [w.buy] : []) { out.set(k.id, w); } }
    return out;
  }
  // A row of the trade: a ware's name (and whom it is bought for, where it is bought for one of the company), how many
  // are left, its price; a sale's words and what it fetches; quiet and shut where the purse will not reach.
  // sale: one of what the trader would buy of the company's (the question's sales).
  static row(base: ZxRow, c: Choice, at: { ware?: Ware | undefined; sale?: boolean }): ZxRow {
    const ware = at.ware;
    const dear = /^It costs \d+/.test(c.disabled ?? '');
    if (ware) {
      const name = ZxPages.plain(Words.upper(ware.name)), one = ware.buy?.children?.length ? `: ${ZxPages.plain(c.label)}` : '';
      const rest = ZxTrade.unsaid(base);
      return { ...rest, label: `${name}${one}`, price: String(ware.price), ...dear ? { dear } : {},
        ...ware.stock <= ZxTrade.few ? { aside: ware.stock > 0 ? `${ware.stock} left` : 'none left' } : {} };
    }
    const coin = ZxTrade.coin(c);
    if (coin === undefined) { return { ...base, ...dear ? { dear, aside: base.shut } : {} }; }
    const rest = ZxTrade.unsaid(base);
    return { ...rest, price: at.sale ? `+${coin}` : String(coin), ...dear ? { dear, aside: base.shut } : {} };
  }
  // A row without its second look: what it costs is at its right, not said again under the rows.
  static unsaid(row: ZxRow): ZxRow { const out = { ...row }; delete out.say; return out; }
  // What a sale fetches, or a service costs: its words as the engine wrote them carry it ("Sell a battleaxe — 2 coin",
  // the row's id), its row no number (OR-2551).
  static coin(c: Choice): number | undefined {
    const m = /— (\d+) coin$/.exec(c.id);
    return m ? Number(m[1]) : undefined;
  }
  // What the trader buys, what they would and cannot pay for today, and what is on the counter and cannot be bought:
  // said, as the question carries them, not drawn as rows.
  static said(buys: { name: string; price: number }[], short: { name: string; pays: number }[], wares: Ware[]): ZxLine[] {
    const unbought = wares.filter(w => !w.buy);
    return [
      ...buys.length ? [{ text: `Buys ${buys.slice(0, 4).map(b => `${b.name.toLowerCase()} (${b.price})`).join(', ')}${buys.length > 4
        ? ', and more' : ''}.`, kind: 'buys' }] : [],
      ...short.map(x => ({ text: ZxPages.plain(`Would buy ${x.name.charAt(0).toLowerCase()}${x.name.slice(1)} for ${x.pays}, and has not the coin today.`),
        kind: 'short' })),
      ...unbought.length ? [{ text: ZxPages.plain(`Also on the counter: ${unbought.map(w => `${w.name.toLowerCase()} (${w.price})`).join(', ')}.`),
        kind: 'short' }] : []];
  }
}
