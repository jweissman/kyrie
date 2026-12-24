import type { Frame } from '../../src/creation/protocol';
import type { ReaderApp } from './reader-app';
import { Noted } from '../../src/presentation/noted';
import { Words } from '../../src/presentation/words';
import { Surfaces } from '../../src/presentation/surfaces';
import type { View } from '../../src/frame/menu-model';

// What the company has come to know, and the aims it has taken up, kept for the Book rather than told over the place
// (the owner, 17 November: "true system level info (details about new aims) like the toasts … could go in a 'news'
// kind of menu in the backstage", with a pip on the Book when something is new or a decision waits). Each act's notes
// gather here as they come; the Book's mark carries a pip while any is unread (violet where a new aim waits to be
// taken up or let be, else blue for what is known now); the Book's notes open on them, each card it touches said new
// (Sheet.Card, OR-5141), and read, they are cleared.
export interface Item { text: string; label?: string; aim?: true }
export class News {
  // What a frame's telling adds: its new aims, then what it says is known now, then a level gained, each once.
  static of(frame: Frame, had: readonly Item[] = []): Item[] {
    const exchange = frame.leaf.exchange;
    if (!exchange) { return []; }
    const seen = new Set(had.map(i => i.text));
    const aims: Item[] = (exchange.aims ?? []).map(a => ({ text: a.text, aim: true,
      label: a.begins ? `A story begins: ${a.begins}` : a.now ? 'The aim now' : 'A new aim' }));
    const notes: Item[] = (exchange.noted ?? []).filter(n => !Noted.aim(n) || !exchange.aims?.length)
      .map(n => ({ text: n.text, ...Noted.labels[n.kind] ? { label: Noted.labels[n.kind]! } : {},
        ...Noted.drawn(n) ? { aim: true as const } : {} }));
    // A level gained, which the telling had marked in the Atlas's violet: a note in the Book now (OR-513).
    const levels: Item[] = exchange.lines.flatMap(l => l.levelled ? [{ label: 'A level gained',
      text: `${l.levelled.who}, level ${l.levelled.level}: ${l.levelled.hp} more hit points, and a development to spend.` }]
      : []);
    // Something seen through, and the experience it was worth: the log's and the Book's, no longer told over the place
    // (the owner, 29 November: engine updates leave the flow).
    const ended: Item[] = exchange.lines.flatMap(l => l.ended ? [{ label: 'Seen through',
      text: `${Words.upper(l.ended.what)}: ${l.ended.who} ${l.ended.gain} ${l.ended.amount} experience.` }] : []);
    return [...aims, ...notes, ...ended, ...levels].filter(i => !seen.has(i.text) && (seen.add(i.text), true));
  }
  // The page the aims are kept on opened (AsideAim.opens): what was unread is read there, and the pip goes. Before there
  // is a journal it is the character's sheet, whose opening had left the pip lit for good.
  static read(app: ReaderApp, view: View) {
    const kept = Surfaces.has(app.state.frame?.screen, 'the_journal') ? 'journal' : 'company';
    if (view === kept && app.state.news?.length) { app.setState({ reading: app.state.news, news: [] }); }
  }
  // What the aside's aim carries while anything is unread: a pip in ivory, or none; never a count, never a pip of the
  // Atlas's tones (the owner, 25 November, OR-513: "just a pip or not, no counter"). What is written down is no
  // opportunity to act (the owner's trust contracts, 18 November, D: the Book's blue or violet pip had read as a
  // promise like the lenses' beside it).
  static Pip({ app }: { app: ReaderApp }) {
    const news = app.state.news ?? [];
    if (!news.length) { return null; }
    return <span className="unread" role="img" aria-label="Something new in your book" />;
  }
}
