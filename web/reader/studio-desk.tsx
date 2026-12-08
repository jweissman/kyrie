import { useEffect, useRef, useState } from 'react';
import type { ReaderApp } from './reader-app';
import type { Frame } from '../../src/creation/protocol';
import type { SourcePlace, StudioView } from '../../src/composition/studio-sources';
import type { StudioReplayed } from '../engine/engine-studio';
import type { StudioState } from '../../src/cli/studio';

// What the desk says of the last save: refused (its errors), or replayed (how far, how long the engine took, and how
// long from the save to the replayed frame).
interface Said { stamp: number; text: string; refused?: boolean }

// The minimal Studio's desk (OR-8136; the page's ?studio, a developer's, never the game's): a small neutral mark in the
// frame's bottom-right margin, as the oracle's ring is in the left. Pressed (or a row or a told line Alt-clicked), an
// opaque panel lists the frame's told lines and rows, each with the file and line it was written at (the engine's
// StudioSources), opened in the editor by a vscode:// link, or copied as file:line. Served by `bin/kyrie studio`, it
// says which game it plays, and on each save the server has linted it is given the saved files: the engine reads them
// as saved and replays the game's commands to the same point (EngineStudio), and the replayed frame is drawn. No
// row of the engine's, no colour of the Atlas's: it is no opportunity.
export class StudioDesk {
  static on(app: ReaderApp): boolean { return app.props.query.has('studio'); }
  // A source's link into the editor, where the studio's server says where the files are.
  static link(root: string | undefined, s: SourcePlace): string | undefined {
    if (!root && !s.file.startsWith('/')) { return undefined; }
    const path = s.file.startsWith('/') ? s.file : `${root}/${s.file}`;
    return `vscode://file${path.startsWith('/') ? '' : '/'}${path}:${s.line}:${s.column}`;
  }
  static where(root: string | undefined, s: SourcePlace): string {
    const file = root && s.file.startsWith(`${root}/`) ? s.file.slice(root.length + 1) : s.file;
    return `${file}:${s.line}`;
  }
  // The engine told the studio is on, as the page starts: each installation keeps the files it was read from.
  static begin(app: ReaderApp): void {
    if (!StudioDesk.on(app)) { return; }
    document.documentElement.classList.add('studio');
    void app.engine.request({ kind: 'studio' });
  }
  static View({ app }: { app: ReaderApp }) {
    const [open, setOpen] = useState(false), [view, setView] = useState<StudioView>();
    const [server, setServer] = useState<StudioState>(), [said, setSaid] = useState<Said>(), [sought, setSought] = useState<string>();
    const frame = app.state.frame, live = useRef({ stamp: -1, begun: '', frame });
    live.current.frame = frame;
    useEffect(() => { StudioDesk.begin(app); return StudioDesk.poll(app, live.current, setServer, setSaid); }, [app]);
    useEffect(() => {
      if (open && frame) { void app.engine.request<StudioView | null>({ kind: 'studio-sources' }).then(v => setView(v ?? undefined)); }
    }, [open, frame, app]);
    useEffect(() => StudioDesk.alt(text => { setSought(text); setOpen(true); }), []);
    if (!StudioDesk.on(app) || app.state.phase !== 'play') { return null; }
    const root = server?.root;
    return <div className="studio-desk" data-region="studio">
      {open && <div className="studio-panel" role="dialog" aria-label="Sources">
        <p className="studio-said">{said?.text ?? (server ? StudioDesk.state(server) : 'No studio server: sources only (bin/kyrie studio serves one).')}</p>
        {said?.refused && server?.findings.map((f, i) => <p key={i} className="studio-finding">{f.check}: {f.message}</p>)}
        {server?.world && <p className="studio-said">{StudioDesk.world(server.world)}</p>}
        {server?.world?.findings.map((f, i) => <p key={`w${i}`} className="studio-finding">{f.check}: {f.where}: {f.message}</p>)}
        <StudioDesk.List title="Told" rows={(view?.told ?? []).map(l => ({ text: l.text, ...l.source ? { source: l.source } : {} }))}
          root={root} sought={sought} />
        <StudioDesk.List title="Rows" rows={(view?.rows ?? []).map(r => ({ text: r.label, ...r.source ? { source: r.source } : {} }))}
          root={root} sought={sought} />
      </div>}
      <button type="button" className="studio-mark" aria-expanded={open} onClick={() => { setSought(undefined); setOpen(!open); }}>
        Studio{said ? ` · ${said.refused ? 'refused' : 'replayed'}` : ''}</button>
    </div>;
  }
  static List({ title, rows, root, sought }: { title: string; rows: { text: string; source?: SourcePlace }[];
    root?: string; sought?: string }) {
    return <section className="studio-list"><h3>{title}</h3>
      {rows.map((r, i) => {
        const link = r.source && StudioDesk.link(root, r.source), hit = !!sought && StudioDesk.same(sought, r.text);
        return <div key={i} className={`studio-row${hit ? ' sought' : ''}`} ref={hit ? StudioDesk.scroll : undefined}>
          <span className="studio-text">{r.text}</span>
          <span className="studio-where">{r.source ? StudioDesk.where(root, r.source) : 'no source'}
            {link && <a href={link}>Open source</a>}</span>
        </div>;
      })}</section>;
  }
  private static scroll(this: void, el: HTMLDivElement | null) { el?.scrollIntoView({ block: 'nearest' }); }
  private static same(sought: string, text: string): boolean {
    const a = StudioDesk.plain(sought), b = StudioDesk.plain(text);
    return !!a && !!b && (a.includes(b) || b.includes(a));
  }
  private static plain(this: void, t: string): string { return t.replace(/[‘’'"“”]/g, '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  // The campaign lint of the game's world after the save, which follows the replay: advice, not a gate.
  private static world(w: NonNullable<StudioState['world']>): string {
    return w.state === 'linting' ? 'The world\'s lint is under way…' : `The world's lint: ${w.findings.length
      ? `${w.findings.length} new errors` : 'no new errors'} (${((w.ms ?? 0) / 1000).toFixed(0)} s).`;
  }
  private static state(s: StudioState): string {
    return s.state === 'linting' ? 'Linting the save…' : s.state === 'refused' ? 'The save was refused.' : 'Watching data/ for saves.';
  }
  // A row or a told line Alt-clicked: its words sought among the sources, and nothing pressed.
  private static alt(found: (text: string) => void): () => void {
    const caught = (e: globalThis.MouseEvent) => {
      if (!e.altKey || !(e.target instanceof Element)) { return; }
      const el = e.target.closest('[data-choice], button, p, li, .line');
      const text = el?.textContent?.trim();
      if (!text || el?.closest('.studio-desk')) { return; }
      e.preventDefault(); e.stopPropagation(); found(text);
    };
    document.addEventListener('click', caught, true);
    return () => document.removeEventListener('click', caught, true);
  }
  // The studio's server asked each second where it is: the game it plays said to it once begun, and each save it has
  // linted and passed replayed here.
  private static poll(app: ReaderApp, live: { stamp: number; begun: string; frame?: Frame },
    setServer: (s: StudioState) => void, setSaid: (s: Said) => void): () => void {
    if (!StudioDesk.on(app)) { return () => undefined; }
    let busy = false;
    const tick = async () => {
      if (busy) { return; }
      busy = true;
      try {
        const s = await fetch('__studio').then(r => r.ok ? r.json() as Promise<StudioState> : undefined).catch(() => undefined);
        if (!s || typeof s.stamp !== 'number') { return; }
        setServer(s);
        if (live.frame) { await StudioDesk.said(app, live); }
        // A save from before the page began is not replayed.
        if (live.stamp < 0) { live.stamp = s.stamp; return; }
        if (s.stamp !== live.stamp && live.frame) {
          if (s.state === 'refused') { live.stamp = s.stamp; setSaid({ stamp: s.stamp, text: `${s.findings.length} errors: not replayed.`, refused: true }); }
          if (s.state === 'ready') { live.stamp = s.stamp; setSaid(await StudioDesk.replay(app, s)); }
        }
      } finally { busy = false; }
    };
    const timer = setInterval(() => { void tick(); }, 500);
    return () => clearInterval(timer);
  }
  // The game the page plays, said to the server, so that it lints the world the game is in.
  private static async said(app: ReaderApp, live: { begun: string }): Promise<void> {
    const record = await app.engine.request<string | null>({ kind: 'record' });
    if (!record) { return; }
    const t = JSON.parse(record) as { scenario: string; seed: string; drawn?: unknown; party?: unknown };
    const begun = JSON.stringify({ scenario: t.scenario, seed: t.seed, drawn: t.drawn, party: t.party });
    if (begun === live.begun) { return; }
    live.begun = begun;
    await fetch('__studio/session', { method: 'POST', body: begun });
  }
  private static async replay(app: ReaderApp, s: StudioState): Promise<Said> {
    const asked = performance.now();
    const done = await app.engine.request<StudioReplayed | null>({ kind: 'studio-replay', files: s.files });
    if (!done) { return { stamp: s.stamp, text: 'No game to replay.' }; }
    app.setState({ frame: done.frame, cursor: 0, open: [], hovered: undefined, pending: undefined });
    const whole = s.saved ? ((Date.now() - s.saved) / 1000).toFixed(1) : '?';
    const stopped = done.stopped ? ` Stopped at step ${done.stopped.step} (${done.stopped.command}): ${done.stopped.why}` : '';
    (window as unknown as { kyrieStudio?: unknown }).kyrieStudio = { stamp: s.stamp, lint: s.ms, replay: done.ms,
      page: performance.now() - asked, whole: s.saved ? Date.now() - s.saved : undefined, steps: done.steps, of: done.of };
    return { stamp: s.stamp, text: `Linted in ${((s.ms ?? 0) / 1000).toFixed(1)} s; replayed ${done.steps} of ${done.of} `
      + `commands in ${(done.ms / 1000).toFixed(1)} s; ${whole} s from the save.${stopped}` };
  }
}
