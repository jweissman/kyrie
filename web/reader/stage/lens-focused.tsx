import type { Lens, LensAct, Lensed, Promoted } from '../../../src/presentation/glance-types';
import type { ReaderApp } from '../reader-app';
import { Typography } from '../../../src/presentation/typography';
import type { Draw } from './act';
import { ChoiceRow } from './choice-row';
import { Fold, type Leaf } from '../../../src/presentation/fold';
import { GlanceStage } from './glance';
import { LensQuestion, type LensAsked, type LensLevel } from '../../../src/frame/lens-question';
import type { Choice } from '../../../src/presentation/choice-list';
import { Guidance } from '../guidance';
import { PageFrame } from '../page-frame';
import { Attending } from '../../../src/presentation/attending';
import { LensRows } from './lens-rows';
import { SecondLook } from './second-look';

// A lens whose acts do not fit its four, drawn by focus: the engine's question of the lens (LensQuestion, OR-8098
// rule 6), its pages each at most four rows, played as they are: each thing with more than one act one row, chosen to
// focus it; on it, a run of acts alike one row (a riddle's words, "Press the word…"); focused, the four are its
// answers, and "Leave it for now" where there is room; More… the fourth where there are more. The page turns to the
// page a row says (LensLevel.to), and invents none of them (they had been the page's own: LensFocus and Paging here,
// the census's lens phantoms). What the thing focused reads out (the riddle cut across the door: the engine's focus,
// Choice.focus, as the four's opener and the runner and the terminal read it) is said above its rows, never among
// them: told only in the narrative beside them, it had not been seen (the owner, 18 November, CL-34: "I don't see the
// questions"). Escape, or Leave it, goes back a level (see Explorer.key).
export class LensFocused {
  // kept: what the scene led with, kept above the lens (Lensed.kept), in its places of the four on the first page and on
  // no other, so that the lens's own rows keep their pages (the drove landing's ways by quarter had gone from three
  // pages to four under the tally-stick kept: test/lens-rows-valid).
  static View({ app, draw, lens, lensed, acts, kept = [] }: { app: ReaderApp; draw: Draw; lens: Lens; lensed: Lensed;
    acts: LensAct[]; kept?: Promoted[] }) {
    const asked = app.state.frame?.question?.lenses?.[lens];
    const level = LensFocused.level(asked, app.state.focused ?? [], app.state.paged ?? 0);
    if (!asked || !level) { return null; }
    const gilded = Guidance.shown(app), held = new Set(kept.map(k => k.choice));
    const byId = new Map(acts.map(a => [a.choice, a] as const));
    const go = (key: string) => LensFocused.go(app, key);
    const rows = level.rows.filter(r => !held.has(r.id));
    // The kept rows the level draws, never the whole list kept: where the lens's own rows, Leave it and More… leave no
    // room, the engine keeps fewer (LensQuestion.fit), and the page had drawn all three, five in the pit (OR-10270).
    const drawn = new Set(level.rows.map(r => r.id)), shown = kept.filter(k => drawn.has(k.choice));
    // Drawn within the lens, as its unfocused form draws them, so that the keys reach them as they reach its rows
    // (Explorer.key: a kept row lit by the arrows had done nothing on Enter, the Slip's way onto the Strand under Wait…).
    return <div {...PageFrame.slot('menu')} className={`lens lens-${lens} lens-focus`} data-lens={lens}
      data-focus={level.focused.at(-1)}>
      {level.page.at === 0 && shown.length > 0 && <GlanceStage.Acts app={app} draw={draw} acts={shown} line={false} />}
      <LensFocused.Said app={app} lensed={lensed} acts={acts} focused={level.focused} />
      <ul className="acts lens-rest">{rows.map(r => {
        const to = level.to[r.id], act = byId.get(r.id);
        return <li key={r.id} {...act?.subject ? { 'data-subject': act.subject } : {}}>
          {!to ? <GlanceStage.LensRow app={app} draw={draw} act={act ?? { choice: r.id, label: r.label,
            ...r.command ? { command: r.command } : {}, ...r.disabled ? { disabled: r.disabled } : {} }} lens={lens} />
            : r.id === LensQuestion.leaveId(lens) ? <ChoiceRow.Button className="leave-focus"
              data={{ action: 'defocus', choice: r.id }} onClick={() => go(to)} plain="neutral" label={r.label} />
            : r.id === LensQuestion.moreId(lens) ? <ChoiceRow.Button className="lens-page"
              data={{ action: 'lens-page', choice: r.id, page: String(level.page.at + 1), pages: String(level.page.of) }}
              onClick={() => go(to)} {...ChoiceRow.mark(Fold.mark(LensFocused.ahead(app, lens, asked, level, held),
                gilded))} label={r.label} aside={r.note ?? ''} />
            : <LensFocused.Unit row={r} gilded={gilded} focus={() => go(to)}
              leaves={LensFocused.under(app, lens, asked, to, held)} />}</li>;
      })}</ul>
      <ul className="acts lens-look"><SecondLook.Line app={app} /></ul>
    </div>;
  }
  // A page of the lens's question turned to (a thing focused, More…, Leave it for now): attention, no act.
  static go(app: ReaderApp, key: string) {
    const [focused, paged] = JSON.parse(key) as [string[], number];
    app.setState({ focused, paged });
  }
  // Out of a focus, a level (Escape): to the page of the lens the thing focused stands on.
  static out(app: ReaderApp) {
    const lens = GlanceStage.lens(app), asked = lens ? app.state.frame?.question?.lenses?.[lens] : undefined;
    const level = LensFocused.level(asked, app.state.focused ?? [], app.state.paged ?? 0);
    if (level?.back) { LensFocused.go(app, level.back); return; }
    app.setState({ focused: app.state.focused?.slice(0, -1), paged: undefined });
  }
  // The page of a lens's question shown: the things focused and the page turned to, else the first.
  static level(asked: LensAsked | undefined, focused: readonly string[], page: number): LensLevel | undefined {
    return LensQuestion.shown(asked, LensQuestion.key(focused, page));
  }
  // The witnesses of every act on a lens's pages under a row that turns to them (a thing gathered by focus: every page
  // focused on it and on what is gathered within it), the kept rows apart (no part of the lens's mark).
  static under(app: ReaderApp, lens: Lens, asked: LensAsked, key: string, held: ReadonlySet<string>): Leaf[] {
    const [focused] = JSON.parse(key) as [string[], number];
    return LensFocused.acts(asked, l => focused.every((f, i) => l.focused[i] === f), held)
      .flatMap(id => LensRows.leaves(app, lens, id));
  }
  // And those a More… turns to: the acts on the other pages of the same focus, and under every thing gathered on them
  // (never those on this page, nor under a thing on it).
  static ahead(app: ReaderApp, lens: Lens, asked: LensAsked, level: LensLevel, held: ReadonlySet<string>): Leaf[] {
    const depth = level.focused.length, inner = (l: LensLevel) => level.focused.every((f, i) => l.focused[i] === f);
    const here = new Set(Object.entries(level.to).filter(([id]) => id !== LensQuestion.leaveId(lens)
      && id !== LensQuestion.moreId(lens)).map(([, k]) => (JSON.parse(k) as [string[]])[0][depth]));
    const ahead = (l: LensLevel) => inner(l) && (l.focused.length === depth ? l.page.at !== level.page.at
      : !here.has(l.focused[depth]!));
    const shown = new Set(level.rows.map(r => r.id));
    return LensFocused.acts(asked, ahead, held).filter(id => !shown.has(id))
      .flatMap(id => LensRows.leaves(app, lens, id));
  }
  // The acts of the lens's pages that pass, each once, the kept rows apart.
  private static acts(asked: LensAsked, keep: (l: LensLevel) => boolean, held: ReadonlySet<string>): string[] {
    return [...new Set(Object.values(asked.levels).filter(keep)
      .flatMap(l => l.rows.filter(r => !l.to[r.id] && !held.has(r.id)).map(r => r.id)))];
  }
  // What the thing focused reads out, above its rows: the focus of the opener its acts are under (the riddle cut
  // across the door), else what the lens says is seen of it.
  static Said({ app, lensed, acts, focused }: { app: ReaderApp; lensed: Lensed; acts: LensAct[];
    focused: string[] }) {
    const key = focused[0], thing = key?.startsWith('thing:') ? key.slice('thing:'.length) : undefined;
    if (!thing) { return null; }
    const said = LensFocused.focus(app, acts.filter(a => a.subject === thing).map(a => a.choice));
    const seen = said ? [said] : lensed.subjects?.[thing]?.seen ?? [];
    return seen.length ? <div className="lens-seen focus-said" data-subject={thing}>
      {seen.map((p, i) => <p key={i} className="seen">{Typography.curl(p)}</p>)}</div> : null;
  }
  // The engine's focus on the opener that holds these acts, where one does (Choice.focus).
  static focus(app: ReaderApp, ids: string[]): string | undefined {
    const within = new Set(ids), scene = app.menu.scene;
    return Attending.all([...scene?.near ?? [], ...scene?.far ?? [], ...app.menu.choices])
      .find(c => c.focus && (c.children ?? []).some(k => within.has(k.id)))?.focus;
  }
  // A thing, or its alike acts, as one row: its words and an ellipsis, its mark the colour of what is in it.
  // Its mark, of the witnesses of the acts in it (Attest).
  // Its mark the fold of the acts it gathers (Fold): it cannot be lit by anything of its own.
  static Unit({ row, gilded, focus, leaves }: { row: Choice; gilded: boolean; focus: () => void; leaves: Leaf[] }) {
    const indicator = Fold.mark(leaves, gilded);
    return <ChoiceRow.Button className="focus-row" data={{ action: 'focus', choice: row.id }}
      onClick={() => focus()} {...ChoiceRow.mark(indicator)} label={Typography.curl(row.label)} />;
  }
}
