import { useEffect } from 'react';
import type { ReaderApp } from '../reader-app';
import { Stage } from '../stage/stage';
import { ZxMute } from './zx-mute';
import { Moods, type Mood } from '../../../src/presentation/moods';

// The Spectrum's sound (OR-2553; the owner, 29 November: "a tiny tracker and synthbox could really bring this
// together"): the AY chip and its tracker in an audio worklet (ay.js, ay-worklet.ts), sounding only in the Spectrum's
// dress, where Options' Sound is on (on unless turned off: the owner, 29 November, put on headphones for it; M mutes it
// and turns it back on, kept; its level low, after the owner found it harsh), and only once the player has pressed or
// touched something (the browser's rule, and the courteous one). What plays is drawn, never recorded: a piece from a
// seed and the moment's mood, the engine's (Moods): the title's, the making of a life's, the opening's dark, and in
// play a fight, its release, the inn, a rest; nothing where the place is quiet. The chip and the composer are fetched
// only then (ay.js), after the first frame, so the start does not grow.
export class ZxSound {
  private static context?: AudioContext;
  private static node?: AudioWorkletNode;
  private static starting?: Promise<void>;
  private static wanted: { seed: string; mood: Mood } | null = null;
  // The piece for the page now (a seed and a mood), or none.
  static song(app: ReaderApp): { seed: string; mood: Mood } | null {
    const s = app.state;
    if (s.options.sound !== 'on') { return null; }
    const mood = ['title', 'begin', 'options', 'closed'].includes(s.phase) ? Moods.page('title')
      : ['company', 'loading'].includes(s.phase) ? Moods.page('creation')
        : s.phase === 'play' && s.frame ? Stage.prologue(app) ? Moods.page('opening') : Moods.frame(s.frame) : undefined;
    return mood ? { seed: s.phase === 'play' ? s.seed : 'kyr', mood } : null;
  }
  static use(app: ReaderApp) {
    const song = ZxSound.song(app), key = song ? `${song.mood}:${song.seed}` : '';
    useEffect(() => { ZxSound.want(song); }, [key]);
    useEffect(() => {
      addEventListener('pointerdown', ZxSound.gesture, true); addEventListener('keydown', ZxSound.gesture, true);
      return ZxSound.stop;
    }, []);
    // M: the sound off, or on again, kept with the other options (the owner: "make it easy to mute").
    useEffect(() => ZxMute.on(app), [app]);
  }
  static stop(this: void) {
    removeEventListener('pointerdown', ZxSound.gesture, true); removeEventListener('keydown', ZxSound.gesture, true);
    ZxSound.want(null);
  }
  // A press or a touch: the worklet begun where a song is wanted.
  private static readonly gesture = new ZxSound();
  handleEvent() { if (ZxSound.wanted) { void ZxSound.start(); } }
  static want(song: { seed: string; mood: Mood } | null) {
    ZxSound.wanted = song;
    ZxSound.node?.port.postMessage({ play: song });
    // Asked for after a press or a touch already came (Sound turned on in Options): begun now, not at the next one.
    type Activated = { userActivation?: { hasBeenActive: boolean } } | undefined;
    const active = (globalThis.navigator as Activated)?.userActivation;
    if (song && !ZxSound.node && active?.hasBeenActive) { void ZxSound.start(); }
    if (ZxSound.context) { void (song ? ZxSound.context.resume() : ZxSound.context.suspend()).catch(() => undefined); }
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
        node.port.postMessage({ play: ZxSound.wanted, gain: 0.15 });
        await context.resume();
      } catch { ZxSound.context = undefined; ZxSound.node = undefined; }
    })();
    return ZxSound.starting;
  }
  // What automation may read: whether it sounds, and what.
  static inspect() { return { started: !!ZxSound.node, state: ZxSound.context?.state, song: ZxSound.wanted }; }
}
