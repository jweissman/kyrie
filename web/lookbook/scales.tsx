import type { CSSProperties } from 'react';

// The foundations' short scales, each drawn from the page's own tokens (foundations.css; DR-514): the corners, the
// ink's ladder and the shade's, the dark about a word over a painting, the keys' ring, and the two times. Nothing
// here is a value of the lookbook's: every swatch reads its token, so a scale changed in the sheet is seen here.
export class Scales {
  static readonly corners = ['radius', 'radius-mark', 'radius-control', 'radius-row', 'radius-panel', 'radius-pill'];
  static readonly ink = ['ivory-4', 'edge', 'ivory-16', 'edge-strong', 'ivory-35', 'ivory-55', 'touch', 'ivory-78',
    'ivory-90', 'ivory'];
  static readonly shade = ['black-35', 'black-55', 'black-75'];
  static readonly halos = ['halo', 'halo-wide', 'halo-soft'];
  static readonly times = ['quick', 'settle'];
  // Every token the section draws, for the spec that holds each is the foundations' own.
  static readonly tokens = [...Scales.corners, ...Scales.ink, ...Scales.shade, ...Scales.halos, ...Scales.times, 'focus',
    'focus-gap'];
  static View() {
    return <section id="scales"><h3>Shape, ink, shade and time</h3>
      <p>The short scales every sheet draws from. A corner is square, round or one of six steps; ivory and black are
        named at a few strengths and written at none; a word over a painting has one of three darks about it; the keys
        stand in one ring; a thing answers a touch in the quick time and arrives in the settling one.</p>
      <div className="lb-scales">
        <Scales.Row title="Corners">{Scales.corners.map(name => <Scales.Chip key={name} name={name}
          style={{ borderRadius: `var(--${name})`, border: '1px solid var(--edge-strong)', background: 'var(--ivory-4)' }} />)}
        </Scales.Row>
        <Scales.Row title="Ink">{Scales.ink.map(name => <Scales.Chip key={name} name={name}
          style={{ background: `var(--${name})`, borderRadius: 'var(--radius)' }} />)}</Scales.Row>
        <Scales.Row title="Shade" over>{Scales.shade.map(name => <Scales.Chip key={name} name={name}
          style={{ background: `var(--${name})`, borderRadius: 'var(--radius)' }} />)}</Scales.Row>
        <Scales.Row title="The dark about a word" over>{Scales.halos.map(name => <Scales.Chip key={name} name={name} wide
          style={{ textShadow: `var(--${name})`, font: 'var(--type-tell)', color: 'var(--ivory)' }}>
          The road north</Scales.Chip>)}</Scales.Row>
        <Scales.Row title="Where the keys stand"><Scales.Chip name="focus" wide
          style={{ outline: 'var(--focus)', outlineOffset: 'var(--focus-gap)', borderRadius: 'var(--radius-row)',
            background: 'var(--ivory-4)' }} /></Scales.Row>
        <Scales.Row title="Time">{Scales.times.map(name => <Scales.Chip key={name} name={name} wide>
          <i className="lb-time" style={{ transitionDuration: `var(--${name})` }} /></Scales.Chip>)}</Scales.Row>
      </div>
    </section>;
  }
  // A scale's row: its name and its steps; over, on a pale ground, where the steps are darks.
  static Row({ title, over, children }: { title: string; over?: boolean; children: React.ReactNode }) {
    return <div className={`lb-scale${over ? ' over' : ''}`}><h4>{title}</h4><div>{children}</div></div>;
  }
  static Chip({ name, style, wide, children }: { name: string; style?: CSSProperties; wide?: boolean;
    children?: React.ReactNode }) {
    return <figure className={`lb-chip${wide ? ' wide' : ''}`}><span style={style}>{children}</span>
      <figcaption><code>--{name}</code></figcaption></figure>;
  }
}
