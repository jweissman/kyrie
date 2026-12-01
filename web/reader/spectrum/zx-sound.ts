import { useEffect } from 'react';
import type { ReaderApp } from '../reader-app';
import { Stage } from '../stage/stage';
import { Moods } from '../../../src/presentation/moods';
import { Atmospheres } from '../../../src/presentation/atmosphere';
import type { AyAirAsk, AyAsk, AyPlay } from './ay-desk';
import { ZxSky } from './zx-sky';
import { ZxMute } from './zx-mute';
import { AySafety } from './ay-safety';
import { SoundCues, type Bed, type Cued, type Sung } from '../../../src/presentation/sound-cues';
import type { Frame } from '../../../src/creation/protocol';

// The Spectrum's sound (OR-2553; the owner, 29 November: "a tiny tracker and synthbox could really bring this
// together"): the AY chip and its tracker in an audio worklet (ay.js, ay-worklet.ts: AyDesk), sounding only in the
// Spectrum's dress, where Options' Sound is on (on unless turned off: the owner, 29 November, put on headphones for it;
// M mutes it and turns it back on, kept; at the usual gain the census sets, AySafety.usual), and only once the player
// has pressed or touched something (the browser's rule, and the courteous one). What plays is drawn, never recorded: a
// piece from a seed and the moment's mood, the engine's (Moods): the title's, the making of a life's, the opening's
// dark, and in play a fight, its release, a rest, else the place's (the town, the woods, a barrow's levels, the inn's
// fiddle, the shrine's bell), the same piece for the same seed and place, cross-faded from one place to the next. Under
// it, the weather and the night from the same hint the painting draws them by (Frame.atmosphere): rain and wind, a
// storm's thunder, the music thinned by night (the owner, 29 November, night: "especially with audio we could really
// make a storm come in or night overwhelm you"). The chip and the composer are fetched only then (ay.js), after the
// first frame, so the start does not grow; sound turned off fades out before the worklet is put to sleep.
// The music and the sound are two settings (the owner, 1 December: "a sound bed, sound effects and attack sounds even
// with 'music' off, so the toggles are separate"): Music, off the first time, the pieces; Sound, on, the weather, the
// place's bed and the moments' effects and a fight's blows (SoundCues, the engine's reading of each frame).
export interface ZxWanted {
  play: AyPlay | null; air: AyAirAsk | null; bed?: Bed | null; cues?: Cued[]; line?: { kind: Sung; key: string } | null;
}
export class ZxSound {
  private static context?: AudioContext;
  private static node?: AudioWorkletNode;
  private static starting?: Promise<void>;
  private static sleeping?: ReturnType<typeof setTimeout>;
  private static wanted: ZxWanted = { play: null, air: null };
  // The desk's gain asked: the usual, set from the census (AySafety.usual; the desk caps it at AySafety.most).
  static readonly gain = AySafety.usual;
  // The piece for the page now (a seed and a mood), or none.
  static song(app: ReaderApp): AyPlay | null {
    return ZxSound.dwell(ZxSound.asked(app), Date.now());
  }
  // A piece is kept a while (the owner, 30 November: "switching too quickly as you navigated around town"): another
  // place's piece waits until this one has sounded for `ZxSound.least` milliseconds; a fight, its release, silence and
  // the pages before play change it at once.
  static readonly least = 40_000;
  private static held?: { play: AyPlay; since: number };
  static dwell(asked: AyPlay | null, now: number): AyPlay | null {
    const held = ZxSound.held, places: readonly string[] = Moods.places;
    const waits = !!asked && !!held && places.includes(asked.mood) && places.includes(held.play.mood)
      && now - held.since < ZxSound.least;
    if (waits) { return held.play; }
    const same = !!asked && !!held && asked.seed === held.play.seed && asked.mood === held.play.mood;
    if (!same) { ZxSound.held = asked ? { play: asked, since: now } : undefined; }
    return asked;
  }
  static asked(app: ReaderApp): AyPlay | null {
    const s = app.state;
    if (s.options.music !== 'on') { return null; }
    const mood = ['title', 'begin', 'options', 'closed', 'game'].includes(s.phase) ? Moods.page('title')
      : ['company', 'loading'].includes(s.phase) ? Moods.page('creation')
        : s.phase === 'play' && s.frame ? Stage.prologue(app) ? Moods.page('opening') : Moods.frame(s.frame) : undefined;
    // In play the piece is the place's as well (the same seed and place, the same piece; Atmosphere.where).
    const where = s.phase === 'play' ? s.frame?.atmosphere?.where : undefined;
    return mood ? { seed: s.phase === 'play' ? `${s.seed}${where ? `:${where}` : ''}` : 'kyr', mood } : null;
  }
  // The weather and the light heard now: the engine's hint in play, past the opening's pages; none before.
  static air(app: ReaderApp): AyAirAsk | null {
    const s = app.state, a = ZxSky.of(app);
    if (s.options.sound === 'off' || !a) { return null; }
    return { levels: Atmospheres.levels(a), sky: a.sky, light: a.light };
  }
  // The place's bed heard now (SoundCues.bed, by the place's mood): in play past the opening's pages, Sound on.
  static bed(app: ReaderApp): Bed | null {
    const s = app.state;
    if (s.options.sound === 'off' || s.phase !== 'play' || !s.frame || Stage.prologue(app)) { return null; }
    return SoundCues.bed(Moods.frame(s.frame)) ?? null;
  }
  // The moments of the frame now against the last one heard (SoundCues.between), each once: computed when the frame
  // changes, and kept until the next.
  private static seen: { frame?: Frame; book: boolean; cues: Cued[]; line?: { kind: Sung; key: string } } =
    { book: false, cues: [] };
  static cues(app: ReaderApp): Cued[] {
    const s = app.state, frame = s.phase === 'play' && !Stage.prologue(app) ? s.frame : undefined;
    const book = !!frame && Stage.mode(app) === 'book', seen = ZxSound.seen;
    if (frame === seen.frame && book === seen.book) { return seen.cues; }
    const cues = frame && s.options.sound !== 'off' ? SoundCues.between(seen.frame, frame, { was: seen.book, is: book })
      : [];
    const line = frame && s.options.music === 'on' ? SoundCues.line(seen.frame, frame) : undefined;
    ZxSound.seen = { ...frame ? { frame } : {}, book, cues, ...line ? { line } : {} };
    return cues;
  }
  // The scene's line for the music, as the frame now asks it (ZxSound.cues reads it with the moments).
  static line(): { kind: Sung; key: string } | null { return ZxSound.seen.line ?? null; }
  static use(app: ReaderApp) {
    const wanted = { play: ZxSound.song(app), air: ZxSound.air(app), bed: ZxSound.bed(app), cues: ZxSound.cues(app),
      line: ZxSound.line() };
    const key = JSON.stringify(wanted);
    useEffect(() => { ZxSound.want(wanted); }, [key]);
    useEffect(() => {
      addEventListener('pointerdown', ZxSound.gesture, true); addEventListener('keydown', ZxSound.gesture, true);
      return ZxSound.stop;
    }, []);
    // M: the sound off, or on again, kept with the other options (the owner: "make it easy to mute").
    useEffect(() => ZxMute.on(app), [app]);
  }
  static stop(this: void) {
    removeEventListener('pointerdown', ZxSound.gesture, true); removeEventListener('keydown', ZxSound.gesture, true);
    ZxSound.want({ play: null, air: null, bed: null, cues: [] });
  }
  // A press or a touch: the worklet begun where something is wanted.
  private static readonly gesture = new ZxSound();
  handleEvent() { if (ZxSound.any(ZxSound.wanted)) { void ZxSound.start(); } }
  static any(w: ZxWanted): boolean { return !!w.play || !!w.air || !!w.bed || !!w.cues?.length; }
  static want(wanted: ZxWanted) {
    ZxSound.wanted = wanted;
    const ask: AyAsk = { play: wanted.play, air: wanted.air, bed: wanted.bed ?? null, cues: wanted.cues ?? [],
      line: wanted.line ?? null };
    ZxSound.node?.port.postMessage(ask);
    // Asked for after a press or a touch already came (Sound turned on in Options): begun now, not at the next one.
    type Activated = { userActivation?: { hasBeenActive: boolean } } | undefined;
    const active = (globalThis.navigator as Activated)?.userActivation, on = ZxSound.any(wanted);
    if (on && !ZxSound.node && active?.hasBeenActive) { void ZxSound.start(); }
    ZxSound.rest(on);
  }
  // Woken where something is wanted; else put to sleep once the desk has faded out (a second, and a little more), never
  // cut.
  private static rest(on: boolean) {
    const context = ZxSound.context;
    if (ZxSound.sleeping) { clearTimeout(ZxSound.sleeping); ZxSound.sleeping = undefined; }
    if (!context) { return; }
    if (on) { void context.resume().catch(() => undefined); return; }
    ZxSound.sleeping = setTimeout(() => { void context.suspend().catch(() => undefined); }, 1200);
  }
  // The worklet begun, at a press or a touch: its module added, its node joined to the speakers. Where it cannot be
  // (a page opened from files, a browser without worklets) the Spectrum is silent.
  private static start(): Promise<void> {
    ZxSound.starting ??= (async () => {
      try {
        const context = new AudioContext();
        await context.audioWorklet.addModule('ay.js');
        const node = new AudioWorkletNode(context, 'ay-3-8912', { outputChannelCount: [1] });
        node.connect(context.destination);
        ZxSound.context = context; ZxSound.node = node;
        const ask: AyAsk = { ...ZxSound.wanted, gain: ZxSound.gain };
        node.port.postMessage(ask);
        await context.resume();
      } catch { ZxSound.context = undefined; ZxSound.node = undefined; }
    })();
    return ZxSound.starting;
  }
  // What automation may read: whether it sounds, and what.
  static inspect() {
    const w = ZxSound.wanted;
    return { started: !!ZxSound.node, state: ZxSound.context?.state, song: w.play, air: w.air, bed: w.bed ?? null,
      cues: w.cues ?? [] };
  }
}
