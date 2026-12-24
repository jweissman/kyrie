import { useEffect, useLayoutEffect } from 'react';
import type { Phase, ReaderApp } from './reader-app';
import type { PageAct, EnginePage } from '../../src/creation/opening-pages';
import { SerialPage } from '../../src/creation/serial-page';
import type { Moment, Serial } from '../../src/presentation/serial';
import { SerialKeys } from './serial-keys';

// An episode of the serial on the set (DR-393): which, how far through it, whether it is going, and the page it was put
// on over, which is there again when it is turned off. Both of the page's clients play it by this one clock.
export interface SerialOn { id?: string; episode?: Serial; at: number; playing: boolean; over: Phase }
export class SerialSet {
  // Put on, from the title's mark or by an act in play (Frame.serial): the page at once, the episode when it answers.
  static open(app: ReaderApp, id?: string): void {
    app.setState({ phase: 'serial', serial: { ...id ? { id } : {}, at: 0, playing: true, over: app.state.phase } });
    void app.engine.request<Serial | null>({ kind: 'serial', ...id ? { id } : {} }).then(episode => {
      const on = app.state.serial;
      if (!on || app.state.phase !== 'serial') { return; }
      if (episode) { app.setState({ serial: { ...on, episode } }); } else { SerialSet.off(app); }
    }).catch(() => { if (app.state.phase === 'serial') { SerialSet.off(app); } });
  }
  static take(app: ReaderApp, act: Extract<PageAct, { kind: 'serial' }>): void {
    const on = app.state.serial;
    if (act.to === 'on') { SerialSet.open(app); } else if (act.to === 'off') { SerialSet.off(app); }
    else if (on) { app.setState({ serial: { ...on, playing: act.to !== 'hold', at: act.to === 'again' ? 0 : on.at } }); }
  }
  static off(app: ReaderApp): void {
    SerialSet.hush();
    app.setState({ phase: app.state.serial?.over ?? 'title', serial: undefined });
  }
  static moment(app: ReaderApp): Moment | undefined {
    const on = app.state.serial;
    return on?.episode?.moments[on.at];
  }
  static page(app: ReaderApp): EnginePage {
    const on = app.state.serial, last = (on?.episode?.moments.length ?? 0) - 1;
    return SerialPage.of({ ...on?.episode ? { title: on.episode.title } : {}, playing: !!on?.playing,
      ended: last > 0 && on!.at >= last, aloud: app.state.options.voice === 'on', from: on?.over === 'play' ? 'play' : 'title' });
  }
  // On by so many moments, or back.
  static turn(app: ReaderApp, by: number): void {
    const on = app.state.serial, moments = on?.episode?.moments;
    if (!on || !moments) { return; }
    app.setState({ serial: { ...on, at: Math.max(0, Math.min(moments.length - 1, on.at + by)) } });
  }
  // The clock: each moment left to be read, or said, and then the next; held, or at the end, nothing. And its keys.
  static use(app: ReaderApp): void {
    const on = app.state.serial, moment = SerialSet.moment(app), aloud = app.state.options.voice === 'on';
    useEffect(() => {
      if (!moment?.ms || !on?.playing) { return; }
      const next = SerialSet.turn.bind(SerialSet, app, 1), text = moment.words?.text ?? moment.card;
      return aloud && text && SerialSet.voices().length ? SerialSet.say(text, moment, next)
        : clearTimeout.bind(undefined, setTimeout(next, moment.ms));
    }, [app, on?.playing, moment, aloud]);
    // Before the screen under it hears a key (the Spectrum's own: ZxKeys).
    useLayoutEffect(SerialKeys.listen.bind(SerialKeys, app), [app]);
  }
  private static voices(): SpeechSynthesisVoice[] {
    return typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
  }
  private static hush(): void { if (typeof speechSynthesis !== 'undefined') { speechSynthesis.cancel(); } }
  // Said by the browser's own voice, each speaker's their own by their name, the teller's always the same one; a voice
  // that never ends, or fails, is not waited on for ever.
  private static say(text: string, of: Moment, then: () => void): () => void {
    const words = new SpeechSynthesisUtterance(text), voices = SerialSet.voices(), who = of.words?.who;
    const n = who ? [...who].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) : 0;
    words.voice = voices[who ? 1 + n % Math.max(1, voices.length - 1) : 0] ?? voices[0]!;
    words.pitch = who ? 0.85 + n % 7 / 20 : 1;
    const late = setTimeout(then, of.ms * 3 + 4000);
    words.addEventListener('end', then, { once: true });
    speechSynthesis.speak(words);
    return SerialSet.unsaid.bind(SerialSet, words, then, late);
  }
  private static unsaid(words: SpeechSynthesisUtterance, then: () => void, late: ReturnType<typeof setTimeout>): void {
    words.removeEventListener('end', then); clearTimeout(late); SerialSet.hush();
  }
}
