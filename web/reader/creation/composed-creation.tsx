import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { ReaderApp } from '../reader-app';
import type { CreationStep } from '../../../src/creation/creation-flow';
import type { StepPage } from '../../../src/creation/creation-pages';
import { Typography } from '../../../src/presentation/typography';
import { DrawSpread } from './draw-spread';
import { PressGuard } from '../press-guard';
import { ComposedRow } from './composed-row';
import { Glyphs } from './glyphs';
import { PageFrame, type PageParts } from '../page-frame';

// What every step's page shares: the page's own classes and marks, its rail (back, another country, set out now) and
// what stands over it (the life so far, signed).
type Frame = Pick<PageParts, 'className' | 'attrs' | 'rail' | 'over' | 'backdrop' | 'theme'>;
import { ComposedOptions, type Offer } from './composed-options';
import { Observatory } from './observatory';
import { Signature } from './signature';
import { CreationCards } from './creation-cards';
import { CallingStep } from './calling-step';
import { ReadTwice } from './read-twice';
import { ComposedGo } from './composed-go';
import { StagesRail } from '../stages-rail';
import { Presses, type Press } from '../../../src/presentation/press';
import { Attention, type AttentionEvent } from '../../../src/presentation/attention';
import { Attending } from '../attending';

// Creation as one composition in the game's own grammar (the owner, 15 November): every step
// is the engine's (CreationFlow: its question, its options in its order, which is chosen), and every step is answered
// the same way: the hand or the keys consider an option (it is lit, its sentence said, the sky turned to it), and a
// press chooses it and goes on, as an act in the game does. Ancestry and calling keep their cards; the rest are rows.
// Back (Escape, or the corner) returns to a step with its choice still marked. Last, setting out, at a press as every
// row of it is (OR-169: no long presses; it had been the one act held).
export class ComposedCreation {
  static View({ app }: { app: ReaderApp }) {
    // The step the engine asks now, and the one before it (CreationState: the flow keeps where the making stands).
    const s = app.state, at = s.creation?.at ?? 'go';
    useEffect(() => { PressGuard.changed(); }, [at]);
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
    // And its theme, where the engine lays the step on the folio (the callings' emblems: CreationFlow.hinted).
    const frame = { className: 'creation composed', attrs: { 'data-mode': 'create', 'data-page': step?.id ?? 'go',
      'data-instrument': hints?.instrument }, backdrop: hints?.backdrop,
      ...hints?.theme === 'folio' ? { theme: 'folio' as const } : {},
      // The rail is marks (the owner, M21; M22's second review, OR-42: Back, Set out now and Another country had read
      // as loose links beside the menu), each named on asking; but setting out is said in its words, as the first
      // choice of a new game says it (the owner, 19 November: "the existing 'set out now' is just an explore icon with
      // no explanation", OR-120): the scene's Go glyph had stood for it.
      // Each the engine's way out where the making stands (CreationState.edges, OR-2411), sent by its act.
      rail: <nav className="creation-edge" aria-label="The choice of a life">
        {(step?.edges ?? s.creation?.edges ?? []).map(e => <ComposedCreation.Mark key={e.id} id={e.glyph ?? ''}
          action={e.act === 'set-out' ? 'start' : e.act} label={e.label} {...e.glyph ? {} : { words: true }}
          go={app.opening.edge.bind(app.opening, e.act)} />)}
      </nav>,
      over: <Signature.View app={app} likeness={ids.slice(0, step ? i + 1 : undefined).includes('name')} passed={step ? ids.slice(0, i) : ids} /> };
    // One page from the first step to setting out, never keyed by its step: a step's change is the same page with its
    // words changed, its root the node it was (FM-01: the page had been made again at every choice, and faded up).
    return <ComposedCreation.Step app={app} step={step} onward={next} frame={frame} />;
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
  // question, or under the rows on a phone); a hold on the choice, or a second press on it, takes it (ReadTwice).
  static Step({ app, step, onward, frame }: { app: ReaderApp; step?: CreationStep; onward: () => void;
    frame: Frame }) {
    // What is lit first: the choice already made where it is among those offered, else the first (M22's review: a mage's
    // "before" step had lit nothing and described Brawn, the warrior's default, which a mage is not offered).
    const offer = step ? ComposedOptions.of(step) : ComposedCreation.none;
    // Over the sky, the sign overhead as the page comes (PageHints.sky: the one chosen, else the one drawn).
    const over = step?.hints?.sky?.zenith, known = (id?: string) => offer.options.some(o => o.id === id);
    const first = (known(step?.chosen) ? step?.chosen : known(over) ? over : offer.options[0]?.id) ?? '';
    const [flare, flared] = useState<string>(), leaving = useRef(false);
    const [shown, show] = useState(step?.id), [opened, open] = useState<string>(), narrow = ComposedCreation.useNarrow();
    const [changing, change] = useState(false), sky = step?.hints?.instrument === 'stars', drawing = sky && !!step?.all && !narrow;
    // What is attended, read, drawn up and taken: the one machine's (src/presentation/attention, OR-7180), the rows'
    // and the sky's alike; the step's page begins it again.
    const [att, send] = Attending.use(step?.id, offer.options.map(o => o.id), first, { instrument: drawing });
    const lit = att.attended ?? first, consider = (id: string) => send({ kind: 'attend', id });
    useEffect(() => { ComposedCreation.focus(); }, [step?.id]);
    const choose = (id: string) => {
      if (!step) { return; }
      // At a step of many a press takes a card or lets it go, and the page stays (see CreationSpells).
      if (step.many && id !== step.cards.at(-1)?.id) { app.opening.choose(step.id, id); return; }
      if (leaving.current) { return; }
      leaving.current = true;
      send({ kind: 'commit', id });
      // A card chosen goes on, as the engine has it (a name of the list is drawn, and borne as the list's).
      const go = () => { if (step.write !== undefined) { app.opening.drawn(id); } else { app.opening.choose(step.id, id); } };
      // The sky lights the sign taken for a moment before the page goes on; nothing else waits.
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (step.present === 'sky' && !still) { flared(id); window.setTimeout(go, ComposedCreation.flare); } else { go(); }
    };
    const look = (id: string) => { if (ComposedRow.moved()) { consider(id); } };
    const zoom = drawing ? Attention.shown(att) : undefined;
    const [row, out, draw] = ComposedCreation.useZoom(drawing, send, zoom);
    const book = CreationCards.useBook(step?.id, consider, step?.present !== 'figures');
    // Read at a press: the people's page opened, the sign drawn up, the entry opened (under the rows, on a phone).
    const read = (id: string) => {
      // A card of the draw face down is turned over, the engine's to keep (CardDraw); turned, it is read where it lies.
      if (step?.present === 'draw') {
        if (step.cards.find(c => c.id === id)?.face?.down) { app.opening.face(id); }
        consider(id); return;
      }
      // A people's card, or a calling's figure, opens its page in the book (OR-1801, OR-2513).
      if (step?.present === 'cards' || step?.present === 'figures') { book.open(id); return; }
      if (drawing) { draw(id); } else { consider(id); }
      open(id);
      if (narrow) { ComposedCreation.reveal(); }
    };
    // Pressed again where it is already read, a held choice is taken (ReadTwice), as by a hold: no row of its own.
    const reads = ReadTwice.use(step?.id, !!step && Presses.held(step.press), read, choose);
    const calling = CallingStep.useParts({ app, step, lit, consider, choose, narrow,
      rows: told => step && <ComposedCreation.Options committed={app.state.waiting} offer={offer}
        page={step.page} turn={app.opening.turn.bind(app.opening)} chosen={step.chosen} lit={lit} list
        consider={told.consider} choose={choose} read={told.read} press={step.press} after={told.after} /> });
    if (shown !== step?.id) {
      show(step?.id); flared(undefined); open(undefined); change(false); leaving.current = false;
    }
    // Setting out drawn in this same frame, the page the node it was (FM-01).
    if (!step) { return <PageFrame.View {...ComposedGo.parts({ app, frame, changing, change })} />; }
    // The callings' emblems, the step's instrument (CallingStep): its rows the same rows, read and taken the same way,
    // on the same page frame as every step's.
    if (step.hints?.instrument === 'emblems') {
      return <PageFrame.View kind="creation" {...frame} body="composed-step" column="composed-col" {...calling()} />;
    }
    const held = Presses.held(step.press) ? step.press : undefined, card = step.cards.find(c => c.id === lit);
    // The entry says what is read; it takes nothing: a held choice is taken on the choice itself, by a hold or a second
    // press (ReadTwice), never by a row of the four's look at the entry's foot (OR-8367).
    const entry = <ComposedCreation.Entry card={card} />;
    // The sky the signs are read in (OR-1976): behind the page on a wide screen, set in it under the question on a phone.
    const instrument = (inset: boolean) => <Observatory.View signs={app.state.catalog!.signs} focus={zoom ?? lit}
      attention={att.phase} onArrived={id => ComposedCreation.arrived(send, id)}
      at={step.hints?.sky} chosen={step.chosen} flare={flare} onFocus={look} onRead={reads} inset={inset}
      onTurn={id => { consider(id); open(id); }} onChoose={choose} press={step.press} whole={!!step.all}
      zoom={inset ? undefined : zoom} onOut={out} />;
    // Where the entry stands: beside the question on a wide page; over the sky, and on a phone once a row is read,
    // under the rows (on a phone there is no room beside the question).
    const under = sky || (narrow && !!held && opened === lit && step.present !== 'cards');
    return <PageFrame.View kind="creation" {...frame} body="composed-step"
      column="composed-col"
      background={sky && !narrow && <>{sky && instrument(false)}
        {/* Back out to the twelve: the sky's own quiet word, never a row of the four (OR-8367). */}
        {zoom && <ComposedCreation.Mark id="back" action="whole-sky" label="All twelve" words go={out} />}</>}
      header={<>{app.state.creation && <StagesRail.View stages={app.state.creation.stages} at={step.id} label="The making's stages"
        go={id => app.opening.to(id as never)} />}
        <h1 className="ask">{Typography.curl(step.ask)}</h1>
        {sky && narrow && <div className="sky-window" data-region="sky">{instrument(true)}</div>}{step.present === 'draw'
          ? <DrawSpread.View step={step} lit={lit} consider={look} turn={id => app.opening.face(id)} choose={choose} />
          : step.present === 'cards'
          ? <CreationCards.Beside step={step} offer={offer} lit={lit} book={book} look={look} choose={choose} />
          : step.present === 'figures' && book.reading
            ? <CreationCards.Opened step={step} offer={offer} lit={lit} book={book} />
            : !under && !narrow && entry}</>}
      narrative={step.present === 'draw' ? undefined
        : <p className="consider" aria-live="polite">{Typography.curl(offer.say(lit))}</p>}
      menu={<ComposedCreation.Options committed={app.state.waiting} offer={offer} page={step.page} turn={app.opening.turn.bind(app.opening)} chosen={step.chosen} lit={lit}
        {...step.many ? { picked: step.picked ?? [], learn: step.cards.at(-1)?.id } : {}}
        consider={row} choose={choose} read={reads} press={step.press} list={step.present === 'list' || (sky && !!step.all)}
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
  // How long a focus is held before it is sustained (the lifecycle's last phase before a deliberate return).
  static readonly sustain = 1200;
  // The sky come to the sign drawn up: focused, and after a while sustained; neither changes what is attended.
  static arrived(send: (e: AttentionEvent) => void, id: string) {
    send({ kind: 'arrived', id });
    window.setTimeout(() => send({ kind: 'held', id }), ComposedCreation.sustain);
  }
  // The sky drawn up to the sign whose row the hand or the keys rest on (the owner, 18 November, OR-78), and let go
  // only on asking (the owner, 2 December: "It should not automatically undo its own focus state", OR-7180): All
  // twelve, beside the sign drawn up; a touch on the open sky; Escape, which goes back a step only once the wheel is
  // whole (OR-89). It had been let go, too, after three seconds with no row under a mouse: the drift grown to 2.4 s
  // (7e5a82764), that came 0.6 s after the sign arrived, as the hand went to the sky to look at it. A touch considers a
  // row as a hover does. Only the rows draw it up by resting: the hand over the sky lights a sign where it stands.
  // Every one of these is an event of the page's one attention (src/presentation/attention): attend, dwell (the rest
  // the hand's coming waits, so that passing over the rows does not lurch the sky from one to the next: OR-96),
  // soft-commit (a press reading a sign: drawn up at once, OR-1975) and return.
  static useZoom(sky: boolean, send: (e: AttentionEvent) => void, zoom: string | undefined):
  [(id: string) => void, () => void, (id: string) => void] {
    const rest = useRef(0), moved = useRef(false), drawn = useRef(zoom), keys = useRef(false);
    drawn.current = zoom;
    const out = () => { window.clearTimeout(rest.current); send({ kind: 'return' }); };
    // Escape while a sign is drawn up lets the wheel go, and only that (see ComposedCreation.escape).
    useEffect(() => {
      const escape = (e: KeyboardEvent) => {
        if (e.key !== 'Escape' || !drawn.current) { return; }
        e.preventDefault(); e.stopImmediatePropagation(); out();
      };
      const key = () => { moved.current = true; keys.current = true; };
      const went = () => { moved.current = true; keys.current = false; };
      window.addEventListener('keydown', key, true); window.addEventListener('keydown', escape, true);
      window.addEventListener('pointermove', went, true); window.addEventListener('pointerdown', went, true);
      return () => { window.clearTimeout(rest.current); window.removeEventListener('keydown', key, true);
        window.removeEventListener('keydown', escape, true);
        window.removeEventListener('pointermove', went, true); window.removeEventListener('pointerdown', went, true); };
    }, [send]);
    // Come to the sky or gone from it, nothing has moved yet: the keys that brought the page (Escape back from the
    // calling, Enter on from how you present) are no row gone to, and a rest still waiting is not kept (OR-874).
    useEffect(() => { moved.current = false; window.clearTimeout(rest.current); }, [sky]);
    const row = (id: string) => {
      send({ kind: 'attend', id });
      window.clearTimeout(rest.current);
      if (!sky || !moved.current) { return; }
      // Rested: still on the row when the moment is up (a hand passing over it on its way to the sky is not resting).
      rest.current = window.setTimeout(() => {
        if (ComposedCreation.resting(id, keys.current)) { send({ kind: 'dwell', id }); }
      }, ComposedCreation.rest);
    };
    const draw = (id: string) => { window.clearTimeout(rest.current); moved.current = true; send({ kind: 'soft-commit', id }); };
    return [row, out, draw];
  }
  static readonly rest = 140;
  // Whether the hand (or the keys, where they moved last) is on an option's row now.
  static resting(id: string, keys: boolean): boolean {
    const row = document.querySelector(`.composed-rows [data-option="${CSS.escape(id)}"]`);
    return !!row && (keys ? row === document.activeElement : row.matches(':hover'));
  }
  // picked: at a step of many, those taken: each a press that takes or lets go, its last card (learn) going on.
  // press: how the step's rows are taken (CreationStep.press), read: what a press does where a hold takes them.
  static Options({ offer, page, turn, chosen, lit, consider, choose, read, press, after, list, committed, picked,
    learn }: { committed?: string; offer: Offer; page?: StepPage; turn: () => void; chosen?: string; lit: string;
    consider: (id: string) => void; choose: (id: string) => void; read?: (id: string) => void; press?: Press;
    after?: ReactNode; list?: boolean; picked?: string[]; learn?: string }) {
    // Never more than four at once, cards or rows (the owner, 15 and 16 November): the engine's page of them
    // (CreationPages, OR-2411: three and More… where there are more, the page that holds the choice first, More… the
    // engine's turn), unless the step's instrument shows them all at once (the sky's twelve).
    const all = offer.options, more = !offer.all && page?.more, ids = new Set(page?.shown ?? []);
    const shown = !more ? all : all.filter(o => ids.has(o.id));
    const rest = !more ? [] : [<ComposedRow.View key="more" option={{ id: 'more', name: more.label,
      aside: more.aside }} onConsider={() => undefined} onChoose={turn} />];
    const rows = shown.map((o, k) => <ComposedRow.View key={o.id} option={o} n={k < 9 ? k + 1 : undefined}
      chosen={chosen === o.id || !!picked?.includes(o.id)} lit={lit === o.id} taken={committed === o.id}
      onConsider={consider} {...read ? { onRead: read } : {}} {...press && (!learn || o.id === learn) ? { press } : {}}
      onChoose={id => choose(id)} />);
    // A list is one of the four, its options set close together in it (creation's one dense menu: a people's names);
    // the row that learns a hand stands over it, the step's one way on, in view however long the list (the owner's
    // play, 15 December, OR-8660: under a cleric's twenty prayers at 1366 by 650 it stood below the fold, and the only
    // rows in view were the spells and Set out now, which skips the rest of the making).
    return (
      <div className={`composed-rows${shown.length > 7 && !list ? ' many' : ''}`} role="menu"
        {...committed ? { 'aria-busy': true, 'data-committed': committed } : {}} {...picked ? { 'data-many': true } : {}}>
        {list && learn && rows.at(-1)}
        {list ? <div className="composed-list" data-list>{learn ? rows.slice(0, -1) : rows}</div>
          : rows}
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
  // It takes nothing: the choice is taken on itself (ReadTwice, OR-8367); an entry with nothing of the reference's is
  // not drawn.
  static Entry({ card }: { card?: CreationStep['cards'][number] }) {
    if (!card?.entry) { return null; }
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
    </aside>;
  }
  static readonly none: Offer = { options: [], say: () => '' };
  // The option already chosen, or the first, in focus as a step comes: the keys are on it at once.
  static focus() {
    const page = document.querySelector('.composed');
    const at = page?.querySelector<HTMLElement>('[data-option][aria-current="true"]')
      ?? page?.querySelector<HTMLElement>('[data-option]:not(:disabled)');
    at?.focus({ preventScroll: true });
  }
}
