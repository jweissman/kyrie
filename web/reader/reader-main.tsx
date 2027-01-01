// The setting gives the page what it shows before anything is asked of it (web/page-shown.ts), and the rules' tables once
// the title is drawn (PageRules).
import '../page-shown';
import { PageRules } from '../page-rules';
import { EngineClient } from './engine-client';
import { createRef } from 'react';
import { createRoot } from 'react-dom/client';
import { ReaderApp } from './reader-app';
import { TrialReader } from './trial-reader';
import { Walked } from './walked';
import { WalkedReader } from './walked-reader';
import { Identity } from '../../src/presentation/identity';
import { RowWords } from './stage/row-words';
import { BoardField } from './board-field';
import { Tone } from './instrument/tone';
import { Spectrum } from './spectrum/spectrum';
import { FlightRecorder } from './flight-recorder';
import { FlightWatch } from './flight-watch';

// Starts the page and exposes the same semantic state it draws to tests and automation.
class ReaderMain {
  static readonly app = createRef<ReaderApp>();
  static readonly faces = ['jost', 'lato', 'play'];
  static start() {
    const root = document.getElementById('mono');
    if (!root) { return; }
    const query = new URLSearchParams(location.search), trial = TrialReader.asked(query);
    // The flight recorder first (OR-9661): what the last session left read, and this one's every request recorded; a
    // trial's in memory alone, the game's own record left as it is.
    if (trial) { FlightRecorder.storage = undefined; }
    FlightRecorder.begin(); FlightWatch.start();
    // The tab's name is the game's (the build writes it into the page too), or the one the address asks for.
    // A build walked before it ships fails at the first row that breaks the label's rule (DR-218; RowWords).
    RowWords.strict = query.has('strict');
    document.title = Identity.spoken(Identity.named(query).game);
    // A design experiment, by the address: another face for the controls.
    const face = query.get('face');
    if (face && ReaderMain.faces.includes(face)) { document.documentElement.classList.add(`face-${face}`); }
    // The commitment's sound, an address away while M22 tries it (?sound=1; see Tone).
    Tone.set(query);
    EngineClient.before = PageRules.before; EngineClient.drawn(PageRules.begin);
    const App = trial ? TrialReader : Walked.asked(query) ? WalkedReader : ReaderApp;
    createRoot(root).render(<App ref={ReaderMain.app} query={query} />);
    // What automation may do besides look (scripts/journey-browser.ts): set out with a given company, open a save,
    // do a command by its id, let a fight go on, and go back from a fight that has ended.
    const app = () => ReaderMain.app.current;
    (window as unknown as { kyrieMono: unknown }).kyrieMono = { inspect: ReaderMain.inspect,
      exportTranscript: ReaderMain.transcript,
      // Every surface earned (the lenses, the map, the encyclopedia, the journal): a spec's earned stage (OR-1245).
      earn: () => app()?.earn(),
      begin: (r: Parameters<ReaderApp['opening']['setOutWith']>[0]) => app()?.opening.setOutWith(r),
      // Straight to a step of making a life, as the review before setting out goes back to one (contact sheets).
      step: (id: Parameters<ReaderApp['opening']['to']>[0]) => app()?.opening.to(id),
      // A choice of the making at a step, as its row's hold takes it, and a card of the draw turned over (contact sheets).
      make: (step: Parameters<ReaderApp['opening']['choose']>[0], id: string) => app()?.opening.choose(step, id),
      face: (id: string) => app()?.opening.face(id),
      act: (command: string, said: string) => app()?.act(command, said), auto: () => app()?.auto(),
      back: () => app()?.back(),
      // A save file opened as the title page opens one (the journey reader's scene view: scripts/journey-scene.ts).
      resume: (text: string) => app()?.opening.resume(text),
      // Once the engine has nothing under way: the country drawn behind the title, and its start made ready (OR-121).
      idle: async () => { await app()?.booted; return app()?.engine.request({ kind: 'idle' }); },
      // One receipt for each command done (MT-24): what a gesture did, counted (test/input-answered-browser).
      receipts: () => app()?.engine.request({ kind: 'receipts' }),
      // What the map's board draws, read back from it, beside what it is wanted to draw of the land it is given
      // (OR-91's rest: an update draws what a board made again would).
      board: () => BoardField.readback(),
      // Where your mark is on the board now, and the hexes it shows known (a walk followed hex by hex: OR-162).
      boardNow: () => BoardField.now(),
      // The Spectrum's paintings filtered, and how long each took (OR-2222).
      spectrum: () => Spectrum.inspect(),
      // A capture's weather and light held over the Spectrum's painting, its time run faster (the contact sheets).
      spectrumSky: (held: Parameters<typeof Spectrum.hold>[0], lapse?: number) => { Spectrum.hold(held, lapse);
        app()?.forceUpdate(); },
      // A capture's colour for the Spectrum (ZxColour's modes, Options' Colour), for this visit alone.
      spectrumColour: (colour: 'world' | 'plain' | 'light' | 'land') => {
        const a = app(); if (a) { a.setState({ options: { ...a.state.options, colour } }); } } };
  }
  static inspect(this: void) {
    return ReaderMain.app.current?.inspect() ?? { mode: 'title', sections: [], choices: [], trail: [], log: [],
      pending: true, error: '' };
  }
  static transcript(this: void) { return ReaderMain.app.current?.exportTranscript(); }
}
ReaderMain.start();
