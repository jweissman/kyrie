import type { ReaderApp } from './reader-app';
import { Toast } from './toast';
import { Emphasis } from '../../src/presentation/emphasis';
import { Glyphs } from './creation/glyphs';
import { ChoiceRow } from './stage/choice-row';

// What is said over play rather than in it: that the game can no longer be kept in this browser, the keys when they
// are asked for, and anything that went wrong. With the map open they are said over the map, which covers the rest.
export class Notices {
  static readonly keys: [string, string][] = [['↑ ↓', 'move between choices'], ['Enter', 'do it'],
    ['1–9', 'do one at once'], ['Esc', 'put away, or go back; else the party'], ['L', 'look: what is at hand'],
    ['G', 'go: the ways from here'], ['Z', 'wait'], ['M', 'the map'], ['J', 'your notes'],
    ['I', 'what you carry'], ['C', 'the company'], ['H', 'the story so far'],
    ['T', 'in a fight, let a companion fight on their own']];
  // On the map the keys are the map's own: from place to place on it, and a place chosen and set out for, or let go.
  private static readonly mapKeys: [string, string][] = [['Tab', 'from place to place'],
    ['Enter', 'choose it, or set out'], ['Esc', 'let go of what is chosen, or close the map'], ['M', 'close the map'],
    ['J', 'your notes'], ['I', 'what you carry'], ['C', 'the company'], ['H', 'the story so far']];
  static View({ app, map }: { app: ReaderApp; map?: boolean }) {
    return <>
      {app.state.unkept && <Notices.Unkept app={app} />}
      {app.state.help && <Notices.Help map={map} />}
      <Toast.View app={app} />
    </>;
  }
  // The game could not be kept: by the engine, in its words (it tries again); in this browser, its storage full. Said
  // plainly, with the save to take instead.
  static readonly full = 'This game can no longer be kept in this browser: its storage is full. Download a save to keep'
    + ' it, and open it again from the title page.';
  static readonly save = 'Download a save';
  // What is said of it, for every dress; none while it is kept.
  static unkept({ unkept }: Pick<ReaderApp['state'], 'unkept'>): string | undefined {
    return unkept && (typeof unkept === 'string' ? unkept : Notices.full);
  }
  static Unkept({ app }: { app: ReaderApp }) {
    return (
      <div className="toast unkept" role="alert" data-id="unkept">
        <p>{Notices.unkept(app.state)}</p>
        <ChoiceRow.Button data={{ action: 'download' }} label={Notices.save} plain="neutral"
          onClick={app.download} />
      </div>
    );
  }
  static Help({ map }: { map?: boolean }) {
    return (
      <div className="help" role="dialog" aria-label="Keys">
        <dl>{(map ? Notices.mapKeys : Notices.keys).map(([k, v]) => <div key={k}><dt><kbd>{k}</kbd></dt>
          <dd>{v}</dd></div>)}</dl>
        <Notices.Marks />
      </div>
    );
  }
  // What a row's mark says, from the one table every row is drawn by (Emphasis), said once where it is asked for
  // (M22's reviews, OR-31 and OR-52: the gold, blue and grey bars unexplained).
  static Marks() {
    const tones = Emphasis.precedence.flatMap(a => Emphasis.tones[a] ? [[a, Emphasis.tones[a]!] as const] : []);
    return <dl className="marks" aria-label="The marks">
      {tones.map(([a, tone]) => <div key={a}><dt><i className="mark-swatch" style={{ background: `var(--tone-${tone})` }} />
        </dt><dd>{Emphasis.words[a]}</dd></div>)}
      <div><dt><Glyphs.View id="companion" className="mark-icon" /></dt><dd>{Emphasis.words.companionship}</dd></div>
      <div><dt><i className="mark-swatch neutral" /></dt><dd>nothing in particular</dd></div>
    </dl>;
  }
}
