import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Glyphs } from '../creation/glyphs';
import { DigitSettle } from '../digit-settle';
import type { Talk } from '../../../src/presentation/attending';
import type { Choice } from '../../../src/presentation/choice-list';
import { ChoicePrice } from '../../../src/presentation/choice-price';
import type { ReaderApp } from '../reader-app';
import { TalkLines, type TalkLine } from '../../../src/frame/talk-lines';
import { Typography } from '../../../src/presentation/typography';
import { RecruitSaid } from '../../../src/presentation/recruit-said';
import { Words } from '../../../src/presentation/words';
import { Act, type Draw } from './act';
import { Moments } from './moments';
import { Told } from './told';
import { TalkFocus } from '../../../src/presentation/talk-focus';
import { MenuTree } from '../../../src/frame/menu-tree';
import { TalkQuestion, type TalkAsked } from '../../../src/frame/talk-question';
import { TradeQuestion } from '../../../src/frame/trade-question';
import { Guidance } from '../guidance';
import { Pip } from './pip';
import { Fold, type Leaf } from '../../../src/presentation/fold';
import { RowAside } from './row-aside';
import { ChoiceRow } from './choice-row';
import { RowDepths } from './row-depths';
import { SecondLook } from './second-look';
import { SceneSurface } from './scene-surface';
import { Scenery } from '../../../src/ui/scenery';
import { PageAway } from './page-away';
import { TalkScroll } from './talk-scroll';
import { Scrolled } from './scrolled';
import type { Depth } from '../../../src/frame/row-depth';
import { PageFrame } from '../page-frame';
import type { Promoted } from '../../../src/presentation/glance-types';

// Speaking with someone. Their painting, large, with their name on it; beside it the conversation: what they were
// doing when you came over, what they said to you and you to them, in order, and what you came to know, which scrolls
// when it is long; and held under it, what you might say next, numbered, and the way on from it, never scrolled away
// (an instrumented session spent four of its ten scrolls reaching "Take your leave": the play-structure
// investigation's PT-42). Nothing else on the stage: the place is where you left it.
export class TalkStage {
  // at: the page of its topics to draw where it is not the one the engine's question is on (a census reads each page
  // as the page draws it): the question asked again at that page.
  // Everything drawn is the engine's question (OR-1451: MenuTree.question, the frame's): what has passed, what has
  // been asked, the page of what can be said, the wares open; the page keeps none of it, and turning the page, Trade
  // and Back are its rows, done as any act is (focus:…).
  static View({ app, talk, at }: { app: ReaderApp; talk: Talk; at?: number }) {
    // The numbered replies seen as they are drawn, so that a digit pressed as they change is refused (DigitSettle).
    useLayoutEffect(() => { DigitSettle.seen(DigitSettle.drawn()); });
    const s = app.state, frame = s.frame!, who = talk.subject, draw = Act.draw(app), q = TalkStage.question(app, talk, at);
    // A name begins with a capital where it heads the page ("The wagoner", not "the wagoner": the owner, 7 November).
    // What they are in as few words as say it, before its first comma ("Keeper of the store at Mossrest", and not all he
    // sells and buys): the rest is the book's to say.
    const name = Words.upper(Words.short(who.name)), role = who.note && Words.role(who.note);
    // What the aim followed asks of them is drawn in its gold, as their likeness is (the owner, 8 November): the
    // glance's own next step (Emphasis.within), never a reply whose words echo the aim's (M21's PL-15); each reply as
    // what the glance found in it, and only that (the question's marks: Attest.reply), as it stands now.
    const gilded = Guidance.shown(app);
    const spent = (c: Choice) => q.asked.includes(c.id) || !!c.again;
    const drawn = (c: Choice) => q.marks[c.id] ?? [], row = (id: string) => q.rows.find(r => r.id === id);
    // Asking them to go on, where their turn left more to say (SpeechOwed), is the first row, before any answer.
    const o = q.owed ? 1 : 0, opened = new Set(q.opened), a = o + q.answers.length, trade = row(TalkQuestion.trade);
    const more = row(q.trading ? TradeQuestion.more : TalkQuestion.more);
    const back = row(TradeQuestion.back.id);
    const backMark = back && Fold.mark(drawn(back), gilded);
    const leave = row(talk.leave.id), leaveMark = Fold.mark(drawn(talk.leave), gilded);
    // The page turned (a talk's Something else…, a trade's other side), marked by the fold of what it turns to.
    const turned = more && <li className="more-talk"><ChoiceRow.Button data={{ action: 'more-talk' }}
      onClick={() => app.choose(more)} {...ChoiceRow.mark(Fold.mark(drawn(more), gilded))}
      label={more.label} aside={more.note} /></li>;
    // The way on from the talk, at the place, where the page has a row to spare (TalkOnward): a row as the others are.
    const on = q.trading ? undefined : q.onward, onMark = on && Fold.mark(drawn(on), gilded), before = a + q.shown.length;
    // Four acts in view (the owner's ruling 2): any answer owed, then what can be said and Trade, a page at a time, and
    // the way on; each row's key is its place, 1 to 4. The turn to the place's own rows is the × in the corner, on
    // every page (PageAway; the owner, 17 December, DR-332), and Escape: a row only where there is nothing else to say
    // or do.
    return (
      <PageFrame.View kind="talk" className="talk" body="dialogue" apart
        background={<TalkStage.Sitter app={app} />}
        header={<TalkStage.Speaker app={app} name={name} role={role} />}
        narrative={<TalkStage.Lines lines={q.lines} pending={s.pending?.said} ready={Moments.ready(frame.screen)} app={app} />}
        menu={<div className="answer">
            <PageAway.View app={app} />
            <div className="choosing">
              {q.trading ? <TalkStage.Trading app={app} q={q} draw={draw} /> : <>
                {who.recruit && <TalkStage.Recruit recruit={who.recruit} coin={frame.screen.purse.coin} />}
                {/* A question put to the company is answered first, by its answers (Low Water's 5, the Liberty of the
                    Ice's 10: three answers to Callow's question had stood among the rest, as topics). */}
                {q.owed && <ol className="replies owed" aria-label="Hear them out"><TalkStage.Reply choice={q.owed}
                  draw={draw} number={1} /></ol>}
                {q.answers.length > 0 && <><p className="answering">Your answer</p>
                  <ol className="replies answers" aria-label="Your answer">{q.answers.map((c, i) => <TalkStage.Reply
                    key={c.id} choice={c} draw={draw} number={o + i + 1} leaves={drawn(c)} gilded={gilded}
                    depth={q.depths?.[c.id]} />)}</ol></>}
                {/* Trade in the aim's gold where what the aim asks of them is had in trade (a sale, to the debtor home
                    with what would fetch coin: Mission 20). */}
                <TalkStage.Topics draw={draw} name={name} shown={q.shown} first={a + 1} spent={spent} opened={opened}
                  depths={q.depths}
                  gilded={gilded} drawn={drawn} paying={frame.screen.paying} trade={trade && <TalkStage.ToTrade app={app}
                    row={trade} leaves={drawn(trade)} gilded={gilded} />} />
              </>}
            </div>
            {/* Always in view at the foot (round 5: under the fade at a long counter, half there): the way on, the page
                turned, and going back from the trade, or taking your leave, where that is a row. */}
            <ol className="leave replies">
              {/* Each marked by the engine's question as the Spectrum's are (TalkQuestion.marks: Back by what is to be said
                  beside the trade, the leave by the aim's step beyond the talk, OR-7363), never neutral by the page. */}
              {/* While trading, the turn to the trade's other side before going back, where that is a row (it is the × in
                  the corner else: PageAway, OR-13456); in a talk the leave, then the page turned below the acts, which run 1 to 4
                  without a gap (M22's review: 1, 2, 3, the pager, 4). Each marked by the fold of what it turns to
                  (AT-07 §5 step 3): the other side of the trade, and the topics not in view. */}
              {on && <li className={`way-on${onMark?.tone ? ' marked' : ''}`}><ChoiceRow.Act choice={on} draw={draw}
                number={before + 1} {...ChoiceRow.mark(onMark)} label={on.label} /></li>}
              {q.trading && turned}
              {q.trading && back ? <li className={backMark?.tone ? 'marked' : undefined}><ChoiceRow.Button
                data={{ action: back.id }} onClick={() => app.choose(back)} {...ChoiceRow.mark(backMark)} label={back.label} />
              </li>
                : leave && <li className={leaveMark?.tone ? 'marked' : undefined}><ChoiceRow.Act choice={leave} draw={draw}
                  number={before + (on ? 2 : 1)} {...ChoiceRow.mark(leaveMark)} label={leave.label} /></li>}
              {!q.trading && turned}
              {/* What a considered row says, in its reserved line at the foot (OR-2557). */}
              <SecondLook.Line app={app} />
            </ol>
          </div>} />
    );
  }
  // The engine's question of the talk drawn (the frame's), or asked again at another page of it for a census.
  static question(app: ReaderApp, talk: Talk, at?: number): TalkAsked {
    const frame = app.state.frame!, asked = frame.question?.talk;
    if (asked && asked.talk.subject.id === talk.subject.id && at === undefined) { return asked; }
    const focus = { kind: 'talk' as const, with: talk.subject.id, page: at ?? 0, trading: false };
    return MenuTree.question(frame, focus).talk!;
  }
  // An act as it was led with, but for the aim's gold, which is the aim's next step as it is now.
  static ungilded(a: Promoted): Promoted {
    const rest = Object.fromEntries(Object.entries(a).filter(([k]) => k !== 'continues')) as Promoted;
    return { ...rest, ...a.inside
      ? { inside: a.inside.map(x => ({ ...x, aspects: x.aspects.filter(y => y !== 'undertaking') })) } : {} };
  }
  // Trade, drawn as what the glance found among what is had of them for coin (a bed for the night, what the aim waits
  // on to be sold: Mission 20).
  static ToTrade({ app, row, leaves, gilded }: { app: ReaderApp; row: Choice; leaves: Leaf[]; gilded: boolean }) {
    const indicator = Fold.mark(leaves, gilded);
    // A row like the questions, the width of them all (the owner, 16 November: an action is a full-width row), among
    // them, its line marked as theirs are: unmarked, its colour had never been drawn (OR-11188; talk.css li.marked).
    return <li className={`to-trade${indicator?.tone ? ' marked' : ''}`}>
      <ChoiceRow.Button className={indicator?.tone === 'gold' ? 'aimed' : ''}
        data={{ action: 'trade', aspects: TalkStage.aspects(leaves) || undefined }} onClick={() => app.choose(row)}
        label={row.label} {...indicator?.tone ? { indicator } : {}} /></li>;
  }
  static aspects(leaves: readonly Leaf[] | undefined): string {
    return [...new Set((leaves ?? []).flatMap(l => l.witnesses.flatMap(w => w.aspects)))].join(' ');
  }
  // The page is the place's own (DR-527; the owner, 28 December: "ideally conversation reads as 'just' the scene page
  // with the individual interlocutor sitting presented against the normal scene background"): its painting over the
  // whole page, as the resting page has it, and whoever is spoken with set in it, left of what is said. One of the talk
  // page's own sitters, cut out of the black they were painted on, stands in it (OR-8557); a painting of someone who
  // could be them is hung in it, its edges let go into the place, with who painted it as far as the painting says.
  // A painting that cannot be had (images refused, or the page offline) leaves the plate, as one that does not fit: the
  // Bushweald play without images found a black slab, a broken picture and its painter's credit.
  // Nothing is set over the likeness (OR-1088, OR-1092, the owner, 26 November: the page had borrowed its composition
  // from the portraits, its name set large over them, and broke without one, and over a light-ground portrait).
  // Unpainted, a plate stands in the place, as a book's are (the people's emblem, or anyone's, inked in a ruled frame
  // of a portrait's proportion), so that the page composes the same with or without a likeness: never a hole, never a
  // name alone (the owner, 5 and 7 November). One who would be painted, and has no painting left that is theirs (a
  // child, OR-12900: TargetRow.faceless), is spoken with over the place with nobody in it, as the Spectrum's page is.
  static Sitter({ app }: { app: ReaderApp }) {
    const given = app.menu.talk!.subject.portrait, [failed, fail] = useState<string[]>([]);
    const src = [given?.cut, given?.large].find(p => p && !failed.includes(p)), portrait = src ? given : undefined;
    const screen = app.state.frame!.screen, cut = !!src && src === given?.cut;
    if (!portrait && app.menu.talk!.subject.faceless && Scenery.seen(screen)) {
      return <div className="sitter nobody"><SceneSurface.Painted screen={screen} /></div>;
    }
    return (
      <div className={`sitter${portrait ? '' : ' unpainted'}${cut ? ' in-place' : portrait ? ' hung' : ''}`}>
        <SceneSurface.Painted screen={screen} />
        {portrait && <img src={src} alt="" decoding="async" onError={() => fail([...failed, src!])}
          style={{ objectPosition: `50% ${cut ? portrait.focus - 8 : portrait.focus}%` }} />}
        {/* Credited where the painter is known; nothing said where not ("Painter unrecorded" read as a defect). */}
        {portrait?.credit && <p className="credit">{portrait.credit}</p>}
        {!portrait && <figure className="plate" aria-hidden="true">
          <Glyphs.View id={Glyphs.met(app.menu.talk!.subject)} className="sitter-emblem" /></figure>}
      </div>
    );
  }
  // Who is spoken with heads the page where a place's name heads its own (DR-527, in place of OR-11373's card on the
  // line between likeness and words, which the owner would not have drawn: 28 December): on the same ground, at the
  // same corner, their name and what they are. It is out of the reading, whose first words are the first thing in it
  // (the owner, 25 December); where and when are the place's, a turn away, and the aside's. With no painting on a
  // narrow screen, their emblem is small beside the name, the plate's.
  static Speaker({ app, name, role }: { app: ReaderApp; name: string; role?: string }) {
    return (
      <header className="speaker">
        {!app.menu.talk!.subject.portrait && <Glyphs.View id={Glyphs.met(app.menu.talk!.subject)} className="seal" />}
        <div className="said-of">
          <h1 className="n">{Typography.curl(name)}</h1>
          {role && <p className="r">{Typography.curl(role)}</p>}
        </div>
      </header>
    );
  }
  // What has passed between you, newest last. The talk opens at its first words (OR-11372), and each answer comes into
  // view from its own first words with what can be said to it (TalkScroll.settle): the page scrolls, not a box of its
  // own (OR-149).
  static Lines({ lines, pending, ready, app }: { lines: TalkLine[]; pending?: string; ready?: string; app?: ReaderApp }) {
    const end = useRef<HTMLDivElement>(null), answer = useRef<HTMLParagraphElement>(null), opened = useRef(false);
    // The answer is what was said since you last spoke. The talk is opening until you have said anything, or where it
    // comes with the first thing you say to them already said (a question asked by the row that turned to them).
    const from = lines.map(l => l.kind).lastIndexOf('you');
    const said = lines.findIndex((l, i) => i > from && ['speech', 'telling', 'event'].includes(l.kind));
    const replied = said < 0 ? from : said;
    useLayoutEffect(() => {
      const first = end.current?.parentElement?.querySelector<HTMLElement>('.line');
      const opens = from < 0 || !opened.current && !lines.slice(0, from).some(l => l.kind === 'you');
      opened.current = true;
      TalkScroll.settle(end.current, pending ? undefined : answer.current ?? first, opens);
    }, [lines.length, pending, from]);
    Scrolled.useCueAbout(end, '.dialogue, .talk', `${lines.length}:${pending ?? ''}`);
    // The whole of it, one page (OR-149): nothing folded away above (the fold of what was said before, "Said
    // before…", had been drawn for none since; it is gone: OR-2081).
    const line = (l: TalkLine, i: number) => {
      // Something seen through, or a level gained, is set apart here as on the place's page, each as the engine says
      // the line is (AR-05). A check's dice are never a line of what was said: the engine leaves them to its log
      // (TalkLines.lines; OR-2081), and the page draws no fold of its own for them.
      const { ended, levelled } = l;
      // Things learned together are one "You know now", a line each: four of them, each under its own label, had
      // filled the room for talk, and only the first label was in view (Mission 20's fourth round, E 34).
      // By what the label says, given or not: notes from the engine carry "You know now" as theirs (round 5's three).
      const heading = TalkLines.heading(l, lines[i - 1], app?.state.frame?.screen);
      return ended ? <div key={i}><Moments.SeenThrough ended={ended} ready={ready} /></div>
        : levelled ? <Moments.Levelled key={i} levels={[levelled]} />
        : l.roll || l.kind === 'roll' ? null
        : l.kind === 'learned' || l.kind === 'aim'
          ? <p key={i} className={`line learned ${l.kind}${heading ? '' : ' more'}`}>
            {heading && <b>{heading}</b>}
            <Told.Said text={l.text} /></p>
          : <p key={i} ref={i === replied ? answer : undefined} className={`line ${l.kind}`}>
            <Told.Said text={l.text} /></p>;
    };
    return (
      <div className="lines" aria-live="polite">
        {lines.map((l, i) => line(l, i))}
        {pending && <p className="line you waiting">{Typography.curl(Words.echo(Words.lastSaid(pending)))}</p>}
        <div ref={end} />
      </div>
    );
  }
  // Someone who would join you, as they would come: what they are and ask, how they fight, their qualities, skills
  // and what they can do (the cold playtest could not see what a recruit could do until they had joined), as a card
  // of a few lines: in full it had filled the middle of the conversation (the play-structure investigation's PT-12),
  // and folded it was a web page's disclosure (the owner's interim report).
  static Recruit({ recruit: r, coin }: { recruit: NonNullable<Talk['subject']['recruit']>; coin: number }) {
    return (
      <section className="recruit" aria-label="What they would bring">
        <p className="summary">{Typography.curl(Words.upper(RecruitSaid.summary(r, coin)))}</p>
        {r.sheet.persona && <p className="like">{Typography.curl(r.sheet.persona.like)}</p>}
        <p className="bearing">{Typography.curl(RecruitSaid.fight(r) ?? '')}</p>
        {RecruitSaid.knows(r) && <p className="skills-line">{Typography.curl(RecruitSaid.knows(r)!)}</p>}
      </section>
    );
  }
  // What is had of someone for coin or work, apart from what is said (the owner, 16 November: the trade page in the menu's
  // own rows, never a table, a list that unfolds or an act that is two): the engine's trade question (TradeQuestion,
  // OR-2551), one side of it at a time, buying first (OR-8628), its entries the list the engine hints (TalkAsked.list:
  // doc/design/menu-items.md rule 10), one item however long, scrolled within its place, every entry in its order and
  // each price its row's own (Choice.priced): what is on their counter (a thing for each of the company that could take
  // it a row for each) and their services; or what they will buy of what the company carries, and what they would and
  // cannot pay for (shut); the purse said once above, and what they buy in a line; the turn to the other side and
  // Back, by the leave, are drawn at the foot.
  // Each row is marked as the question marks it (TalkAsked.marks): none had been drawn, so that the green that led to a
  // trader, and to Trade, ended at the thing it was for (the owner, 24 December).
  static Trading({ app, q, draw }: { app: ReaderApp; q: TalkAsked; draw: Draw }) {
    const coin = app.state.frame!.screen.purse.coin, { buys } = q;
    const rows = q.rows.filter(c => c.id !== TradeQuestion.back.id && c.id !== TradeQuestion.more);
    return <section className="trading" aria-label="Trade">
      <p className="label">{`You have ${coin} ${app.state.frame!.screen.purse.currency ?? 'coin'}`}</p>
      {q.refused && <p className="buys">{Typography.curl(q.refused)}</p>}
      {buys.length > 0 && <p className="buys">Buys {buys.slice(0, 4).map(b => `${b.name.toLowerCase()} (${b.price})`)
        .join(', ')}{buys.length > 4 ? ', and more' : ''}.</p>}
      <ol className="replies trade-list" data-list {...q.list ? { 'data-list-hint': q.list.id } : {}}
        aria-label={q.list?.label ?? 'Trade'}>
        {rows.map((c, i) => TalkStage.traded(c, i + 1, { draw, leaves: q.marks[c.id] ?? [], gilded: Guidance.shown(app),
          depth: q.depths?.[c.id] }))}</ol>
    </section>;
  }
  private static nothing(): void { /* a shut row does nothing */ }
  // One row of the trade: a ware with its price and how many are left (quiet beyond the purse), a shut row with why,
  // a sale or a service as what is said is drawn. Where the row has no room for what a ware is for, its price and how
  // many are left are still said, or its price (OR-12466: a phone's candle, lantern and oil had none).
  private static traded(c: Choice, n: number, at: { draw: Draw; leaves: Leaf[]; gilded: boolean;
    depth: Depth | undefined }): ReactNode {
    const { draw, leaves, gilded, depth } = at, mark = Fold.mark(leaves, gilded);
    const p = c.priced, label = Typography.curl(RowDepths.words(depth, () => c.label));
    const ware = p?.left !== undefined ? `${p.coin} coin · ${p.left > 0 ? `${p.left} left` : 'none left'}` : undefined;
    if (c.disabled && !c.command && !p?.dear) {
      return <li key={c.id}><ChoiceRow.Button shut data={{ action: 'unbought' }} onClick={TalkStage.nothing}
        label={label} aside={ware ?? Typography.curl(`${c.disabled}${p ? ` (${p.coin})` : ''}`)} /></li>;
    }
    if (!ware) { return <TalkStage.Reply key={c.id} choice={c} draw={draw} number={n} leaves={leaves} gilded={gilded}
      {...depth ? { depth } : {}} />; }
    // Beyond the purse, it is quieter and says nothing more: what the company has is said once, above.
    return <li key={c.id} className={mark?.tone ? 'marked' : undefined}><ChoiceRow.Act choice={c} draw={draw}
      quiet={!!p?.dear} number={n} label={label} {...ChoiceRow.mark(mark)}
      aside={[ware, ChoicePrice.beside(c)].filter(Boolean).join(' · ')} brief={[ware, `${p!.coin} coin`]} /></li>;
  }
  // A question already put stays to be put again, quieter, and says so; one the last answer opened is marked new.
  // What pays the company is marked green, as the likeness that has something for it is (see Owed), and said so to a
  // reader of the page alone (BP-08: its mark carries it).
  // What it is to the company is the one indicator at its left, as a led act's is (see Pip).
  // What can be said, and Trade among it, a page at a time in the rows the leave and any answer leave (see View); the
  // row that turns the page (no act) is under the leave.
  static Topics({ draw, name, shown, first, spent, opened, gilded, drawn, paying, trade, depths }: { draw: Draw;
    name: string; shown: (Choice | 'trade')[]; first: number;
    spent: (c: Choice) => boolean; opened: Set<string>; gilded: boolean; drawn: (c: Choice) => Leaf[];
    paying?: string[]; trade: ReactNode; depths?: Record<string, Depth> }) {
    return <>
      <ol className="replies" aria-label={`What you might say to ${name}`}>
        {shown.map((c, i) => c === 'trade' ? <Fragment key="trade">{trade}</Fragment>
          : <TalkStage.Reply key={c.id} choice={c} draw={draw} number={first + i} asked={spent(c)} fresh={opened.has(c.id)}
            leaves={drawn(c)} gilded={gilded} pays={TalkFocus.pays(c, paying)} depth={depths?.[c.id]} />)}</ol>
    </>;
  }
  // Who told of what is asked, and that it was asked already, beside the row's words as any row's aside is: whole, or
  // where the row has no room for it not at all (OR-11097: "· aske" on a phone), but for what it stakes, which is then
  // said in fewer words (few: RowDepths.brief). A row asked again says so itself.
  private static beside(c: Pick<Choice, 'cast' | 'again'> & { note?: string | undefined; few?: readonly string[] | undefined },
    asked?: boolean): ReactNode {
    const said = [c.note, asked && !c.again ? 'asked' : ''].filter(Boolean).join(' · ');
    const few = c.few ?? (c.cast ? [c.cast.brief] : []);
    return said && <RowAside.View brief={few.map(b => `· ${b}`)}>{`· ${Typography.curl(said)}`}</RowAside.View>;
  }
  // depth: its three depths as the engine's question holds them (OR-2223): its intent drawn on a phone, its title and
  // why on a second look.
  static Reply({ choice: c, draw, number, asked, fresh, leaves, gilded = true, pays, depth }: { choice: Choice;
    draw: Draw; number?: number; asked?: boolean; fresh?: boolean; leaves?: Leaf[]; gilded?: boolean; pays?: boolean;
    depth?: Depth }) {
    const indicator = Fold.mark(leaves ?? [], gilded), bar = indicator?.tone, aimed = bar === 'gold';
    const words = RowDepths.words(depth, () => c.label), open = SecondLook.use(draw.app);
    const seen = SecondLook.parts(open, draw.app.state.frame, c.id, { depth, drawn: words, gilded });
    return (
      <li className={[asked ? 'asked' : fresh ? 'fresh' : '', aimed ? 'aimed' : '', pays ? 'pays' : '',
        bar ? 'marked' : ''].filter(Boolean).join(' ') || undefined} data-aspects={TalkStage.aspects(leaves) || undefined}
        data-condition={Pip.condition({ spent: asked, fresh })}>
        {/* What is said beside its number, wrapping beside it: on a phone a long one had gone under its number. */}
        <ChoiceRow.Act choice={c} draw={draw} number={number}
          {...bar ? { indicator } : {}} {...seen.look ? { look: seen.look } : {}} more={seen.more}
          label={<span className="said">{Typography.curl(words)}{pays && <span className="for-you sr-only">, for you</span>}</span>}
          extra={TalkStage.beside({ ...c, note: RowDepths.beside(depth, words, c.note), few: RowDepths.brief(depth, words).brief }, asked)} />
        {c.children && draw.open.has(c.id) && <ol className="opened-list">{c.children.map(k => <TalkStage.Reply key={k.id}
          choice={k} draw={draw} />)}</ol>}
      </li>
    );
  }
}
