import { useRef, type ReactNode } from 'react';
import { AimSaid } from '../../../src/presentation/aim-said';
import type { Exchange, Frame } from '../../../src/creation/protocol';
import type { ToldPart } from '../../../src/frame/scene-told';
import type { ReaderApp } from '../reader-app';
import type { Travel } from '../../../src/frame/menu-model';
import { WhereTold } from '../../../src/frame/where-told';
import { Typography } from '../../../src/presentation/typography';
import { ToldLines } from '../../../src/presentation/told-lines';
import { Words } from '../../../src/presentation/words';
import { Books } from '../../../src/presentation/books';
import { Noted, type Note } from '../../../src/presentation/noted';
import { AimNear } from '../../../src/presentation/aim-near';
import { MenuModel } from '../../../src/frame/menu-model';
import { Moments } from './moments';
import { Panorama } from './panorama';
import { PageFrame } from '../page-frame';
import { Stage } from './stage';
import { Journey } from './journey';
import { Check } from './check';
import { Scrolled } from './scrolled';

// What the place says and what just happened in it, as the engine composes it (Question.told: SceneTold, OR-2413):
// coming somewhere, the way there is told, then the place, then who is about; doing something where the company
// stands, what came of it is told first, and the place, already read, steps back to its first sentence. The page
// draws each part as it is, choosing only how, and how much of a long telling its room holds.
export class Told {
  // The scene's telling, part by part, as the engine asked it at the place.
  static parts(app: ReaderApp): ToldPart[] { return app.state.frame?.question?.told ?? []; }
  // With no glance: where the company left off, the dark's note, what is under way, the way here, the place and who is
  // about, what has changed and what came of what was done, in the engine's order; what is at hand (here) under the
  // place's first paragraph. Its heading (the chapter, the place's name, where and when) is the stage's own head.
  static Place({ app, here }: { app: ReaderApp; here?: ReactNode }) {
    const s = app.state, screen = s.frame!.screen, parts = Told.parts(app);
    const lead = parts.findIndex(p => p.kind !== 'recap' && p.kind !== 'dark'), at = lead < 0 ? parts.length : lead;
    const drawn = (p: ToldPart, i: number) => <Told.Part key={i} app={app} part={p} here={here} ready={Moments.ready(screen)} />;
    return <>
      {parts.slice(0, at).map(drawn)}
      {s.pending && <Told.Working pending={{ ...s.pending, stage: s.stage }} />}
      {parts.slice(at).map((p, i) => drawn(p, at + i))}
    </>;
  }
  // One part of the telling with no glance, drawn as it is.
  static Part({ app, part: p, here, ready }: { app: ReaderApp; part: ToldPart; here?: ReactNode; ready?: string }) {
    const s = app.state;
    switch (p.kind) {
      case 'recap': return <Told.Recap recap={p} />;
      case 'dark': return <p className="dark-note">{p.text}</p>;
      case 'journey': return s.pending ? null : p.travel && s.frame?.travel ? <Journey.View travel={s.frame.travel} />
        : p.lines.length > 0 ? <div className="journey" aria-label="On the way">
          {p.lines.map((l, i) => <p key={i}><Told.Said text={l} /></p>)}</div> : null;
      case 'happened': return s.pending ? null
        : <Told.Happened exchange={p.exchange} {...p.said ? { said: true } : {}} ready={ready} app={app} />;
      case 'place': return !p.lines.length ? <>{here}</> : p.recall
        ? <><p className="recall"><Told.Said text={p.lines[0]!} /></p>{here}</>
        : <div className="establish"><p><Told.Sure sure={p.sure} text={p.lines[0]!} /><Told.Said text={p.lines[0]!} /></p>{here}
          {p.lines.slice(1).map((l, i) => <p key={i}><Told.Sure sure={p.sure} text={l} /><Told.Said text={l} /></p>)}</div>;
      case 'presence': return <Told.Presence lines={p.lines} quiet={!!p.quiet} />;
      case 'changed': return <Told.Changed lines={p.lines} />;
      case 'asked': return s.pending ? null : <Told.Asked text={p.text} />;
      default: return null;
    }
  }
  // What a grave act chosen once asks before it is done (SceneTold.asking), brought into view (Scrolled.useEnd).
  static Asked({ text }: { text: string }) {
    return <p className="asked-said" data-id="asked" data-newest="" role="alert">{Typography.curl(text)}</p>;
  }
  // What has changed since the company was last here.
  static Changed({ lines }: { lines: string[] }) {
    return <div className="changed">
      <p className="label">Since you were last here</p>
      {lines.map((l, i) => <p key={i}><Told.Said text={l} /></p>)}
    </div>;
  }
  // The mark beside a line the company is sure of, as the engine's telling names it (ToldPart's sure, from Leaf.sure:
  // OR-4913): the Atlas's fourth mark, a small still square of its deep blue in the margin (OR-4916), never on the
  // words, which are the ink of every line.
  static Sure({ sure, text }: { sure: readonly string[] | undefined; text: string }) {
    return sure?.includes(text) ? <span className="sure-mark" role="img" aria-label="sure" /> : null;
  }
  // Words as the author set them: curled, and a run marked *so* in italics (Typography.spans), its stars gone; a plain
  // client gives the words alone (Typography.plain).
  static Said({ text }: { text: string }) {
    // (A piece after a stressed word that begins with an apostrophe closes it: *Anselm*'s.)
    const word = (t: string, i: number) => i > 0 && t.startsWith("'") ? `’${Typography.curl(t.slice(1))}` : Typography.curl(t);
    // A wikilink a link into the encyclopedia's entry, in the words' own ink (Told.Link).
    return <>{Typography.spans(text).map((r, i) => r.link ? <Told.Link key={i} id={r.link} label={word(r.text, 0)} />
      : r.stressed ? <em key={i}>{word(r.text, 0)}</em> : word(r.text, i))}</>;
  }
  // An encyclopedia link from within told words (`[[label|Entry]]`, resolved as the script was lowered): opens the
  // entry apart, as the book's other ways in do; ink, underlined with a hair, never a hue.
  // One that begins with # is the page's own (AimSaid.link): the aside, at the aim it tells of.
  static Link({ id, label }: { id: string; label: string }) {
    if (id.startsWith('#')) { return <a className="wikilink" href={id}>{label}</a>; }
    return <a className="wikilink" href={Books.entry(id)} target="_blank" rel="noopener">{label}</a>;
  }
  // The place's name over what is told of it, and the chapter it opens, on the page that opens it. Where it stands, the
  // day, the coin and the food are the menu's (PartyAside), each said once (OR-13798, DR-631).
  static Name({ frame }: { frame: Frame }) {
    const heading = frame.leaf.heading, said = WhereTold.heading(frame.leaf);
    return <header className="place-name" {...PageFrame.slot('header')}>
      {heading && <p className={`chapter kind-${heading.kind}`}>{Typography.curl(said!)}</p>}
      <h1 className="place" data-id="place">{Typography.curl(Words.upper(frame.screen.place.name))}</h1></header>;
  }
  // The map's own head: the chapter, the place's name, and where and when.
  static Heading({ frame, app }: { frame: Frame; app?: ReaderApp }) {
    const heading = frame.leaf.heading, said = WhereTold.heading(frame.leaf);
    return <>
      {heading && <p className={`chapter kind-${heading.kind}`}>{Typography.curl(said!)}</p>}
      <h1 className="place" data-id="place">{Typography.curl(Words.upper(frame.screen.place.name))}</h1>
      <Stage.When frame={frame} {...app ? { app } : {}} />
      <Stage.Purse screen={frame.screen} />
      <Stage.Aim screen={frame.screen} />
    </>;
  }
  // Where the company left off, taken up again: what it is about, and the last thing it did.
  static Recap({ recap }: { recap: Extract<ToldPart, { kind: 'recap' }> }) {
    return (
      <div className="recap" aria-label="Where you left off">
        <p className="label">Where you left off</p>
        {recap.aim && <p>{Typography.curl(recap.aim)}</p>}
        {recap.last && <p className="last"><span className="at">{recap.last.at}</span> {Typography.curl(
          recap.last.line)}</p>}
      </div>
    );
  }
  // brief: a lens on (Go, Look, Wait), whose acts want the room: the place by its first paragraph alone, the rest of
  // it there again when the lens is put away. The place's lines are the engine's, within its budget, at every width:
  // a phone had held back all but the first, and the bought loft's own line was told at 1280 alone (OR-7795).
  // How many sentences a turn tells here: the engine's budget (ToldLines, three), at every width. A phone had cut it
  // to two, a client's own trim of the engine's telling (OR-7797, as OR-7795 for the setting): one projection.
  static room(): number { return ToldLines.sentences; }
  // The place at rest, as the engine tells it (a setting part): its lines, who and what is about, and, looked about
  // (the Look lens), the place whole, what its glance holds back the perception lens's, never a fold to open (the
  // owner, 17 November: "a raw unfold details prompt … should be forbidden").
  static Setting({ app, part: p, brief }: { app: ReaderApp; part: Extract<ToldPart, { kind: 'setting' }>;
    brief?: boolean }) {
    const looking = app.state.exploring === 'look';
    return <div className="setting" data-region="setting" data-held={p.held.length || undefined}>
      {(brief && !looking ? p.lines.slice(0, 1) : p.lines).map((l, i) =>
        <p key={i} className={i ? undefined : 'lead'}><Told.Sure sure={p.sure} text={l} /><Told.Said text={l} /></p>)}
      {!brief && <Told.Presence lines={p.presence} quiet={false} />}
      {looking && p.held.map((h, i) => <p key={`h${i}`} className="held"><Told.Sure sure={p.sure} text={h} />
        <Told.Said text={h} /></p>)}
    </div>;
  }
  // Who is about, as the engine tells it (what is said beside them, and the roll their likenesses show, left out).
  static Presence({ lines, quiet }: { lines: string[]; quiet: boolean }) {
    if (!lines.length) { return null; }
    return <div className={`presence${quiet ? ' quiet' : ''}`}>
      <p>{lines.map((l, i) => <span key={i}>{i > 0 && ' '}<Told.Said text={l} /></span>)}</p>
    </div>;
  }
  // What came of something done: what the company did, when it did it where it stands, in its own words; then what
  // happened, and what it came to know or spent.
  // What can be gone to from what is seen: in a drawn country, by the map, which opens on it (the owner, 4 November:
  // no setting out from any page but the world map's); elsewhere, the journey there.
  private static going(app: ReaderApp | undefined) {
    const screen = app?.state.frame?.screen, map = !!screen && MenuModel.inside(screen);
    return [...screen?.destinations ?? [], ...screen?.roads ?? []]
      .map(d => ({ id: d.id, name: d.name, journey: map ? MenuModel.country : MenuModel.journey(d) }));
  }
  // Said where the company stands (said), it is brought into view in the column that holds it, the aims and levels it
  // gave with it (see Scrolled): they had lain under the foot of the column.
  // A fight was told on its own page, blow by blow, to how it ended: back at the place, it is not told again, nor what
  // was done to begin it; what else came of it is (the owner, 11 November late: the rats killed, "You attack the rats",
  // "The fight is won" and "The rats lie dead" had said one outcome three times). Its blows are the fight's log and
  // the Story's.
  // unsaid: on arriving, what came of it that the glance leaves to the place's More (Leaf.glanced: three sentences);
  // then a note of what was learned, the rest said to be in the Book.
  // looked: a deliberate look made, the engine's (its Look lens, as the terminal's and the runner's look): the dice told
  // with it, each as the die it came down on (Check).
  static Happened({ exchange, said, ready, app, unsaid, looked }: { exchange: Exchange; said?: boolean;
    ready?: string; app?: ReaderApp; unsaid?: string[]; looked?: boolean }) {
    // A fight held on its own page is not told over the place again; a foregone one, fought through with no page, is
    // told here: every line of it had been dropped, and a press on Attack came back to the place with nothing said, as
    // if it had left (the owner's play of 15 November, OP-03).
    const fought = exchange.tone === 'fight' && !!exchange.held, at = useRef<HTMLElement>(null);
    const echo = said && exchange.said && !fought ? Words.echo(Words.lastSaid(exchange.said)) : undefined;
    // The act said again only where nothing else tells it (the owner, 17 November, D: "a restatement of the chosen
    // action" over its own telling); said, it is one of the three sentences (ToldLines.sentences).
    const telling = exchange.lines.some(l => l.kind !== 'roll' && l.kind !== 'fight');
    const echoed = !!echo && !telling && !Words.restates(echo, exchange.lines[0]?.text), room = Told.room() - (echoed ? 1 : 0);
    const left = new Set(unsaid ?? []);
    // The outcome in prose (ToldLines, the one rule every client keeps: the blind playtest's BP-03, "1 on the die,
    // needing 11" beside a success the prose had made plain). The dice, and what is over the budget (three sentences),
    // are had by a look, the engine's, and are the engine's log's, the Book's Story, whole: never a fold or a toggle of
    // the page's own (OR-2081; the owner, 17 November: "a raw unfold details prompt … should be forbidden"; the page
    // invents no controls).
    const lines = ToldLines.said(exchange.lines, looked ?? app?.state.exploring === 'look', room);
    const moments = Moments.of(lines.filter(l => !left.has(l.text))), { sights, ended, levels } = moments;
    // Each a paragraph, what tells one thing run on in it (ToldLines.paragraphs).
    const [plain, rest] = [moments.plain, moments.rest].map(ls => ToldLines.paragraphs(fought
      ? ls.filter(l => l.kind !== 'fight') : ls));
    // Its notes by their kind (AR-05), the aims among them said from the aims themselves (one folded into another is
    // something known of it: see folded): here only whether there is anything to tell at all.
    const notes = Told.folded(app, Panorama.unsaid(exchange.noted ?? [], sights))
      .filter(n => !exchange.aims?.length || !Noted.aim(n));
    Scrolled.useNewest(at, exchange, !!said);
    if (fought && !plain!.length && !rest!.length && !sights.length && !ended && !levels.length && !notes.length) {
      return null;
    }
    return (
      <section ref={at} className={`happened tone-${exchange.tone}`} data-id="response" data-newest={said || undefined}
        aria-live="polite">
        {echoed && <p className="you">{Typography.curl(echo)}</p>}
        {plain!.map((l, i) => Check.of(l, i)
          ?? <p key={i} className={l.kind}><Told.Said text={l.text} /></p>)}
        {sights.length > 0 && <Panorama.View sights={sights} going={Told.going(app)} choose={app && (c => app.choose(c))}
          onMap={!!app?.state.frame && MenuModel.inside(app.state.frame.screen)} />}
        {rest!.map((l, i) => Check.of(l, `r${i}`)
          ?? <p key={`r${i}`} className={l.kind}><Told.Said text={l.text} /></p>)}
        {ended && <Moments.SeenThrough ended={ended} ready={ready} />}
        {levels.length > 0 && <Moments.Levelled levels={levels} />}
        {/* What is known now and the aims taken up are the Book's news, not told here (see News). */}
      </section>
    );
  }
  // A place's own aim folded into an aim held for it is something known of where that aim leads, not an aim to follow
  // beside it (see Undertakings.folded): known by the note's aim, never by its words (AR-05).
  static folded(app: ReaderApp | undefined, notes: Note[]): Note[] {
    const folds = new Set((app?.state.frame?.screen.aims ?? []).flatMap(a => a.folds ?? []));
    return notes.map(n => n.kind === 'aim' && !!n.aim && folds.has(n.aim) ? { ...n, kind: 'learned' } : n);
  }
  // Several aims taken up at once (a notice of three jobs) are one note, a line each, not a block each (the
  // product-design review's PD-11: three quest paragraphs in the town's telling).
  // Those further off than the town the company is in are counted, not listed (see AimNear).
  // One aim is said whole; several by their first words.
  static Aims({ app, aims }: { app?: ReaderApp; aims: { id: string; text: string; now?: true }[] }) {
    const screen = app?.state.frame?.screen;
    const near = aims.filter(a => !screen || AimNear.near(screen, a)), far = aims.length - near.length;
    return <li className="learned aims-many"><span className="label">{near.length === 1 ? near[0]!.now ? 'The aim now'
      : 'A new aim' : near.length ? `${near.length} new aims` : 'Noted'}</span>
      <ul>{near.map(a => <li key={a.id}>{Typography.curl(near.length > 1 ? Told.title(a.text) : a.text)}
</li>)}
        {far > 0 && <li className="far">{far === 1 ? 'One thing further off, in your notes.'
          : `${far} things further off, in your notes.`}</li>}</ul></li>;
  }
  // Several aims come at once are each said by their first words, to the first pause ("Clear the rats' nest"; "The
  // old ways under Millholm go on past the corn-store's cellar"); each is whole in the Book (the owner, 11 November
  // late: two aims had come as a block of their whole paragraphs over the place).
  static title(aim: string): string { return AimSaid.title(aim); }
  // Something under way: said at once, in the player's words; a journey says where it goes and how long it is.
  static Working({ pending }: { pending: { said: string; travel?: Travel; stage?: string } }) {
    const t = pending.travel;
    const span = t ? t.minutes >= 60 ? `${Math.round(t.minutes / 6) / 10} hours` : `${t.minutes} minute${t.minutes === 1 ? '' : 's'}` : '';
    return (
      <section className="happened working" aria-live="polite">
        <p className="you">{Typography.curl(Words.echo(Words.lastSaid(pending.said)))}</p>
        {t && <p>By {Typography.curl(t.way)}, {span}.</p>}
        {pending.stage && <p>{pending.stage}.</p>}
      </section>
    );
  }
}
