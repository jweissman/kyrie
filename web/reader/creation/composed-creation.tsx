import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { ReaderApp } from '../reader-app';
import type { CreationStep } from '../../../src/creation/creation-flow';
import { Typography } from '../../../src/presentation/typography';
import { PressGuard } from '../press-guard';
import { ComposedRow } from './composed-row';
import { Glyphs } from './glyphs';
import { ChoiceRow } from '../stage/choice-row';
import { PageFrame, type PageParts } from '../page-frame';

// What every step's page shares: the page's own classes and marks, its rail (back, another country, set out now) and
// what stands over it (the life so far, signed).
type Frame = Pick<PageParts, 'className' | 'attrs' | 'rail' | 'over' | 'backdrop'>;
import { ComposedOptions, type Offer } from './composed-options';
import { Observatory } from './observatory';
import { Signature } from './signature';
import { CreationCards } from './creation-cards';
import { TakeRow } from './take-row';
import { FigureCard } from './figure-card';
import { Presses, type Press } from '../../../src/presentation/press';

// Creation as one composition in the game's own grammar (the owner, 15 November): every step
// is the engine's (CreationFlow: its question, its options in its order, which is chosen), and every step is answered
// the same way: the hand or the keys consider an option (it is lit, its sentence said, the sky turned to it), and a
// press chooses it and goes on, as an act in the game does. Ancestry and calling keep their cards; the rest are rows.
// Back (Escape, or the corner) returns to a step with its choice still marked. Last, setting out, at a press as every
// row of it is (OR-169: no long presses; it had been the one act held).
export class ComposedCreation {
  static readonly folded = 4;
  static View({ app }: { app: ReaderApp }) {
    // The step the engine asks now, and the one before it (CreationState: the flow keeps where the making stands).
    const s = app.state, [more, turn] = useState(0), at = s.creation?.at ?? 'go', back = s.creation?.back;
    useEffect(() => { PressGuard.changed(); turn(0); }, [at]);
    useEffect(() => ComposedCreation.escape(() => {
      if (!app.state.creation?.back) { return false; }
      app.opening.move('back');
      return true;
    }), [app]);
    if (!s.setting || !s.catalog || !s.party[0]) { return null; }
    const steps = app.opening.steps(), ids = ComposedCreation.ids(app), i = ids.indexOf(at);
    const step = steps.find(x => x.id === at), next = () => app.opening.move('onward');
    // The page's backdrop is the engine's hint, the step's or the making's (the curtain: OR-1800), drawn by the frame.
    const hints = step?.hints ?? s.creation?.hints;
    const frame = { className: 'creation composed', attrs: { 'data-mode': 'create', 'data-page': step?.id ?? 'go' },
      backdrop: hints?.backdrop,
      // The rail is marks (the owner, M21; M22's second review, OR-42: Back, Set out now and Another country had read
      // as loose links beside the menu), each named on asking; but setting out is said in its words, as the first
      // choice of a new game says it (the owner, 19 November: "the existing 'set out now' is just an explore icon with
      // no explanation", OR-120): the scene's Go glyph had stood for it.
      rail: <nav className="creation-edge" aria-label="The choice of a life">
        {back ? <ComposedCreation.Mark id="back" action="back" label="Back" go={() => app.opening.move('back')} />
          : <ComposedCreation.Mark id="another" action="another" label="Another country" go={app.opening.another} />}
        {step && <ComposedCreation.Mark id="" action="start" label="Set out now" words go={app.opening.begin} />}
      </nav>,
      over: <Signature.View app={app} likeness={!step || step.write !== undefined} passed={step ? ids.slice(0, i) : ids} /> };
    // One page from the first step to setting out, never keyed by its step: a step's change is the same page with its
    // words changed, its root the node it was (FM-01: the page had been made again at every choice, and faded up).
    return <ComposedCreation.Step app={app} step={step} more={more} unfold={() => turn(m => m + 1)} onward={next}
      frame={frame} />;
  }
  // words: the mark is its words, not a glyph.
  static Mark({ id, action, label, words, go }: { id: string; action: string; label: string; words?: boolean;
    go: () => void }) {
    return <button type="button" className={`rail-mark edge-mark ${action}${words ? ' worded' : ''}`}
      data-control="creation-mark" data-action={action} aria-label={label} onClick={go}>
      {words ? <span className="edge-word">{label}</span> : <Glyphs.View id={id} className="rail-glyph" />}</button>;
  }
  // The flow's steps as the composition asks them, in its order: every one, how you present among them.
  static ids(app: ReaderApp): string[] { return app.opening.steps().map(x => x.id); }
  // Escape goes back a step (and is the keys' alone while it does), unless a sheet is open over the page.
  private static escape(back: () => boolean) {
    const key = (e: KeyboardEvent) => {
      // A sign drawn up in the sky is let go first (see useZoom).
      if (e.key !== 'Escape' || document.querySelector('[aria-modal="true"], .observatory.zoomed, .creation-book')) { return; }
      if (back()) { e.preventDefault(); e.stopImmediatePropagation(); }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }
  // A step, or with none left setting out (see Go). What is kept of a step (what is lit, a sign flared, a press gone
  // on) is let go when the step changes.
  // A step whose choice is consequential (CreationStep.press, OR-1975) is read at a press and taken at a hold: a press
  // on a row opens what it is (the people's page in the book, the sign drawn up in the sky, the entry beside the
  // question, or under the rows on a phone), and the row that takes it stands at that entry's foot (TakeRow).
  static Step({ app, step, more, unfold, onward, frame }: { app: ReaderApp; step?: CreationStep; more: number;
    unfold: () => void; onward: () => void; frame: Frame }) {
    // What is lit first: the choice already made where it is among those offered, else the first (M22's review: a mage's
    // "before" step had lit nothing and described Brawn, the warrior's default, which a mage is not offered).
    const offer = step ? ComposedOptions.of(step) : ComposedCreation.none;
    // Over the sky, the sign overhead as the page comes (PageHints.sky: the one chosen, else the one drawn).
    const over = step?.hints?.sky?.zenith, known = (id?: string) => offer.options.some(o => o.id === id);
    const first = (known(step?.chosen) ? step?.chosen : known(over) ? over : offer.options[0]?.id) ?? '';
    const [lit, consider] = useState(first), [flare, flared] = useState<string>(), leaving = useRef(false);
    const [shown, show] = useState(step?.id), [opened, open] = useState<string>(), narrow = ComposedCreation.useNarrow();
    useEffect(() => { ComposedCreation.focus(); }, [step?.id]);
    const choose = (id: string) => {
      if (!step) { return; }
      // At a step of many a press takes a card or lets it go, and the page stays (see CreationSpells).
      if (step.many && id !== step.cards.at(-1)?.id) { app.opening.choose(step.id, id); return; }
      if (leaving.current) { return; }
      leaving.current = true;
      // A card chosen goes on, as the engine has it (a name of the list is drawn, and borne as the list's).
      const send = () => { if (step.write !== undefined) { app.opening.drawn(id); } else { app.opening.choose(step.id, id); } };
      // The sky lights the sign taken for a moment before the page goes on; nothing else waits.
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (step.present === 'sky' && !still) { flared(id); window.setTimeout(send, ComposedCreation.flare); } else { send(); }
    };
    const look = (id: string) => { if (ComposedRow.moved()) { consider(id); } };
    const sky = step?.hints?.instrument === 'stars';
    const [zoom, row, out, draw] = ComposedCreation.useZoom(sky && !!step?.all, consider);
    const book = CreationCards.useBook(step?.id, consider);
    // Read at a press: the people's page opened, the sign drawn up, the entry opened (under the rows, on a phone).
    const read = (id: string) => {
      if (step?.present === 'cards') { book.open(id); return; }
      consider(id); open(id);
      if (sky && !narrow) { draw(id); }
      if (narrow) { ComposedCreation.reveal(); }
    };
    if (shown !== step?.id) { show(step?.id); consider(first); flared(undefined); open(undefined); leaving.current = false; out(); }
    if (!step) { return ComposedCreation.go(app, frame); }
    const held = Presses.held(step.press) ? step.press : undefined, card = step.cards.find(c => c.id === lit);
    const take = held && card && !card.shut ? <TakeRow.View press={held} id={card.id} name={card.name} take={choose} /> : undefined;
    const entry = <ComposedCreation.Entry card={card} take={take} />;
    // The sky the signs are read in (OR-1976): behind the page on a wide screen, set in it under the question on a phone.
    const instrument = (inset: boolean) => <Observatory.View signs={app.state.catalog!.signs} focus={lit}
      at={step.hints?.sky} chosen={step.chosen} flare={flare} onFocus={look} onRead={read} inset={inset}
      onTurn={id => { consider(id); open(id); }} onChoose={choose} press={step.press} whole={!!step.all}
      zoom={inset ? undefined : zoom} onOut={out} />;
    // Where the entry stands: beside the question on a wide page; over the sky, and on a phone once a row is read,
    // under the rows (on a phone there is no room beside the question).
    const under = sky || (narrow && !!held && opened === lit && step.present !== 'cards');
    return <PageFrame.View kind="creation" {...frame} body="composed-step"
      column="composed-col"
      background={sky && !narrow && <>{sky && instrument(false)}
        {zoom && <ChoiceRow.Button className="sky-out" data={{ action: 'whole-sky' }} label="All twelve"
          plain="neutral" onClick={out} />}</>}
      header={<>{step.place && <p className="step-place" data-region="step-place">
        Step {step.place.at} of {step.place.of}</p>}
        <h1 className="ask">{Typography.curl(step.ask)}</h1>
        {sky && narrow && <div className="sky-window" data-region="sky">{instrument(true)}</div>}{step.present === 'cards'
          ? <CreationCards.Beside step={step} offer={offer} lit={lit} book={book} look={look} choose={choose} />
          : !under && !narrow && entry}</>}
      narrative={<p className="consider" aria-live="polite">{Typography.curl(offer.say(lit))}</p>}
      menu={<ComposedCreation.Options committed={app.state.waiting} offer={offer} more={more} unfold={unfold} chosen={step.chosen} lit={lit}
        {...step.many ? { picked: step.picked ?? [], learn: step.cards.at(-1)?.id } : {}}
        consider={row} choose={choose} read={read} press={step.press} list={step.present === 'list' || (sky && !!step.all)}
        after={<><ComposedCreation.Own app={app} step={step} onward={onward} />{under && entry}
          {step.how && <p className="composed-how" role="note">{Typography.curl(step.how)}</p>}</>} />} />;
  }
  // On a phone, the entry a press has opened brought into view under the rows, once it is drawn.
  static reveal() {
    requestAnimationFrame(() => document.querySelector('.composed-rows > [data-region="entry"]')
      ?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  }
  // Whether the page is upright or narrow, where the entry has no room beside the question (creation.css).
  static useNarrow(): boolean {
    const query = '(orientation: portrait), (max-width: 899px)';
    const [narrow, set] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches);
    useEffect(() => {
      const q = matchMedia(query), changed = () => set(q.matches);
      q.addEventListener('change', changed);
      return () => q.removeEventListener('change', changed);
    }, []);
    return narrow;
  }
  static readonly flare = 340;
  // The sky drawn up to the sign whose row the hand or the keys are on, and let go back to the whole wheel when no row
  // has been under the hand, or reached by the keys, for a few seconds (the owner, 18 November, OR-78: "we can zoom back
  // out if we spend a few seconds not hovering over any option"). A touch considers a row as a hover does. Only the rows
  // draw it up: the hand over the sky itself lights a sign where it stands. And back out at once, on asking (the owner,
  // 18 November, OR-89: "it's not obvious how to zoom back out to the cycle"): All twelve, beside the sign drawn up; a
  // touch on the open sky; or Escape, which goes back a step only once the wheel is whole.
  // draw: drawn up at once, as a press reading a sign does (OR-1975), not after the rest a hand's coming waits.
  static useZoom(sky: boolean, consider: (id: string) => void): [string | undefined, (id: string) => void, () => void,
    (id: string) => void] {
    const [zoom, zoomed] = useState<string>(), timer = useRef(0), keys = useRef(false), moved = useRef(false);
    const over = useRef(false), drawn = useRef<string | undefined>(undefined), rest = useRef(0);
    drawn.current = zoom;
    const out = () => { window.clearTimeout(timer.current); zoomed(undefined); };
    // Escape while a sign is drawn up lets the wheel go, and only that (see ComposedCreation.escape).
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !drawn.current) { return; }
      e.preventDefault(); e.stopImmediatePropagation(); out();
    };
    // Whether the keys moved last (a row they are on holds the sky), or the hand (only a row under it does); and whether
    // either has moved at all since the page came: the row lit as it comes is not a row gone to, and the wheel stays whole.
    useEffect(() => {
      const key = () => { keys.current = true; moved.current = true; };
      const hand = (e: PointerEvent) => { keys.current = false; moved.current = true;
        // A mouse over the rows holds the sky; a touch, which has no hover, never does.
        over.current = e.pointerType === 'mouse' && e.target instanceof Element && !!e.target.closest('.composed-rows'); };
      window.addEventListener('keydown', key, true);
      window.addEventListener('keydown', escape, true);
      window.addEventListener('pointermove', hand, true);
      window.addEventListener('pointerdown', hand, true);
      return () => { window.clearTimeout(timer.current); window.removeEventListener('keydown', key, true);
        window.removeEventListener('keydown', escape, true);
        window.removeEventListener('pointermove', hand, true); window.removeEventListener('pointerdown', hand, true); };
    }, []);
    // Come to the sky or gone from it, the wheel is whole and nothing has moved yet: the keys that brought the page
    // (Escape back from the calling, Enter on from how you present) are no row gone to, and a sign drawn up as the
    // page went on (its rest's timer still running) is not kept for coming back. Either had left the sign drawn up on
    // coming back, and the next Escape only let it go (OR-874: test/naming-browser's back, one run in three).
    useEffect(() => {
      moved.current = false; keys.current = false;
      window.clearTimeout(rest.current); window.clearTimeout(timer.current); zoomed(undefined);
    }, [sky]);
    const idle = () => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        const rows = document.querySelector('.composed-rows');
        const held = over.current || (keys.current && !!rows?.contains(document.activeElement));
        if (held) { idle(); } else { zoomed(undefined); }
      }, ComposedCreation.idle);
    };
    // Drawn up only once the hand or the keys rest on a row a moment: passing over the rows had begun a zoom at each,
    // the sky lurching from one to the next (OR-96).
    const drawUp = (id: string) => {
      window.clearTimeout(rest.current);
      rest.current = window.setTimeout(() => { zoomed(id); idle(); }, ComposedCreation.rest);
    };
    const draw = (id: string) => { window.clearTimeout(rest.current); if (sky) { moved.current = true; zoomed(id); idle(); } };
    return [zoom, (id: string) => { consider(id); if (sky && moved.current) { drawUp(id); } }, out, draw];
  }
  static readonly rest = 140;
  static readonly idle = 3000;
  // picked: at a step of many, those taken: each a press that takes or lets go, its last card (learn) going on.
  // press: how the step's rows are taken (CreationStep.press), read: what a press does where a hold takes them.
  static Options({ offer, more, unfold, chosen, lit, consider, choose, read, press, after, list, committed, picked,
    learn }: { committed?: string; offer: Offer; more: number; unfold: () => void; chosen?: string; lit: string;
    consider: (id: string) => void; choose: (id: string) => void; read?: (id: string) => void; press?: Press;
    after?: ReactNode; list?: boolean; picked?: string[]; learn?: string }) {
    // Folded, More… is the fourth row (the owner, 17 November: never more than four in view).
    const all = offer.options, per = !offer.all && all.length > ComposedCreation.folded ? ComposedCreation.folded - 1
      : ComposedCreation.folded;
    // Never more than four at once, cards or rows (the owner, 15 and 16 November: four in the foreground, the rest a page
    // on, never unfolded): a row turns the page, and the pages go round.
    // Opened on the page that holds what is lit (the choice already made, carried from another life), so that what is
    // told above the rows is of a row in view (M22's third review, OR-25/50: a mage's page had told of Arms, on a page
    // not shown, with no row lit).
    const at = all.findIndex(o => o.id === chosen), from = at >= per ? Math.floor(at / per) : 0;
    const pages = Math.ceil(all.length / per), folds = !offer.all && all.length > per, page = (more + from) % Math.max(1, pages);
    const shown = !folds ? all : all.slice(page * per, page * per + per);
    const rest = !folds ? [] : [<ComposedRow.View key="more" option={{ id: 'more', name: 'More…',
      aside: `${page + 1} of ${pages}` }} onConsider={() => undefined} onChoose={unfold} />];
    const Drawn = offer.figures ? FigureCard.View : ComposedRow.View;
    const rows = shown.map((o, k) => <Drawn key={o.id} option={o} n={k < 9 ? k + 1 : undefined}
      chosen={chosen === o.id || !!picked?.includes(o.id)} lit={lit === o.id} taken={committed === o.id}
      onConsider={consider} {...read ? { onRead: read } : {}} {...press ? { press } : {}}
      onChoose={id => choose(id)} />);
    // A list is one of the four, its options set close together in it (creation's one dense menu: a people's names);
    // the row that learns a hand stands under it, the step's one way on.
    return (
      <div className={`composed-rows${shown.length > 7 && !list ? ' many' : ''}`} role="menu"
        {...committed ? { 'aria-busy': true, 'data-committed': committed } : {}} {...picked ? { 'data-many': true } : {}}>
        {list ? <div className="composed-list" data-list>{learn ? rows.slice(0, -1) : rows}</div>
          : offer.figures ? <div className="composed-figures" data-figures>{rows}</div> : rows}
        {list && learn && rows.at(-1)}
        {rest}
        {after}
      </div>
    );
  }
  // A step's own rows after its options, where the engine offers them: another hand of them, and one of your own
  // written in place.
  static Own({ app, step, onward }: { app: ReaderApp; step: CreationStep; onward: () => void }) {
    return <>
      {step.roll !== undefined && <ComposedRow.View option={{ id: 'roll', name: step.again ?? 'More…', aside: step.roll }}
        onConsider={() => undefined} onChoose={() => app.opening.roll()} />}
      {step.write !== undefined && <label className="choice-row composed-row composed-write">
        <i className="prism-bar row-mark neutral" aria-hidden="true" style={{ '--prism': 'var(--row-neutral)' } as CSSProperties} />
        <input data-field="name" data-nav placeholder={step.write} maxLength={40} autoComplete="off" spellCheck={false}
          onKeyDown={e => { if (e.key === 'Enter' && e.currentTarget.value.trim()) { e.preventDefault(); onward(); } }}
          onChange={e => app.opening.edit(0, 'name', e.currentTarget.value)} /></label>}
    </>;
  }
  // What the reference says of the option considered, beside the question (the owner, 17 November: "hovering over Elf
  // shows the details for elves in the left main render area"; PA-05): the engine's entry, its line in play, its facts
  // and its rules (its sentence is the one said over the four already), and what it brings, each by its emblem.
  // take: the row that takes it, where a hold takes it (TakeRow), at the entry's foot; an entry with nothing of the
  // reference's (a perk) is then its name and that row.
  static Entry({ card, take }: { card?: CreationStep['cards'][number]; take?: ReactNode }) {
    if (!card || (!card.entry && !take)) { return null; }
    const entry = card.entry;
    return <aside className="creation-entry" data-region="entry" data-entry={card.id} aria-live="polite">
      <h2>{Typography.curl(card.name)}</h2>
      {entry && <><dl>{entry.play && <div className="entry-play"><dt>In play</dt><dd>{Typography.curl(entry.play)}</dd></div>}
        {[...entry.gives ?? [], ...entry.facts].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{Typography.curl(v)}</dd></div>)}</dl>
      {entry.rules.length > 0 && <ul>{entry.rules.map(r => <li key={r}>{Typography.curl(r)}</li>)}</ul>}
      {entry.groups?.map(g => <section key={g.heading} className="entry-group" aria-label={g.heading}>
        <h3>{g.heading}</h3>
        <ul>{g.rows.map(x => <li key={x.id} data-entry-row={x.id}>{x.emblem && <Glyphs.View id={x.emblem}
          className="entry-glyph" />}<b>{Typography.curl(x.name)}</b> <span>{Typography.curl(x.line)}</span></li>)}</ul>
      </section>)}
      {entry.after && <p className="entry-after">{Typography.curl(entry.after)}</p>}</>}
      {take && <div className="entry-take">{take}</div>}
    </aside>;
  }
  // Setting out: the life chosen in a line, and the one row that sets out, at a press.
  static readonly none: Offer = { options: [], say: () => '' };
  // Setting out, the page's last (a part of Step's page, not a page of its own: see View): the life in a few sentences,
  // what each step took, each a row that goes back to its step to read it again or change it (the engine's review,
  // OR-1975: "what was chosen reviewable before the life begins"), and the one row that sets out, at a press.
  static go(app: ReaderApp, frame: Frame) {
    const name = app.state.party[0]?.name ?? '', country = app.state.setting?.title ?? 'the country';
    const go = () => app.opening.begin(), review = app.state.creation?.review ?? [];
    return <PageFrame.View kind="creation" {...frame} body="composed-step composed-go" column="composed-col"
      header={<h1 className="ask">{Typography.curl(name)}</h1>}
      narrative={<p className="life">{Typography.curl((app.state.creation?.life ?? []).join(' '))}</p>}
      menu={<div className="composed-rows" role="menu">
        <ComposedRow.View option={{ id: 'set-out', name: `Set out into ${country}` }}
          n={1} lit onConsider={() => undefined} onChoose={go} />
        {review.length > 0 && <section className="composed-review" aria-label="What you have chosen" data-region="review">
          {review.map(r => <ComposedRow.View key={r.step} option={{ id: `review-${r.step}`, name: r.name, aside: r.head }}
            onConsider={() => undefined} onChoose={() => app.opening.to(r.step)} />)}</section>}
      </div>} />;
  }
  // The option already chosen, or the first, in focus as a step comes: the keys are on it at once.
  static focus() {
    const page = document.querySelector('.composed');
    const at = page?.querySelector<HTMLElement>('[data-option][aria-current="true"]')
      ?? page?.querySelector<HTMLElement>('[data-option]:not(:disabled)');
    at?.focus({ preventScroll: true });
  }
}
