import { SerialStage } from '../presentation/serial';
import type { EnginePage, PageRow } from './opening-pages';

// The serial watched (DR-393; the owner, 28 December: "a little TV button on the title page that starts up the TV"),
// the engine's page as every one is: while it plays, its marks at the corner where the title's stand (held or going on,
// read aloud or not, turned off), so that nothing lies over the picture; played out, its two rows.
// from: where it was put on: the title, or a set in the world.
export interface SerialSeen { title?: string; playing?: boolean; ended?: boolean; aloud?: boolean; from?: 'title' | 'play' }
export class SerialPage {
  // The title's own mark for it, on the title's rail (OpeningPages.rail).
  static readonly mark: PageRow = { id: 'serial', label: SerialStage.show, glyph: 'the_set',
    said: `${SerialStage.show}, the serial: watch an episode`, act: { kind: 'serial', to: 'on' } };
  static of(seen: SerialSeen): EnginePage {
    const off: PageRow = { id: 'off', label: seen.from === 'play' ? 'Turn away from the set' : 'Back to the title',
      glyph: 'back', act: { kind: 'serial', to: 'off' } };
    return { id: 'serial', ask: seen.title ?? SerialStage.show, chosen: 'again', hints: { backdrop: 'dark' }, back: 'off',
      line: SerialStage.show, ...seen.ended
        ? { rows: [{ id: 'again', label: 'Watch it again', act: { kind: 'serial', to: 'again' } }, off] }
        : { rows: [], rail: [seen.playing ? SerialPage.hold : SerialPage.go, SerialPage.voice(!!seen.aloud), off] } };
  }
  private static readonly hold: PageRow = { id: 'hold', label: 'Pause', glyph: 'hold', act: { kind: 'serial', to: 'hold' } };
  private static readonly go: PageRow = { id: 'go', label: 'Go on', glyph: 'play', act: { kind: 'serial', to: 'go' } };
  private static voice(aloud: boolean): PageRow {
    return aloud ? { id: 'voice', label: 'Stop reading aloud', glyph: 'aloud', act: { kind: 'set', key: 'voice', value: 'off' } }
      : { id: 'voice', label: 'Read it aloud', glyph: 'hushed', act: { kind: 'set', key: 'voice', value: 'on' } };
  }
}
